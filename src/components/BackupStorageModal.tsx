import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  ClipboardPaste,
  Compass,
  Copy,
  Download,
  FileJson,
  Folder,
  KeyRound,
  PackageOpen,
  RotateCcw,
  SkipForward,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { AppData } from '../types/ludoEdu';
import {
  BackupConflictItem,
  BackupMergeSummary,
  BackupSelection,
  buildBackupFilename,
  ConflictResolution,
  createFullBackupSelection,
  detectBackupConflicts,
  filterAppDataBySelection,
  mergeBackupIntoAppData,
  openBackupFileWithPicker,
  parseBackupFile,
  ParsedBackupResult,
  supportsOpenFilePicker,
  triggerManualBackupDownload,
} from '../utils/backupStorage';

interface BackupStorageModalProps {
  open: boolean;
  initialView?: 'backup' | 'restore';
  appData: AppData;
  onRestoreAppData: (
    data: AppData,
    fileName: string,
    summary: BackupMergeSummary
  ) => void;
  onClose: () => void;
}

type FolderGroupKey =
  | 'materialFolders'
  | 'folders'
  | 'adventureFolders'
  | 'treasureFolders';

export const BackupStorageModal: React.FC<BackupStorageModalProps> = ({
  open,
  initialView = 'backup',
  appData,
  onRestoreAppData,
  onClose,
}) => {
  const [customFileName, setCustomFileName] = useState('');
  const [confirmDownloadOpen, setConfirmDownloadOpen] = useState(false);
  const [pendingFileName, setPendingFileName] = useState('');
  const [, setClockTick] = useState(0);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [selection, setSelection] = useState<BackupSelection>(() =>
    createFullBackupSelection(appData)
  );
  const [pendingRestore, setPendingRestore] = useState<{
    parsed: ParsedBackupResult;
    fileName: string;
    conflicts: BackupConflictItem[];
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setStatusMessage(null);
      setConfirmDownloadOpen(false);
      setPendingFileName('');
      setPendingRestore(null);
      setShowPasteBox(false);
      setPastedJson('');
      setSelection(createFullBackupSelection(appData));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialView]);

  useEffect(() => {
    if (!open || initialView !== 'backup' || confirmDownloadOpen) return;
    const timer = window.setInterval(() => {
      setClockTick((t) => (t + 1) % 60);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, initialView, confirmDownloadOpen]);

  if (!open) return null;

  const isBackupMode = initialView === 'backup';
  const previewFileName =
    confirmDownloadOpen && pendingFileName
      ? pendingFileName
      : buildBackupFilename(customFileName);

  const folderGroups: {
    key: FolderGroupKey;
    label: string;
    names: string[];
    icon: React.ReactNode;
    accentText: string;
    accentBadge: string;
    unitLabel: (name: string) => string;
  }[] = [
    {
      key: 'materialFolders',
      label: 'Materi Bangun Ruang',
      names: Object.keys(appData.materialFolders || {}),
      icon: <BookOpen className="h-4 w-4 text-sky-600" />,
      accentText: 'text-slate-900',
      accentBadge: 'border border-sky-200 bg-sky-50 text-sky-700',
      unitLabel: (name) =>
        `${appData.materialFolders?.[name]?.items.length ?? 0} Topik`,
    },
    {
      key: 'folders',
      label: 'Kuis Interaktif',
      names: Object.keys(appData.folders || {}),
      icon: <Folder className="h-4 w-4 text-emerald-600" />,
      accentText: 'text-slate-900',
      accentBadge: 'border border-emerald-200 bg-emerald-50 text-emerald-700',
      unitLabel: (name) => `${appData.folders?.[name]?.questions.length ?? 0} Soal`,
    },
    {
      key: 'adventureFolders',
      label: 'Peta Petualangan',
      names: Object.keys(appData.adventureFolders || {}),
      icon: <Compass className="h-4 w-4 text-orange-600" />,
      accentText: 'text-slate-900',
      accentBadge: 'border border-orange-200 bg-orange-50 text-orange-700',
      unitLabel: (name) =>
        `${appData.adventureFolders?.[name]?.questions.length ?? 0} Soal`,
    },
    {
      key: 'treasureFolders',
      label: 'Harta Karun',
      names: Object.keys(appData.treasureFolders || {}),
      icon: <PackageOpen className="h-4 w-4 text-purple-600" />,
      accentText: 'text-slate-900',
      accentBadge: 'border border-purple-200 bg-purple-50 text-purple-700',
      unitLabel: (name) =>
        `${appData.treasureFolders?.[name]?.boxes.length ?? 0} Peti`,
    },
  ];

  const totalFoldersAvailable = folderGroups.reduce(
    (sum, g) => sum + g.names.length,
    0
  );
  const selectedFolderCount =
    selection.materialFolders.length +
    selection.folders.length +
    selection.adventureFolders.length +
    selection.treasureFolders.length;
  const hasAnySelected =
    selectedFolderCount > 0 || selection.includeSpin || selection.includePassword;
  const allFoldersSelected =
    totalFoldersAvailable === selectedFolderCount &&
    selection.includeSpin &&
    selection.includePassword;

  const toggleFolder = (groupKey: FolderGroupKey, name: string) => {
    setConfirmDownloadOpen(false);
    setSelection((prev) => {
      const list = prev[groupKey];
      const next = list.includes(name)
        ? list.filter((item) => item !== name)
        : [...list, name];
      return { ...prev, [groupKey]: next };
    });
  };

  const toggleGroupAll = (groupKey: FolderGroupKey, allNames: string[]) => {
    setConfirmDownloadOpen(false);
    setSelection((prev) => {
      const allChecked =
        allNames.length > 0 && allNames.every((n) => prev[groupKey].includes(n));
      return { ...prev, [groupKey]: allChecked ? [] : [...allNames] };
    });
  };

  const handleSelectAll = () => {
    setConfirmDownloadOpen(false);
    setSelection(createFullBackupSelection(appData));
  };

  const handleClearAll = () => {
    setConfirmDownloadOpen(false);
    setSelection({
      materialFolders: [],
      folders: [],
      adventureFolders: [],
      treasureFolders: [],
      includeSpin: false,
      includePassword: false,
    });
  };

  const handleConfirmDownload = () => {
    const { data, isPartial, includedSections } = filterAppDataBySelection(
      appData,
      selection
    );
    const fileName = triggerManualBackupDownload(
      data,
      pendingFileName || customFileName,
      { partialBackup: isPartial, includedSections }
    );
    setConfirmDownloadOpen(false);
    setPendingFileName('');
    setStatusMessage({
      type: 'success',
      text: isPartial
        ? `Cadangan pilihan (${selectedFolderCount} folder) berhasil diunduh sebagai "${fileName}".`
        : `File cadangan lengkap "${fileName}" berhasil diunduh ke perangkat Anda.`,
    });
  };

  const finalizeRestore = (
    parsed: ParsedBackupResult,
    fileName: string,
    resolution: ConflictResolution
  ) => {
    const { merged, summary } = mergeBackupIntoAppData(appData, parsed, resolution);
    setPendingRestore(null);
    onRestoreAppData(merged, fileName, summary);
    const parts: string[] = [];
    if (summary.addedCount > 0) parts.push(`${summary.addedCount} ditambahkan`);
    if (summary.updatedCount > 0) parts.push(`${summary.updatedCount} ditimpa`);
    if (summary.copiedCount > 0) parts.push(`${summary.copiedCount} disalin baru`);
    if (summary.skippedCount > 0) parts.push(`${summary.skippedCount} dilewati`);
    setStatusMessage({
      type: 'success',
      text:
        parts.length > 0
          ? `Pemulihan selesai (${parts.join(', ')}) dari "${fileName}".`
          : `Pemulihan selesai dari "${fileName}".`,
    });
  };

  const applyRawJsonRestore = (raw: string, fileName: string) => {
    try {
      const parsed = parseBackupFile(raw);
      const conflicts = detectBackupConflicts(appData, parsed);
      if (conflicts.length > 0) {
        setStatusMessage(null);
        setPendingRestore({ parsed, fileName, conflicts });
        return;
      }
      finalizeRestore(parsed, fileName, 'overwrite');
    } catch (err) {
      setPendingRestore(null);
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal membaca file cadangan.',
      });
    }
  };

  const handleManualPickFile = () => {
    if (!supportsOpenFilePicker()) {
      fileInputRef.current?.click();
      return;
    }
    void (async () => {
      const picked = await openBackupFileWithPicker();
      if (picked) {
        const text = await picked.text();
        applyRawJsonRestore(text, picked.name);
        return;
      }
      fileInputRef.current?.click();
    })();
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    applyRawJsonRestore(text, file.name);
  };

  const headerMeta = isBackupMode
    ? {
        title: 'Pencadangan Data',
        subtitle: 'Pilih folder yang ingin dicadangkan ke 1 file .json.',
        icon: <Download className="h-5 w-5" />,
      }
    : {
        title: 'Pemulihan Data',
        subtitle: 'Muat file cadangan penuh atau gabungan folder .json.',
        icon: <RotateCcw className="h-5 w-5" />,
      };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-blue-600 via-sky-600 to-teal-600 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15">
              {headerMeta.icon}
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold">
                {headerMeta.title}
              </h2>
              <p className="text-xs sm:text-sm text-white/90">{headerMeta.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white/90 hover:bg-white/20 hover:text-white"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Status Banner */}
        {statusMessage && (
          <div className="shrink-0 border-b border-slate-200 bg-white px-4 pt-3 pb-2.5 sm:px-5">
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                statusMessage.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : statusMessage.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-sky-200 bg-sky-50 text-sky-700'
              }`}
            >
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{statusMessage.text}</span>
              </div>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto bg-slate-50 p-4 sm:p-5">
          {isBackupMode ? (
            <div className="space-y-3.5">
              {/* Selective Folder Checklist */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Pilih Folder yang Dicadangkan
                    </h3>
                    <p className="text-xs font-semibold text-slate-500 tabular-nums">
                      {selectedFolderCount}/{totalFoldersAvailable} folder dipilih
                      {!allFoldersSelected && hasAnySelected
                        ? ' · Cadangan Pilihan (Digabung saat dipulihkan)'
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="min-h-[38px] rounded-xl border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700 hover:bg-sky-100"
                    >
                      Pilih Semua
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {folderGroups.map((group) => {
                    const selectedInGroup = selection[group.key];
                    const allChecked =
                      group.names.length > 0 &&
                      group.names.every((n) => selectedInGroup.includes(n));

                    return (
                      <div
                        key={group.key}
                        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                      >
                        <button
                          type="button"
                          disabled={group.names.length === 0}
                          onClick={() => toggleGroupAll(group.key, group.names)}
                          className="flex min-h-[42px] w-full items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 text-left disabled:opacity-60 hover:bg-slate-100"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {allChecked ? (
                              <CheckSquare className="h-4 w-4 shrink-0 text-sky-600" />
                            ) : (
                              <Square className="h-4 w-4 shrink-0 text-slate-400" />
                            )}
                            {group.icon}
                            <span className={`text-sm font-extrabold truncate ${group.accentText}`}>
                              {group.label}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums ${group.accentBadge}`}
                          >
                            {selectedInGroup.length}/{group.names.length}
                          </span>
                        </button>

                        {group.names.length === 0 ? (
                          <p className="px-3 py-2 text-xs text-slate-500">
                            Belum ada folder.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100">
                            {group.names.map((name) => {
                              const checked = selectedInGroup.includes(name);
                              return (
                                <label
                                  key={name}
                                  className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-slate-50"
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => toggleFolder(group.key, name)}
                                      className="h-4 w-4 rounded accent-sky-600 shrink-0 cursor-pointer"
                                    />
                                    <span className="truncate font-semibold text-slate-800">
                                      {name}
                                    </span>
                                  </span>
                                  <span className="shrink-0 text-xs font-semibold text-slate-500 tabular-nums">
                                    {group.unitLabel(name)}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Optional Extras */}
                  <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                    <label className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-slate-50">
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={selection.includeSpin}
                          onChange={() => {
                            setConfirmDownloadOpen(false);
                            setSelection((prev) => ({
                              ...prev,
                              includeSpin: !prev.includeSpin,
                            }));
                          }}
                          className="h-4 w-4 rounded accent-sky-600 shrink-0 cursor-pointer"
                        />
                        <span className="truncate font-semibold text-slate-800">
                          Daftar Roda Undian &amp; Riwayat
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-slate-500 tabular-nums">
                        {appData.spinList.length} Item
                      </span>
                    </label>
                    <label className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-slate-50">
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={selection.includePassword}
                          onChange={() => {
                            setConfirmDownloadOpen(false);
                            setSelection((prev) => ({
                              ...prev,
                              includePassword: !prev.includePassword,
                            }));
                          }}
                          className="h-4 w-4 rounded accent-sky-600 shrink-0 cursor-pointer"
                        />
                        <KeyRound className="h-4 w-4 text-amber-600 shrink-0" />
                        <span className="truncate font-semibold text-slate-800">
                          Pengaturan Sandi Guru
                        </span>
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Filename + Download */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
                <div>
                  <label className="block text-sm font-bold text-slate-900 mb-1.5">
                    Nama File Cadangan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={customFileName}
                    onChange={(e) => {
                      setCustomFileName(e.target.value);
                      setConfirmDownloadOpen(false);
                    }}
                    placeholder="Otomatis sesuai waktu perangkat"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                  <p className="mt-1.5 text-xs text-slate-500">
                    Nama file:{' '}
                    <span className="font-bold text-slate-900">
                      {previewFileName}
                    </span>
                  </p>
                </div>

                {!hasAnySelected && (
                  <p className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800">
                    Pilih minimal satu folder atau pengaturan untuk dicadangkan.
                  </p>
                )}

                {!confirmDownloadOpen ? (
                  <button
                    type="button"
                    disabled={!hasAnySelected}
                    onClick={() => {
                      setStatusMessage(null);
                      setPendingFileName(buildBackupFilename(customFileName));
                      setConfirmDownloadOpen(true);
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                    {allFoldersSelected
                      ? 'Unduh Semua (.json)'
                      : `Unduh Pilihan (${selectedFolderCount} Folder)`}
                  </button>
                ) : (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold text-slate-900">
                        Konfirmasi Unduh File Cadangan
                      </p>
                      <p className="text-sm text-slate-600">
                        File{' '}
                        <span className="font-bold text-slate-900">
                          {previewFileName}
                        </span>{' '}
                        ({allFoldersSelected ? 'cadangan lengkap' : `${selectedFolderCount} folder pilihan`}) akan diunduh ke perangkat Anda.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDownloadOpen(false);
                          setPendingFileName('');
                        }}
                        className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Tidak, Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmDownload}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
                      >
                        <Download className="h-4 w-4" />
                        Ya, Unduh File
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-sm leading-relaxed text-slate-600">
                  Pilih file cadangan <code>.json</code> dari perangkat Anda. Jika file berisi <strong className="text-slate-900">folder pilihan</strong>, folder tersebut akan digabungkan tanpa menghapus folder lain yang sudah ada.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Muat File Cadangan (.json)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Buka penyimpanan perangkat atau tempel teks cadangan.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPasteBox((v) => !v)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <ClipboardPaste className="h-4 w-4" />
                      Tempel Teks
                    </button>
                    <button
                      type="button"
                      onClick={handleManualPickFile}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
                    >
                      <Upload className="h-4 w-4" />
                      Pilih File (.json)
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,.txt,application/json,text/plain,*/*"
                      onChange={handleFileInputChange}
                      className="hidden"
                    />
                  </div>
                </div>

                {showPasteBox && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                    <label className="block text-xs sm:text-sm font-bold text-slate-900">
                      Tempel teks JSON cadangan:
                    </label>
                    <textarea
                      rows={3}
                      value={pastedJson}
                      onChange={(e) => setPastedJson(e.target.value)}
                      placeholder='{"app":"Math Edu", ...}'
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPasteBox(false)}
                        className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => applyRawJsonRestore(pastedJson, 'Teks-Cadangan.json')}
                        className="min-h-[40px] rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                      >
                        Pulihkan Teks Ini
                      </button>
                    </div>
                  </div>
                )}

                {pendingRestore ? (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                      <div className="min-w-0">
                        <h4 className="text-sm font-extrabold text-slate-900">
                          Ditemukan {pendingRestore.conflicts.length} Nama Folder yang Sama
                        </h4>
                        <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
                          File <span className="font-bold text-slate-900">{pendingRestore.fileName}</span> berisi folder yang namanya sudah ada di perangkat ini. Pilih tindakan:
                        </p>
                      </div>
                    </div>

                    <div className="max-h-28 overflow-y-auto rounded-xl border border-amber-200 bg-white px-3 py-2">
                      <ul className="space-y-1 text-xs sm:text-sm text-slate-900">
                        {pendingRestore.conflicts.map((c) => (
                          <li key={`${c.module}-${c.name}`} className="flex items-center gap-2 truncate">
                            <span className="shrink-0 rounded-lg bg-amber-100 border border-amber-200 px-1.5 py-0.5 text-xs font-bold text-amber-800">
                              {c.label}
                            </span>
                            <span className="truncate font-bold">{c.name}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={() =>
                          finalizeRestore(pendingRestore.parsed, pendingRestore.fileName, 'overwrite')
                        }
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
                      >
                        <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                        Timpa
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          finalizeRestore(pendingRestore.parsed, pendingRestore.fileName, 'skip')
                        }
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <SkipForward className="h-3.5 w-3.5 shrink-0" />
                        Lewati
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          finalizeRestore(pendingRestore.parsed, pendingRestore.fileName, 'copy')
                        }
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                      >
                        <Copy className="h-3.5 w-3.5 shrink-0" />
                        Salinan Baru
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPendingRestore(null)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center">
                    <FileJson className="mx-auto h-8 w-8 text-indigo-600" />
                    <p className="mt-2 text-sm font-bold text-slate-900">
                      Siap memuat file cadangan <code>.json</code> dari perangkat Anda.
                    </p>
                    <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                      Klik tombol <strong>Pilih File (.json)</strong> di atas untuk mencari file cadangan.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 bg-white px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
