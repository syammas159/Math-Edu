import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Copy,
  Folder,
  HelpCircle,
  MoreVertical,
  Pencil,
  Play,
  Plus,
  Settings,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AdventureConfig,
  AdventureFolder,
  AdventureTheme,
  DEFAULT_ADVENTURE_CONFIG,
  DEFAULT_QUIZ_CONFIG,
  DEFAULT_TREASURE_CONFIG,
  MaterialFolder,
  QuizConfig,
  QuizFolder,
  SystemMode,
  TreasureConfig,
  TreasureFolder,
} from '../types/ludoEdu';

interface FolderBrowserProps {
  system: SystemMode;
  mode: 'setup' | 'play';
  canManage?: boolean;
  folders: Record<string, QuizFolder>;
  treasureFolders: Record<string, TreasureFolder>;
  adventureFolders: Record<string, AdventureFolder>;
  materialFolders: Record<string, MaterialFolder>;
  onOpenFolder: (name: string) => void;
  onCreateFolder: (name: string) => void;
  onRenameFolder: (oldName: string, newName: string) => void;
  onDuplicateFolder?: (name: string) => void;
  onDeleteFolder: (name: string) => void;
  onSaveQuizConfig: (name: string, config: QuizConfig) => void;
  onSaveTreasureConfig: (name: string, config: TreasureConfig) => void;
  onSaveAdventureConfig: (name: string, config: AdventureConfig) => void;
  onShowAlert: (title: string, msg: string) => void;
  onLoadSample?: () => void;
  onStartTutorial?: () => void;
  tutorialStage?:
    | 'fb-create'
    | 'fb-create-modal'
    | 'fb-more-btn'
    | 'fb-more-menu'
    | 'fb-open-folder'
    | null;
  tutorialFolderName?: string;
  onTutorialAction?: (
    action: 'opened-create' | 'created-folder' | 'opened-more' | 'canceled-create',
    folderName?: string
  ) => void;
}

export const FolderBrowser: React.FC<FolderBrowserProps> = ({
  system,
  mode,
  canManage = true,
  folders,
  treasureFolders,
  adventureFolders,
  materialFolders,
  onOpenFolder,
  onCreateFolder,
  onRenameFolder,
  onDuplicateFolder,
  onDeleteFolder,
  onSaveQuizConfig,
  onSaveTreasureConfig,
  onSaveAdventureConfig,
  onShowAlert,
  onLoadSample,
  onStartTutorial,
  tutorialStage = null,
  tutorialFolderName,
  onTutorialAction,
}) => {
  const [optFolder, setOptFolder] = useState<string | null>(null);
  const [nameModalMode, setNameModalMode] = useState<'new' | 'rename' | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [quizConfigTarget, setQuizConfigTarget] = useState<string | null>(null);
  const [treasureConfigTarget, setTreasureConfigTarget] = useState<string | null>(null);
  const [adventureConfigTarget, setAdventureConfigTarget] = useState<string | null>(null);

  const [quizCfg, setQuizCfg] = useState<QuizConfig>(DEFAULT_QUIZ_CONFIG);
  const [treasureCfg, setTreasureCfg] = useState<TreasureConfig>(DEFAULT_TREASURE_CONFIG);
  const [advCfg, setAdvCfg] = useState<AdventureConfig>(DEFAULT_ADVENTURE_CONFIG);

  const pressTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);
  const prevTutorialStageRef = useRef<typeof tutorialStage>(null);

  const showFolderOptions = canManage && mode === 'setup';
  const isTutorialOverlayModal = tutorialStage !== null;

  const dataset: Record<string, unknown> =
    system === 'quiz'
      ? folders
      : system === 'treasure'
        ? treasureFolders
        : system === 'materials'
          ? materialFolders
          : adventureFolders;
  const folderNames = Object.keys(dataset);

  const startLongPress = (name: string) => {
    if (!showFolderOptions) return;
    longPressedRef.current = false;
    pressTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      setOptFolder(name);
    }, 650);
  };

  const cancelLongPress = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const handleCardClick = (name: string) => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    onOpenFolder(name);
  };

  useEffect(() => {
    return () => cancelLongPress();
  }, []);

  useEffect(() => {
    const prev = prevTutorialStageRef.current;
    if (prev === tutorialStage) return;
    prevTutorialStageRef.current = tutorialStage;

    if (tutorialStage === 'fb-create-modal') {
      setOptFolder(null);
      setQuizConfigTarget(null);
      setTreasureConfigTarget(null);
      setAdventureConfigTarget(null);
      setNameInput((v) => v || '');
      setNameModalMode('new');
    } else if (tutorialStage === 'fb-more-menu') {
      setNameModalMode(null);
      setQuizConfigTarget(null);
      setTreasureConfigTarget(null);
      setAdventureConfigTarget(null);
      if (tutorialFolderName) {
        setOptFolder(tutorialFolderName);
      }
    } else if (
      tutorialStage === 'fb-create' ||
      tutorialStage === 'fb-more-btn' ||
      tutorialStage === 'fb-open-folder' ||
      (prev !== null && tutorialStage === null)
    ) {
      setNameModalMode(null);
      setOptFolder(null);
      setQuizConfigTarget(null);
      setTreasureConfigTarget(null);
      setAdventureConfigTarget(null);
    }
  }, [tutorialStage, tutorialFolderName]);

  const buildExampleFolderName = () => {
    const base = 'Contoh Paket Belajar';
    if (!dataset[base]) return base;
    let n = 2;
    while (dataset[`${base} ${n}`]) n += 1;
    return `${base} ${n}`;
  };

  const openQuizConfig = (name: string) => {
    setOptFolder(null);
    const existing = folders[name]?.config || DEFAULT_QUIZ_CONFIG;
    setQuizCfg({ ...DEFAULT_QUIZ_CONFIG, ...existing });
    setQuizConfigTarget(name);
  };

  const openTreasureConfig = (name: string) => {
    setOptFolder(null);
    const existing = treasureFolders[name]?.config || DEFAULT_TREASURE_CONFIG;
    setTreasureCfg({ ...DEFAULT_TREASURE_CONFIG, ...existing });
    setTreasureConfigTarget(name);
  };

  const openAdventureConfig = (name: string) => {
    setOptFolder(null);
    const existing = adventureFolders[name]?.config || DEFAULT_ADVENTURE_CONFIG;
    setAdvCfg({ ...DEFAULT_ADVENTURE_CONFIG, ...existing });
    setAdventureConfigTarget(name);
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      onShowAlert('Peringatan', 'Nama folder tidak boleh kosong!');
      return;
    }
    if (nameModalMode === 'new') {
      if (dataset[trimmed]) {
        onShowAlert('Peringatan', 'Nama folder sudah digunakan!');
        return;
      }
      onCreateFolder(trimmed);
      setNameModalMode(null);
      onTutorialAction?.('created-folder', trimmed);
    } else if (nameModalMode === 'rename' && optFolder) {
      if (trimmed !== optFolder) {
        if (dataset[trimmed]) {
          onShowAlert('Peringatan', 'Nama folder sudah digunakan!');
          return;
        }
        onRenameFolder(optFolder, trimmed);
      }
      setNameModalMode(null);
      setOptFolder(null);
    }
  };

  const systemLabel =
    system === 'quiz'
      ? 'Kuis'
      : system === 'treasure'
        ? 'Harta Karun'
        : system === 'materials'
          ? 'Materi Bangun Ruang'
          : 'Peta Petualangan';

  const systemAccent =
    system === 'materials'
      ? {
          headerBox: 'border-sky-300/80 bg-gradient-to-r from-sky-50 via-blue-50/95 to-cyan-100/80',
          cardSurface: 'border-sky-300/80 bg-gradient-to-br from-sky-50 via-blue-50/95 to-cyan-100/85 hover:border-sky-400',
          accentText: 'text-sky-700',
          iconBg: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm',
          btnClass: 'rounded-xl bg-sky-600 text-white shadow-sm hover:bg-sky-700',
          badgeClass: 'border border-sky-200 bg-sky-50 text-sky-700',
        }
      : system === 'quiz'
        ? {
            headerBox: 'border-emerald-300/80 bg-gradient-to-r from-emerald-50 via-teal-50/95 to-green-100/80',
            cardSurface: 'border-emerald-300/80 bg-gradient-to-br from-emerald-50 via-teal-50/95 to-green-100/85 hover:border-emerald-400',
            accentText: 'text-emerald-700',
            iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm',
            btnClass: 'rounded-xl bg-emerald-600 text-white shadow-sm hover:bg-emerald-700',
            badgeClass: 'border border-emerald-200 bg-emerald-50 text-emerald-700',
          }
        : system === 'adventure'
          ? {
              headerBox: 'border-orange-300/80 bg-gradient-to-r from-orange-50 via-amber-50/95 to-yellow-100/80',
              cardSurface: 'border-orange-300/80 bg-gradient-to-br from-orange-50 via-amber-50/95 to-yellow-100/85 hover:border-orange-400',
              accentText: 'text-orange-700',
              iconBg: 'bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm',
              btnClass: 'rounded-xl bg-orange-600 text-white shadow-sm hover:bg-orange-700',
              badgeClass: 'border border-orange-200 bg-orange-50 text-orange-700',
            }
          : {
              headerBox: 'border-purple-300/80 bg-gradient-to-r from-purple-50 via-fuchsia-50/90 to-violet-100/80',
              cardSurface: 'border-purple-300/80 bg-gradient-to-br from-purple-50 via-fuchsia-50/90 to-violet-100/85 hover:border-purple-400',
              accentText: 'text-purple-700',
              iconBg: 'bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-sm',
              btnClass: 'rounded-xl bg-violet-600 text-white shadow-sm hover:bg-violet-700',
              badgeClass: 'border border-purple-200 bg-purple-50 text-purple-700',
            };

  return (
    <div className="mx-auto w-full max-w-5xl px-3 sm:px-5 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* Header Paket / Pengelolaan */}
      <div className={`rounded-2xl border p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3 ${systemAccent.headerBox}`}>
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${systemAccent.iconBg}`}
          >
            {system === 'adventure' ? (
              <Compass className="h-5 w-5" />
            ) : system === 'materials' ? (
              <BookOpen className="h-5 w-5" />
            ) : (
              <Folder className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className={`text-xs font-extrabold uppercase tracking-wider ${systemAccent.accentText}`}>
              {mode === 'setup' ? 'Pengelolaan Guru' : 'Daftar Paket'}
            </p>
            <h1 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-tight">
              {mode === 'setup'
                ? `Atur ${systemLabel}`
                : `Pilih ${system === 'materials' ? systemLabel : `Paket ${systemLabel}`}`}
            </h1>
            <p className="mt-1 hidden sm:block text-sm text-slate-600">
              {mode === 'setup'
                ? system === 'materials'
                  ? 'Pilih folder untuk menyunting materi atau ketuk tombol opsi untuk mengganti nama dan menghapus.'
                  : 'Pilih folder untuk menyunting soal atau ketuk tombol opsi untuk mengatur aturan permainan.'
                : system === 'materials'
                  ? 'Pilih folder materi untuk membaca ringkasan, unsur, dan rumus bangun ruang.'
                  : `Pilih folder ${systemLabel.toLowerCase()} untuk memulai aktivitas belajar.`}
            </p>
          </div>
        </div>
        {(mode === 'setup' || Boolean(onStartTutorial)) && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onStartTutorial && (
              <button
                type="button"
                data-tutorial-id="tutorial-feature-btn"
                onClick={onStartTutorial}
                className="feature-pop-sm inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-bold text-amber-800 shadow-sm transition hover:bg-amber-100 whitespace-nowrap"
              >
                <HelpCircle className="h-4 w-4" />
                <span>Tutorial</span>
              </button>
            )}
            {mode === 'setup' && (
              <button
                type="button"
                data-tutorial-id="tutorial-add-btn"
                onClick={() => {
                  setNameInput('');
                  setNameModalMode('new');
                  onTutorialAction?.('opened-create');
                }}
                className={`feature-pop-sm inline-flex min-h-[44px] items-center justify-center gap-2 px-4 py-2 text-sm font-bold whitespace-nowrap shrink-0 transition ${systemAccent.btnClass}`}
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Folder</span>
              </button>
            )}
          </div>
        )}
      </div>

      {folderNames.length === 0 ? (
        <div className={`rounded-2xl border p-8 sm:p-10 text-center shadow-sm ${systemAccent.headerBox}`}>
          <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${systemAccent.iconBg}`}>
            <Folder className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-lg font-extrabold text-slate-900">
            Belum Ada {system === 'materials' ? systemLabel : `Materi ${systemLabel}`}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {mode === 'setup'
              ? 'Buat folder baru, muat contoh soal, atau ikuti Tutorial interaktif untuk panduan langkah demi langkah.'
              : canManage
                ? `Buka pengaturan ${systemLabel} terlebih dahulu untuk menambahkan materi.`
                : `Belum ada folder ${systemLabel.toLowerCase()} yang tersedia di perangkat ini.`}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {mode === 'setup' && (
              <button
                type="button"
                data-tutorial-id={folderNames.length === 0 ? 'tutorial-add-btn-empty' : undefined}
                onClick={() => {
                  setNameInput('');
                  setNameModalMode('new');
                  onTutorialAction?.('opened-create');
                }}
                className={`min-h-[44px] px-4 py-2 text-sm font-bold transition ${systemAccent.btnClass}`}
              >
                Buat Folder Baru
              </button>
            )}
            {onStartTutorial && (
              <button
                type="button"
                onClick={onStartTutorial}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-100"
              >
                <HelpCircle className="h-4 w-4" />
                <span>Mulai Tutorial</span>
              </button>
            )}
            {onLoadSample && (
              <button
                type="button"
                onClick={onLoadSample}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Muat Contoh Soal Matematika
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {folderNames.map((fName) => {
            const count =
              system === 'quiz'
                ? folders[fName].questions.length
                : system === 'treasure'
                  ? treasureFolders[fName].boxes.length
                  : system === 'materials'
                    ? materialFolders[fName].items.length
                    : adventureFolders[fName].questions.length;

            const unitLabel =
              system === 'treasure'
                ? 'Peti'
                : system === 'materials'
                  ? 'Topik'
                  : 'Soal';

            let modeDesc = '';
            if (system === 'quiz') {
              modeDesc =
                folders[fName].config.displayMode === 'split'
                  ? 'Duel Layar Terbagi'
                  : 'Layar Tunggal';
            } else if (system === 'treasure') {
              modeDesc =
                treasureFolders[fName].config.mode === '2'
                  ? 'Mode Kotak Langsung'
                  : 'Mode Pop-up';
            } else if (system === 'materials') {
              modeDesc = 'Materi & Rumus';
            } else {
              const aCfg = adventureFolders[fName].config;
              modeDesc =
                aCfg.playMode === 'team'
                  ? `${aCfg.participantCount} Kelompok · ${aCfg.boardSize} Petak`
                  : `${aCfg.participantCount} Individu · ${aCfg.boardSize} Petak`;
            }

            const isTutorialTarget = Boolean(
              tutorialFolderName
                ? fName === tutorialFolderName
                : fName === folderNames[0]
            );

            return (
              <div
                key={fName}
                data-tutorial-id={isTutorialTarget ? 'tutorial-target-card' : undefined}
                className={`feature-pop group relative flex flex-col justify-between rounded-2xl border p-5 shadow-sm ${systemAccent.cardSurface}`}
              >
                <div
                  role="button"
                  tabIndex={0}
                  onMouseDown={() => startLongPress(fName)}
                  onMouseUp={cancelLongPress}
                  onMouseLeave={cancelLongPress}
                  onTouchStart={() => startLongPress(fName)}
                  onTouchEnd={cancelLongPress}
                  onClick={() => handleCardClick(fName)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenFolder(fName);
                    }
                  }}
                  className="cursor-pointer text-left focus-visible:outline-none"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${systemAccent.iconBg}`}
                      >
                        {system === 'adventure' ? (
                          <Compass className="h-5 w-5" />
                        ) : system === 'materials' ? (
                          <BookOpen className="h-5 w-5" />
                        ) : (
                          <Folder className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-extrabold text-slate-900 line-clamp-2 leading-snug">
                          {fName}
                        </h3>
                        <p className={`font-mono text-xs font-bold tabular-nums ${systemAccent.accentText}`}>
                          {count} {unitLabel}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">
                    {modeDesc}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenFolder(fName)}
                      className={`feature-pop-sm inline-flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 text-sm font-bold transition ${
                        mode === 'play'
                          ? systemAccent.btnClass
                          : 'rounded-xl border border-slate-200 bg-white/90 text-slate-700 hover:bg-white'
                      }`}
                    >
                      {mode === 'play' ? (
                        system === 'materials' ? (
                          <>
                            <BookOpen className="h-4 w-4" /> Buka Materi
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4 fill-current" /> Mulai
                          </>
                        )
                      ) : (
                        <>
                          <Pencil className="h-4 w-4" /> Edit Materi
                        </>
                      )}
                    </button>
                  </div>

                  {showFolderOptions && (
                    <button
                      type="button"
                      data-tutorial-id={isTutorialTarget ? 'tutorial-target-more' : undefined}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOptFolder(fName);
                        onTutorialAction?.('opened-more', fName);
                      }}
                      className="feature-pop-sm inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      aria-label={`Opsi folder ${fName}`}
                      title="Opsi & Pengaturan"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Folder Options Modal */}
      {optFolder && (
        <div
          className={`fixed inset-0 ${
            isTutorialOverlayModal ? 'z-[65]' : 'z-50'
          } flex items-center justify-center bg-slate-900/55 p-4`}
          role="dialog"
          aria-modal="true"
        >
          <div
            data-tutorial-id="tutorial-more-menu"
            className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-extrabold text-slate-900 truncate pr-2">
                {optFolder}
              </h2>
              <button
                type="button"
                onClick={() => setOptFolder(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setNameInput(optFolder);
                  setNameModalMode('rename');
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-4 w-4 text-sky-600" />
                Ganti Nama Folder
              </button>

              {onDuplicateFolder && (
                <button
                  type="button"
                  onClick={() => {
                    const target = optFolder;
                    setOptFolder(null);
                    onDuplicateFolder(target);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-4 w-4 text-sky-600" />
                  Duplikasi Folder
                </button>
              )}

              {system === 'quiz' ? (
                <button
                  type="button"
                  onClick={() => openQuizConfig(optFolder)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
                >
                  <Settings className="h-4 w-4" />
                  Pengaturan Kuis
                </button>
              ) : system === 'treasure' ? (
                <button
                  type="button"
                  onClick={() => openTreasureConfig(optFolder)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-violet-700"
                >
                  <Settings className="h-4 w-4" />
                  Pengaturan Harta Karun
                </button>
              ) : system === 'adventure' ? (
                <button
                  type="button"
                  onClick={() => openAdventureConfig(optFolder)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-orange-700"
                >
                  <Settings className="h-4 w-4" />
                  Pengaturan Peta Petualangan
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(optFolder);
                  setOptFolder(null);
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-rose-700"
              >
                <Trash2 className="h-4 w-4" />
                Hapus Folder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New / Rename Folder Modal */}
      {nameModalMode && (
        <div
          className={`fixed inset-0 ${
            isTutorialOverlayModal ? 'z-[65]' : 'z-50'
          } flex items-center justify-center bg-slate-900/55 p-4`}
          role="dialog"
          aria-modal="true"
        >
          <form
            data-tutorial-id="tutorial-create-modal"
            onSubmit={handleNameSubmit}
            className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              {nameModalMode === 'new'
                ? `Buat Folder ${systemLabel} Baru`
                : 'Ganti Nama Folder'}
            </h2>
            <input
              type="text"
              autoFocus
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Contoh: Bangun Ruang Sisi Datar"
              className="mt-4 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            {tutorialStage === 'fb-create-modal' && nameModalMode === 'new' && (
              <div className="mt-2.5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setNameInput(buildExampleFolderName())}
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100"
                >
                  Isi Nama Contoh Otomatis
                </button>
              </div>
            )}
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setNameModalMode(null);
                  if (tutorialStage === 'fb-create-modal') {
                    onTutorialAction?.('canceled-create');
                  }
                }}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className={`flex-1 min-h-[44px] px-4 py-2 text-sm font-bold ${systemAccent.btnClass}`}
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Folder Confirmation */}
      {deleteTarget && (
        <div
          className={`fixed inset-0 ${
            isTutorialOverlayModal ? 'z-[65]' : 'z-50'
          } flex items-center justify-center bg-slate-900/55 p-4`}
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
            <h2 className="font-display text-lg font-extrabold text-rose-600">
              Hapus Folder?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Yakin ingin menghapus folder{' '}
              <span className="font-bold text-slate-900">{deleteTarget}</span> beserta
              seluruh isinya?
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteFolder(deleteTarget);
                  setDeleteTarget(null);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-rose-700"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Config Modal */}
      {quizConfigTarget && (
        <div
          className={`fixed inset-0 ${
            isTutorialOverlayModal ? 'z-[65]' : 'z-50'
          } flex items-center justify-center bg-slate-900/55 p-4`}
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  Pengaturan Kuis
                </h2>
                <p className="text-sm text-slate-600">{quizConfigTarget}</p>
              </div>
              <button
                type="button"
                onClick={() => setQuizConfigTarget(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                <p className="text-sm font-bold text-slate-900">
                  Tampilan &amp; Mode Layar Terbagi
                </p>
                <select
                  value={quizCfg.displayMode}
                  onChange={(e) =>
                    setQuizCfg({
                      ...quizCfg,
                      displayMode: e.target.value as 'single' | 'split',
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                >
                  <option value="single">Normal (1 Layar Penuh)</option>
                  <option value="split">Mode Duel (Layar Terbagi 2 Pemain)</option>
                </select>
                <select
                  value={quizCfg.duelType}
                  onChange={(e) =>
                    setQuizCfg({
                      ...quizCfg,
                      duelType: e.target.value as 'normal' | 'rebutan',
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                >
                  <option value="normal">Duel Normal (Masing-masing)</option>
                  <option value="rebutan">Saling Cepat (Kunci Lawan)</option>
                </select>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                <p className="text-sm font-bold text-slate-900">
                  Waktu Pengerjaan
                </p>
                <select
                  value={quizCfg.timerOn}
                  onChange={(e) =>
                    setQuizCfg({ ...quizCfg, timerOn: e.target.value as 'off' | 'on' })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                >
                  <option value="off">Timer Mati</option>
                  <option value="on">Timer Nyala</option>
                </select>
                <select
                  value={quizCfg.mode}
                  onChange={(e) =>
                    setQuizCfg({ ...quizCfg, mode: e.target.value as '1' | '2' })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                >
                  <option value="1">Ketat (Per Soal)</option>
                  <option value="2">Bebas (Total Waktu)</option>
                </select>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    value={quizCfg.duration}
                    onChange={(e) =>
                      setQuizCfg({
                        ...quizCfg,
                        duration: Math.max(1, parseInt(e.target.value, 10) || 1),
                      })
                    }
                    className="flex-1 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold tabular-nums text-slate-900"
                  />
                  <select
                    value={quizCfg.unit}
                    onChange={(e) =>
                      setQuizCfg({
                        ...quizCfg,
                        unit: e.target.value as 'detik' | 'menit' | 'jam',
                      })
                    }
                    className="flex-1 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                  >
                    <option value="detik">Detik</option>
                    <option value="menit">Menit</option>
                    <option value="jam">Jam</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                <p className="text-sm font-bold text-slate-900">
                  Aturan Skor &amp; Navigasi
                </p>
                <select
                  value={quizCfg.scoreMode}
                  onChange={(e) =>
                    setQuizCfg({
                      ...quizCfg,
                      scoreMode: e.target.value as 'general' | 'specific',
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                >
                  <option value="general">Skor Pukul Rata (General)</option>
                  <option value="specific">Skor Spesifik (Bobot Per Soal)</option>
                </select>

                {quizCfg.scoreMode === 'general' && (
                  <div className="flex items-center gap-3">
                    <label className="text-sm font-medium text-slate-700 whitespace-nowrap">
                      Poin per Soal:
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={quizCfg.globalPoin}
                      onChange={(e) =>
                        setQuizCfg({
                          ...quizCfg,
                          globalPoin: parseInt(e.target.value, 10) || 10,
                        })
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold tabular-nums text-slate-900"
                    />
                  </div>
                )}

                <select
                  value={quizCfg.navMode}
                  onChange={(e) =>
                    setQuizCfg({
                      ...quizCfg,
                      navMode: e.target.value as 'manual' | 'auto',
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                >
                  <option value="manual">Lanjut Soal: Manual (Klik)</option>
                  <option value="auto">Lanjut Soal: Otomatis (Waktu)</option>
                </select>

                {quizCfg.navMode === 'auto' && (
                  <div className="flex items-center gap-3">
                    <label className="text-sm font-medium text-slate-700 whitespace-nowrap">
                      Hitung Mundur (detik):
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={quizCfg.autoNextTimer}
                      onChange={(e) =>
                        setQuizCfg({
                          ...quizCfg,
                          autoNextTimer: Math.max(1, parseInt(e.target.value, 10) || 3),
                        })
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold tabular-nums text-slate-900"
                    />
                  </div>
                )}

                <select
                  value={quizCfg.shuffleMode}
                  onChange={(e) =>
                    setQuizCfg({
                      ...quizCfg,
                      shuffleMode: e.target.value as 'no' | 'yes',
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                >
                  <option value="no">Soal Normal (Tidak Diacak)</option>
                  <option value="yes">Acak Urutan Soal &amp; Opsi</option>
                </select>

                <select
                  value={quizCfg.showFeedback}
                  onChange={(e) =>
                    setQuizCfg({
                      ...quizCfg,
                      showFeedback: e.target.value as 'no' | 'yes',
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                >
                  <option value="no">Rahasiakan Benar/Salah</option>
                  <option value="yes">Tampilkan Benar/Salah (Otomatis)</option>
                </select>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                  <span className="text-sm font-bold text-slate-900">
                    Musik Latar Kuis
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuizCfg({
                        ...quizCfg,
                        soundEnabled: quizCfg.soundEnabled === false,
                      })
                    }
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold ${
                      quizCfg.soundEnabled !== false
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {quizCfg.soundEnabled !== false ? (
                      <Volume2 className="h-3.5 w-3.5" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5" />
                    )}
                    Musik: {quizCfg.soundEnabled !== false ? 'Nyala' : 'Mati'}
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setQuizConfigTarget(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveQuizConfig(quizConfigTarget, quizCfg);
                  setQuizConfigTarget(null);
                  onShowAlert('Berhasil', 'Pengaturan kuis telah disimpan!');
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Treasure Config Modal */}
      {treasureConfigTarget && (
        <div
          className={`fixed inset-0 ${
            isTutorialOverlayModal ? 'z-[65]' : 'z-50'
          } flex items-center justify-center bg-slate-900/55 p-4`}
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Pengaturan Harta Karun
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">{treasureConfigTarget}</p>
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <label className="block text-sm font-bold text-slate-900 mb-2">
                  Mode Bermain
                </label>
                <select
                  value={treasureCfg.mode}
                  onChange={(e) =>
                    setTreasureCfg({
                      ...treasureCfg,
                      mode: e.target.value as '1' | '2',
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                >
                  <option value="1">Mode 1: Pop-up Tengah (Gantian)</option>
                  <option value="2">Mode 2: Kotak Langsung (Multi / Bersamaan)</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <span className="text-sm font-bold text-slate-900">
                  Musik Latar Peti
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setTreasureCfg({
                      ...treasureCfg,
                      soundEnabled: treasureCfg.soundEnabled === false,
                    })
                  }
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                    treasureCfg.soundEnabled !== false
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {treasureCfg.soundEnabled !== false ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  Musik: {treasureCfg.soundEnabled !== false ? 'Nyala' : 'Mati'}
                </button>
              </div>
            </div>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setTreasureConfigTarget(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveTreasureConfig(treasureConfigTarget, treasureCfg);
                  setTreasureConfigTarget(null);
                  onShowAlert('Berhasil', 'Pengaturan harta karun telah disimpan!');
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-violet-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-violet-700"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Adventure Quick Config Modal */}
      {adventureConfigTarget && (
        <div
          className={`fixed inset-0 ${
            isTutorialOverlayModal ? 'z-[65]' : 'z-50'
          } flex items-center justify-center bg-slate-900/55 p-4`}
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  Pengaturan Peta Petualangan
                </h2>
                <p className="text-sm text-slate-600">{adventureConfigTarget}</p>
              </div>
              <button
                type="button"
                onClick={() => setAdventureConfigTarget(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
              <p className="text-sm font-bold text-slate-900">
                Mode Bermain (Individu / Berkelompok)
              </p>
              <select
                value={advCfg.playMode}
                onChange={(e) => {
                  const nextMode = e.target.value as 'individual' | 'team';
                  setAdvCfg({
                    ...advCfg,
                    playMode: nextMode,
                    participantCount: nextMode === 'individual' ? 2 : 4,
                  });
                }}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
              >
                <option value="individual">Individu (1–4 Pemain)</option>
                <option value="team">Berkelompok (2–6 Kelompok)</option>
              </select>
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-slate-700 whitespace-nowrap">
                  Jumlah Peserta:
                </label>
                <input
                  type="number"
                  min={advCfg.playMode === 'individual' ? 1 : 2}
                  max={advCfg.playMode === 'individual' ? 4 : 6}
                  value={advCfg.participantCount}
                  onChange={(e) =>
                    setAdvCfg({
                      ...advCfg,
                      participantCount: Math.max(
                        advCfg.playMode === 'individual' ? 1 : 2,
                        Math.min(
                          advCfg.playMode === 'individual' ? 4 : 6,
                          parseInt(e.target.value, 10) || 2
                        )
                      ),
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
              <p className="text-sm font-bold text-slate-900">
                Papan &amp; Aturan Game
              </p>
              <select
                value={advCfg.theme}
                onChange={(e) =>
                  setAdvCfg({
                    ...advCfg,
                    theme: e.target.value as AdventureTheme,
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
              >
                <option value="pulau">Tema: Pulau Tropis</option>
                <option value="hutan">Tema: Hutan Rimba</option>
                <option value="angkasa">Tema: Luar Angkasa</option>
                <option value="kerajaan">Tema: Kastil Kerajaan</option>
              </select>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm font-medium text-slate-700">
                  <span>Panjang Perjalanan (Petak)</span>
                  <span className="font-bold text-orange-600 tabular-nums">
                    {advCfg.boardSize} Petak
                  </span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={60}
                  value={advCfg.boardSize}
                  onChange={(e) =>
                    setAdvCfg({
                      ...advCfg,
                      boardSize: Math.max(
                        6,
                        Math.min(60, parseInt(e.target.value, 10) || 16)
                      ),
                    })
                  }
                  className="w-full accent-orange-600 cursor-pointer"
                />
              </div>

              <select
                value={advCfg.moveMethod}
                onChange={(e) =>
                  setAdvCfg({
                    ...advCfg,
                    moveMethod: e.target.value as 'dice' | 'sequential',
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
              >
                <option value="dice">Langkah: Lempar Dadu (1–6)</option>
                <option value="sequential">Langkah: Maju +1 per Soal Benar</option>
              </select>

              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    Waktu Menjawab Soal
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAdvCfg({
                        ...advCfg,
                        timerEnabled: !advCfg.timerEnabled,
                      })
                    }
                    className={`min-h-[40px] rounded-xl px-3 py-1 text-xs font-bold ${
                      advCfg.timerEnabled
                        ? 'bg-orange-600 text-white hover:bg-orange-700'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {advCfg.timerEnabled ? 'Aktif' : 'Tanpa Batas'}
                  </button>
                </div>
                {advCfg.timerEnabled && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={5}
                      max={300}
                      value={advCfg.timerSeconds}
                      onChange={(e) =>
                        setAdvCfg({
                          ...advCfg,
                          timerSeconds: Math.max(
                            5,
                            Math.min(300, parseInt(e.target.value, 10) || 30)
                          ),
                        })
                      }
                      className="w-24 min-h-[40px] rounded-xl border border-slate-300 px-2.5 py-1 text-sm font-bold tabular-nums text-slate-900"
                    />
                    <span className="text-sm text-slate-600">detik per soal</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setAdventureConfigTarget(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveAdventureConfig(adventureConfigTarget, advCfg);
                  setAdventureConfigTarget(null);
                  onShowAlert(
                    'Berhasil',
                    'Pengaturan Peta Petualangan telah disimpan!'
                  );
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-orange-700"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
