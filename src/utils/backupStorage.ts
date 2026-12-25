import { normalizeMaterialFolders, SAMPLE_APP_DATA } from '../data/sampleData';
import {
  AppData,
  DEFAULT_ADVENTURE_CONFIG,
  DEFAULT_QUIZ_CONFIG,
  DEFAULT_TREASURE_CONFIG,
} from '../types/ludoEdu';

export interface BackupSelection {
  materialFolders: string[];
  folders: string[];
  adventureFolders: string[];
  treasureFolders: string[];
  includeSpin: boolean;
  includePassword: boolean;
}

export interface BackupIncludedSections {
  materialFolders: boolean;
  folders: boolean;
  adventureFolders: boolean;
  treasureFolders: boolean;
  spinList: boolean;
  teacherPassword: boolean;
}

export interface ParsedBackupResult {
  data: AppData;
  isPartial: boolean;
  includedSections: BackupIncludedSections;
}

export type ConflictResolution = 'overwrite' | 'skip' | 'copy';

export type BackupModuleKey =
  | 'materialFolders'
  | 'folders'
  | 'adventureFolders'
  | 'treasureFolders';

export interface BackupConflictItem {
  module: BackupModuleKey;
  label: string;
  name: string;
}

export interface BackupMergeSummary {
  isPartial: boolean;
  resolution: ConflictResolution;
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  copiedCount: number;
  addedNames: string[];
  updatedNames: string[];
  skippedNames: string[];
  copiedNames: string[];
}

interface FSFileHandle {
  kind: 'file';
  name: string;
  getFile: () => Promise<File>;
}

interface WindowWithFS {
  showOpenFilePicker?: (opts?: unknown) => Promise<FSFileHandle[]>;
}

export function supportsOpenFilePicker(): boolean {
  const w = window as unknown as WindowWithFS;
  return typeof w.showOpenFilePicker === 'function';
}

export function makeUniqueFolderName(
  baseName: string,
  existingMap: Record<string, unknown>,
  suffix = 'Salinan'
): string {
  const escaped = suffix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const root =
    baseName.replace(new RegExp(`\\s+\\(${escaped}(?: \\d+)?\\)$`, 'i'), '').trim() ||
    baseName;
  let candidate = `${root} (${suffix})`;
  let n = 2;
  while (Object.prototype.hasOwnProperty.call(existingMap, candidate)) {
    candidate = `${root} (${suffix} ${n})`;
    n += 1;
  }
  return candidate;
}

export function buildBackupFilename(customBase?: string): string {
  const cleaned = (customBase || '')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\.(json|txt)$/i, '');
  if (cleaned) {
    return `${cleaned}.json`;
  }
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(
    d.getHours()
  )}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
  return `MathEdu-Backup-${stamp}.json`;
}

export function createFullBackupSelection(appData: AppData): BackupSelection {
  return {
    materialFolders: Object.keys(appData.materialFolders || {}),
    folders: Object.keys(appData.folders || {}),
    adventureFolders: Object.keys(appData.adventureFolders || {}),
    treasureFolders: Object.keys(appData.treasureFolders || {}),
    includeSpin: true,
    includePassword: true,
  };
}

export function isBackupSelectionComplete(
  appData: AppData,
  selection: BackupSelection
): boolean {
  const allMat = Object.keys(appData.materialFolders || {});
  const allQuiz = Object.keys(appData.folders || {});
  const allAdv = Object.keys(appData.adventureFolders || {});
  const allTreas = Object.keys(appData.treasureFolders || {});
  return (
    selection.includeSpin &&
    selection.includePassword &&
    allMat.every((k) => selection.materialFolders.includes(k)) &&
    allQuiz.every((k) => selection.folders.includes(k)) &&
    allAdv.every((k) => selection.adventureFolders.includes(k)) &&
    allTreas.every((k) => selection.treasureFolders.includes(k))
  );
}

export function filterAppDataBySelection(
  appData: AppData,
  selection: BackupSelection
): { data: AppData; isPartial: boolean; includedSections: BackupIncludedSections } {
  const isPartial = !isBackupSelectionComplete(appData, selection);
  const materialFolders: AppData['materialFolders'] = {};
  for (const name of selection.materialFolders) {
    if (appData.materialFolders?.[name]) {
      materialFolders[name] = appData.materialFolders[name];
    }
  }
  const folders: AppData['folders'] = {};
  for (const name of selection.folders) {
    if (appData.folders?.[name]) {
      folders[name] = appData.folders[name];
    }
  }
  const adventureFolders: AppData['adventureFolders'] = {};
  for (const name of selection.adventureFolders) {
    if (appData.adventureFolders?.[name]) {
      adventureFolders[name] = appData.adventureFolders[name];
    }
  }
  const treasureFolders: AppData['treasureFolders'] = {};
  for (const name of selection.treasureFolders) {
    if (appData.treasureFolders?.[name]) {
      treasureFolders[name] = appData.treasureFolders[name];
    }
  }
  const firstMatKey = Object.keys(materialFolders)[0];

  const includedSections: BackupIncludedSections = {
    materialFolders: Object.keys(materialFolders).length > 0,
    folders: Object.keys(folders).length > 0,
    adventureFolders: Object.keys(adventureFolders).length > 0,
    treasureFolders: Object.keys(treasureFolders).length > 0,
    spinList: selection.includeSpin,
    teacherPassword: selection.includePassword,
  };

  return {
    data: {
      materialFolders,
      materials: firstMatKey ? materialFolders[firstMatKey].items : [],
      folders,
      adventureFolders,
      treasureFolders,
      spinList: selection.includeSpin ? appData.spinList : [],
      historyList: selection.includeSpin ? appData.historyList : [],
      teacherPassword: selection.includePassword ? appData.teacherPassword : '',
    },
    isPartial,
    includedSections,
  };
}

export function buildBackupPayload(
  appData: AppData,
  customBaseName?: string,
  options?: {
    partialBackup?: boolean;
    includedSections?: BackupIncludedSections;
  }
): { fileName: string; payload: string } {
  const fileName = buildBackupFilename(customBaseName);
  const body: Record<string, unknown> = {
    app: 'Math Edu',
    version: 2,
    exportedAt: new Date().toISOString(),
    data: appData,
  };
  if (options?.partialBackup) {
    body.partialBackup = true;
    if (options.includedSections) {
      body.includedSections = options.includedSections;
    }
  }
  return { fileName, payload: JSON.stringify(body, null, 2) };
}

function triggerBlobDownload(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function triggerManualBackupDownload(
  appData: AppData,
  customBaseName?: string,
  options?: {
    partialBackup?: boolean;
    includedSections?: BackupIncludedSections;
  }
): string {
  const { fileName, payload } = buildBackupPayload(appData, customBaseName, options);
  triggerBlobDownload(
    fileName,
    new Blob([payload], { type: 'application/json;charset=utf-8' })
  );
  return fileName;
}

function isStandaloneBundleHtml(htmlText: string): boolean {
  const lower = htmlText.toLowerCase();
  const hasExternalModuleScript = /<script\b[^>]*type\s*=\s*["']module["'][^>]*\bsrc\s*=/i.test(
    htmlText
  );
  return (
    htmlText.length > 50000 &&
    lower.includes('<html') &&
    htmlText.includes('Math Edu') &&
    !hasExternalModuleScript
  );
}

async function fetchStandaloneHtmlText(): Promise<string | null> {
  const candidates = [
    { url: './Math-Edu-Offline.html', cache: 'no-store' as RequestCache },
    { url: '/Math-Edu-Offline.html', cache: 'no-store' as RequestCache },
    { url: './index.html', cache: 'default' as RequestCache },
    { url: '/', cache: 'default' as RequestCache },
  ];

  for (const item of candidates) {
    try {
      const resp = await fetch(item.url, {
        cache: item.cache,
        credentials: 'same-origin',
      });
      if (!resp.ok) continue;
      const htmlText = await resp.text();
      if (isStandaloneBundleHtml(htmlText)) {
        return htmlText;
      }
    } catch {
      // Lanjutkan ke kandidat berikutnya
    }
  }
  return null;
}

export async function downloadStandaloneHtmlApp(): Promise<{
  ok: boolean;
  type: 'success' | 'info' | 'error';
  message: string;
}> {
  if (
    window.location.protocol === 'file:' ||
    window.location.protocol === 'content:'
  ) {
    return {
      ok: true,
      type: 'info',
      message: 'Anda sudah sedang membuka aplikasi versi 1 file HTML offline.',
    };
  }

  const ua = window.navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isInAppWebView =
    /WhatsApp|FBAN|FBAV|Instagram|Line\/|MicroMessenger|Telegram|; wv\)/i.test(ua);

  const htmlText = await fetchStandaloneHtmlText();

  if (!htmlText) {
    if (isInAppWebView) {
      return {
        ok: false,
        type: 'info',
        message:
          'Browser di dalam WhatsApp/aplikasi membatasi unduhan file HTML.\n\nKetuk menu titik tiga (⋮) atau ikon Bagikan lalu pilih "Buka di Chrome" (Android) atau "Buka di Safari" (iPhone), kemudian tekan tombol unduh kembali.',
      };
    }
    return {
      ok: false,
      type: 'error',
      message:
        'File HTML offline gagal diambil dari server preview atau membutuhkan izin akses browser.\n\nPastikan membuka tautan langsung di browser utama (Chrome/Safari) lalu coba lagi.',
    };
  }

  const htmlBlob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });

  // Di iPhone/iPad (atau WebView yang mendukung Web Share file), gunakan menu Bagikan sistem agar bisa "Simpan ke File"
  if (isIOS && typeof window.navigator.share === 'function' && typeof File === 'function') {
    try {
      const htmlFile = new File([htmlBlob], 'Math-Edu-Offline.html', {
        type: 'text/html;charset=utf-8',
      });
      if (!window.navigator.canShare || window.navigator.canShare({ files: [htmlFile] })) {
        await window.navigator.share({
          files: [htmlFile],
          title: 'Math-Edu-Offline.html',
        });
        return {
          ok: true,
          type: 'success',
          message:
            'Menu Bagikan iOS terbuka. Pilih "Simpan ke File".\n\nTips iPhone/iPad: Untuk 100% offline langsung tanpa aplikasi tambahan, buka link aplikasi ini di Safari lalu pilih Bagikan → Tambahkan ke Layar Utama.',
        };
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return {
          ok: false,
          type: 'info',
          message: 'Penyimpanan file HTML dibatalkan.',
        };
      }
      // Jika NotAllowedError atau tidak didukung, lanjut ke fallback unduhan standar
    }
  }

  if (isInAppWebView) {
    return {
      ok: false,
      type: 'info',
      message:
        'Anda sedang membuka aplikasi dari WebView (misalnya WhatsApp). Browser bawaan aplikasi tidak mengizinkan unduhan file Blob.\n\nSilakan pilih menu titik tiga (⋮) / Bagikan → "Buka di Chrome" (Android) atau "Buka di Safari" (iPhone) untuk mengunduh atau memasang aplikasi offline.',
    };
  }

  triggerBlobDownload('Math-Edu-Offline.html', htmlBlob);

  if (isIOS) {
    return {
      ok: true,
      type: 'success',
      message:
        'Unduhan "Math-Edu-Offline.html" dimulai. Jika tidak otomatis tersimpan di iPhone/iPad, ketuk ikon unduhan di Safari lalu pilih "Simpan ke File".\n\nUntuk pemakaian offline paling praktis di iOS (tanpa APK), buka link aplikasi ini di Safari → Bagikan → Tambahkan ke Layar Utama.',
    };
  }

  if (isAndroid) {
    return {
      ok: true,
      type: 'success',
      message:
        'File "Math-Edu-Offline.html" berhasil diunduh ke folder Download HP. Buka file menggunakan browser/aplikasi HTML Viewer offline.',
    };
  }

  return {
    ok: true,
    type: 'success',
    message:
      'File "Math-Edu-Offline.html" berhasil diunduh. File ini dapat langsung dibuka offline di browser atau web pembaca HTML.',
  };
}

export async function openBackupFileWithPicker(): Promise<File | null> {
  const w = window as unknown as WindowWithFS;
  if (typeof w.showOpenFilePicker === 'function') {
    try {
      const [fileHandle] = await w.showOpenFilePicker({
        multiple: false,
        startIn: 'documents',
        types: [
          {
            description: 'File Cadangan Math Edu (.json / .txt)',
            accept: {
              'application/json': ['.json'],
              'text/plain': ['.txt'],
            },
          },
        ],
      });
      if (fileHandle) {
        return await fileHandle.getFile();
      }
      return null;
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return null;
    }
  }
  return null;
}

export function parseBackupFile(rawInput: string): ParsedBackupResult {
  const parsed = JSON.parse(rawInput);
  const isPartial = Boolean(
    parsed && typeof parsed === 'object' && parsed.partialBackup === true
  );
  const rawIncluded =
    parsed &&
    typeof parsed === 'object' &&
    parsed.includedSections &&
    typeof parsed.includedSections === 'object'
      ? (parsed.includedSections as Partial<BackupIncludedSections>)
      : null;

  const candidate =
    parsed && typeof parsed === 'object' && parsed.data && typeof parsed.data === 'object'
      ? parsed.data
      : parsed;

  if (!candidate || typeof candidate !== 'object') {
    throw new Error('Format file cadangan tidak valid.');
  }

  const folders: AppData['folders'] = {};
  if (candidate.folders && typeof candidate.folders === 'object') {
    for (const [key, folder] of Object.entries(candidate.folders as Record<string, any>)) {
      if (folder && typeof folder === 'object') {
        folders[key] = {
          questions: Array.isArray(folder.questions) ? folder.questions : [],
          config: { ...DEFAULT_QUIZ_CONFIG, ...(folder.config || {}) },
        };
      }
    }
  }

  const treasureFolders: AppData['treasureFolders'] = {};
  if (candidate.treasureFolders && typeof candidate.treasureFolders === 'object') {
    for (const [key, folder] of Object.entries(
      candidate.treasureFolders as Record<string, any>
    )) {
      if (folder && typeof folder === 'object') {
        treasureFolders[key] = {
          boxes: Array.isArray(folder.boxes) ? folder.boxes : [],
          config: { ...DEFAULT_TREASURE_CONFIG, ...(folder.config || {}) },
        };
      }
    }
  }

  const adventureFolders: AppData['adventureFolders'] = {};
  if (candidate.adventureFolders && typeof candidate.adventureFolders === 'object') {
    for (const [key, folder] of Object.entries(
      candidate.adventureFolders as Record<string, any>
    )) {
      if (folder && typeof folder === 'object') {
        adventureFolders[key] = {
          questions: Array.isArray(folder.questions) ? folder.questions : [],
          config: { ...DEFAULT_ADVENTURE_CONFIG, ...(folder.config || {}) },
        };
      }
    }
  }

  const materialFolders = normalizeMaterialFolders(
    candidate.materialFolders,
    candidate.materials,
    !isPartial
  );
  const firstMatKey = Object.keys(materialFolders)[0];

  const includedSections: BackupIncludedSections = {
    materialFolders: rawIncluded
      ? Boolean(rawIncluded.materialFolders)
      : Object.keys(materialFolders).length > 0,
    folders: rawIncluded ? Boolean(rawIncluded.folders) : Object.keys(folders).length > 0,
    adventureFolders: rawIncluded
      ? Boolean(rawIncluded.adventureFolders)
      : Object.keys(adventureFolders).length > 0,
    treasureFolders: rawIncluded
      ? Boolean(rawIncluded.treasureFolders)
      : Object.keys(treasureFolders).length > 0,
    spinList: rawIncluded
      ? Boolean(rawIncluded.spinList)
      : Array.isArray(candidate.spinList),
    teacherPassword: rawIncluded
      ? Boolean(rawIncluded.teacherPassword)
      : typeof candidate.teacherPassword === 'string' &&
        candidate.teacherPassword.trim() !== '',
  };

  const hasAnyData =
    Object.keys(materialFolders).length > 0 ||
    Object.keys(folders).length > 0 ||
    Object.keys(treasureFolders).length > 0 ||
    Object.keys(adventureFolders).length > 0 ||
    includedSections.spinList ||
    includedSections.teacherPassword;

  if (!hasAnyData) {
    throw new Error('File ini tidak berisi data Math Edu yang dikenali.');
  }

  const finalAdventureFolders = isPartial
    ? adventureFolders
    : Object.keys(adventureFolders).length > 0
      ? adventureFolders
      : SAMPLE_APP_DATA.adventureFolders;

  return {
    data: {
      materialFolders,
      materials: firstMatKey ? materialFolders[firstMatKey].items : [],
      folders,
      treasureFolders,
      adventureFolders: finalAdventureFolders,
      spinList: Array.isArray(candidate.spinList) ? candidate.spinList : [],
      historyList: Array.isArray(candidate.historyList) ? candidate.historyList : [],
      teacherPassword:
        typeof candidate.teacherPassword === 'string' &&
        candidate.teacherPassword.trim() !== ''
          ? candidate.teacherPassword
          : isPartial
            ? ''
            : SAMPLE_APP_DATA.teacherPassword,
    },
    isPartial,
    includedSections,
  };
}

const MODULE_META: { key: BackupModuleKey; label: string }[] = [
  { key: 'materialFolders', label: 'Materi' },
  { key: 'folders', label: 'Kuis' },
  { key: 'adventureFolders', label: 'Peta' },
  { key: 'treasureFolders', label: 'Harta' },
];

export function detectBackupConflicts(
  current: AppData,
  parsed: ParsedBackupResult
): BackupConflictItem[] {
  const conflicts: BackupConflictItem[] = [];
  for (const mod of MODULE_META) {
    const existingMap = (current[mod.key] || {}) as Record<string, unknown>;
    const incomingMap = (parsed.data[mod.key] || {}) as Record<string, unknown>;
    for (const name of Object.keys(incomingMap)) {
      if (Object.prototype.hasOwnProperty.call(existingMap, name)) {
        conflicts.push({ module: mod.key, label: mod.label, name });
      }
    }
  }
  return conflicts;
}

export function mergeBackupIntoAppData(
  current: AppData,
  parsed: ParsedBackupResult,
  resolution: ConflictResolution = 'overwrite'
): { merged: AppData; summary: BackupMergeSummary } {
  const addedNames: string[] = [];
  const updatedNames: string[] = [];
  const skippedNames: string[] = [];
  const copiedNames: string[] = [];

  const applyMap = <T>(
    label: string,
    existingMap: Record<string, T>,
    incomingMap: Record<string, T>
  ): Record<string, T> => {
    const next: Record<string, T> = { ...existingMap };
    for (const [key, val] of Object.entries(incomingMap)) {
      if (!Object.prototype.hasOwnProperty.call(next, key)) {
        next[key] = val;
        addedNames.push(`${label}: ${key}`);
      } else if (resolution === 'overwrite') {
        next[key] = val;
        updatedNames.push(`${label}: ${key}`);
      } else if (resolution === 'skip') {
        skippedNames.push(`${label}: ${key}`);
      } else {
        const copyName = makeUniqueFolderName(key, next, 'Impor');
        next[copyName] = val;
        copiedNames.push(`${label}: ${copyName}`);
      }
    }
    return next;
  };

  // Full backup with explicit overwrite replaces cleanly
  if (!parsed.isPartial && resolution === 'overwrite') {
    for (const mod of MODULE_META) {
      const existingMap = (current[mod.key] || {}) as Record<string, unknown>;
      const incomingMap = (parsed.data[mod.key] || {}) as Record<string, unknown>;
      for (const key of Object.keys(incomingMap)) {
        if (Object.prototype.hasOwnProperty.call(existingMap, key)) {
          updatedNames.push(`${mod.label}: ${key}`);
        } else {
          addedNames.push(`${mod.label}: ${key}`);
        }
      }
    }
    return {
      merged: parsed.data,
      summary: {
        isPartial: false,
        resolution,
        addedCount: addedNames.length,
        updatedCount: updatedNames.length,
        skippedCount: 0,
        copiedCount: 0,
        addedNames,
        updatedNames,
        skippedNames,
        copiedNames,
      },
    };
  }

  const materialFolders = applyMap(
    'Materi',
    current.materialFolders || {},
    parsed.data.materialFolders || {}
  );
  const folders = applyMap('Kuis', current.folders || {}, parsed.data.folders || {});
  const adventureFolders = applyMap(
    'Peta',
    current.adventureFolders || {},
    parsed.data.adventureFolders || {}
  );
  const treasureFolders = applyMap(
    'Harta',
    current.treasureFolders || {},
    parsed.data.treasureFolders || {}
  );
  const firstMatKey = Object.keys(materialFolders)[0];

  const merged: AppData = {
    materialFolders,
    materials: firstMatKey ? materialFolders[firstMatKey].items : [],
    folders,
    adventureFolders,
    treasureFolders,
    spinList:
      parsed.includedSections.spinList && resolution !== 'skip'
        ? parsed.data.spinList
        : current.spinList,
    historyList:
      parsed.includedSections.spinList && resolution !== 'skip'
        ? parsed.data.historyList
        : current.historyList,
    teacherPassword:
      parsed.includedSections.teacherPassword &&
      parsed.data.teacherPassword.trim() !== '' &&
      resolution !== 'skip'
        ? parsed.data.teacherPassword
        : current.teacherPassword,
  };

  return {
    merged,
    summary: {
      isPartial: parsed.isPartial || resolution !== 'overwrite',
      resolution,
      addedCount: addedNames.length,
      updatedCount: updatedNames.length,
      skippedCount: skippedNames.length,
      copiedCount: copiedNames.length,
      addedNames,
      updatedNames,
      skippedNames,
      copiedNames,
    },
  };
}
