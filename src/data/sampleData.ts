import {
  AppData,
  DEFAULT_ADVENTURE_CONFIG,
  DEFAULT_QUIZ_CONFIG,
  DEFAULT_TREASURE_CONFIG,
} from '../types/ludoEdu';
import {
  readAppDataFromIndexedDB,
  SaveStorageResult,
  writeAppDataToIndexedDB,
  writeAppDataToLocalStorageFallback,
} from '../utils/appStorage';

export const DEFAULT_TEACHER_PASSWORD = 'guru123';

export const SAMPLE_APP_DATA: AppData = {
  folders: {
    'Bangun Ruang Mudah': {
      config: { ...DEFAULT_QUIZ_CONFIG, showFeedback: 'yes' },
      questions: [
        {
          soal: 'Banyaknya bidang sisi pada sebuah kubus adalah...',
          benar: '6 sisi',
          opsi: ['4 sisi', '5 sisi', '6 sisi', '8 sisi'],
          img: null,
          poin: 10,
        },
        {
          soal: 'Setiap sisi pada bangun ruang kubus berbentuk...',
          benar: 'Persegi',
          opsi: ['Segitiga', 'Persegi', 'Lingkaran', 'Trapesium'],
          img: null,
          poin: 10,
        },
        {
          soal: 'Banyaknya rusuk pada sebuah balok adalah...',
          benar: '12 rusuk',
          opsi: ['6 rusuk', '8 rusuk', '10 rusuk', '12 rusuk'],
          img: null,
          poin: 10,
        },
        {
          soal: 'Volume kubus dengan panjang rusuk $s = 3\\text{ cm}$ adalah...',
          benar: '$27\\text{ cm}^3$',
          opsi: ['$9\\text{ cm}^3$', '$18\\text{ cm}^3$', '$27\\text{ cm}^3$', '$36\\text{ cm}^3$'],
          img: null,
          poin: 10,
        },
        {
          soal: 'Banyaknya titik sudut pada sebuah limas segiempat adalah...',
          benar: '5 titik sudut',
          opsi: ['4 titik sudut', '5 titik sudut', '6 titik sudut', '8 titik sudut'],
          img: null,
          poin: 10,
        },
      ],
    },
  },
  treasureFolders: {
    'Kotak Harta Mudah: Bangun Ruang': {
      config: { ...DEFAULT_TREASURE_CONFIG, mode: '1' },
      boxes: [
        { soal: 'Berapa jumlah titik sudut pada sebuah kubus?', jawaban: '8' },
        { soal: 'Berapa jumlah sisi pada sebuah balok?', jawaban: '6' },
        { soal: 'Berapa banyak seluruh sisi pada prisma segitiga?', jawaban: '5' },
        { soal: 'Hitung volume kubus dengan rusuk $s = 2\\text{ cm}$ (tulis angkanya saja)!', jawaban: '8' },
        { soal: 'Berapa jumlah rusuk pada limas segitiga?', jawaban: '6' },
        { soal: 'Berapa jumlah titik sudut pada prisma segitiga?', jawaban: '6' },
      ],
    },
  },
  adventureFolders: {
    'Peta Mudah: Bangun Ruang': {
      config: { ...DEFAULT_ADVENTURE_CONFIG },
      questions: [
        {
          soal: 'Bangun ruang sisi datar yang semua rusuknya sama panjang adalah...',
          type: 'choice',
          benar: 'Kubus',
          opsi: ['Balok', 'Kubus', 'Prisma segitiga', 'Limas segiempat'],
          img: null,
          poin: 10,
        },
        {
          soal: 'Berapa jumlah titik sudut pada sebuah balok?',
          type: 'short',
          benar: '8',
          opsi: [],
          img: null,
          poin: 10,
        },
        {
          soal: 'Banyaknya sisi tegak berbentuk segitiga pada limas segiempat adalah...',
          type: 'choice',
          benar: '4 sisi',
          opsi: ['3 sisi', '4 sisi', '5 sisi', '6 sisi'],
          img: null,
          poin: 10,
        },
        {
          soal: 'Hitunglah volume balok dengan $p = 4\\text{ cm}$, $l = 2\\text{ cm}$, dan $t = 3\\text{ cm}$!',
          type: 'choice',
          benar: '$24\\text{ cm}^3$',
          opsi: ['$9\\text{ cm}^3$', '$16\\text{ cm}^3$', '$24\\text{ cm}^3$', '$32\\text{ cm}^3$'],
          img: null,
          poin: 10,
        },
        {
          soal: 'Berapa jumlah rusuk pada prisma segitiga?',
          type: 'short',
          benar: '9',
          opsi: [],
          img: null,
          poin: 10,
        },
        {
          soal: 'Alas sebuah limas segiempat berbentuk persegi dengan sisi $4\\text{ cm}$. Berapa luas alasnya?',
          type: 'choice',
          benar: '$16\\text{ cm}^2$',
          opsi: ['$8\\text{ cm}^2$', '$12\\text{ cm}^2$', '$16\\text{ cm}^2$', '$20\\text{ cm}^2$'],
          img: null,
          poin: 10,
        },
      ],
    },
  },
  materialFolders: {
    'Bangun Ruang Sisi Datar': {
      items: [
        {
          id: 'mat-kubus',
          title: 'Kubus',
          subtitle: '6 Sisi Persegi Kongruen · 12 Rusuk · 8 Titik Sudut',
          shape: 'kubus',
          content:
            'Kubus adalah bangun ruang sisi datar yang dibatasi oleh $6$ buah bidang sisi berbentuk persegi yang kongruen (sama bentuk dan ukurannya).\n\nUnsur-unsur utama kubus dengan panjang rusuk $s$:\n• Jumlah sisi: $6$ persegi yang saling tegak lurus.\n• Jumlah rusuk: $12$ rusuk sama panjang.\n• Jumlah titik sudut: $8$ titik sudut.\n\nContoh: Jika panjang rusuk kubus $s = 5\\text{ cm}$, maka volumenya adalah:\n$$V = s^3 = 5^3 = 125\\text{ cm}^3$$',
          formulas: [
            '$$L_{\\text{permukaan}} = 6 \\times s^2$$',
            '$$V = s^3$$',
            '$$\\text{Total Panjang Rusuk} = 12 \\times s$$',
          ],
          images: [],
        },
        {
          id: 'mat-balok',
          title: 'Balok',
          subtitle: '3 Pasang Sisi Persegi Panjang · p, l, t',
          shape: 'balok',
          content:
            'Balok adalah bangun ruang sisi datar yang dibatasi oleh tiga pasang persegi panjang yang sejajar dan kongruen, dengan ukuran panjang ($p$), lebar ($l$), dan tinggi ($t$).\n\nUnsur-unsur utama balok:\n• Memiliki $6$ sisi ($3$ pasang sisi berhadapan sama luas).\n• Memiliki $12$ rusuk ($4$ rusuk panjang, $4$ rusuk lebar, $4$ rusuk tinggi).\n• Memiliki $8$ titik sudut.\n\nContoh: Sebuah balok berukuran $p = 8\\text{ cm}$, $l = 5\\text{ cm}$, dan $t = 4\\text{ cm}$ memiliki luas permukaan:\n$$L = 2(pl + pt + lt) = 2(40 + 32 + 20) = 184\\text{ cm}^2$$',
          formulas: [
            '$$L_{\\text{permukaan}} = 2(p \\cdot l + p \\cdot t + l \\cdot t)$$',
            '$$V = p \\times l \\times t$$',
            '$$\\text{Total Panjang Rusuk} = 4(p + l + t)$$',
          ],
          images: [],
        },
        {
          id: 'mat-prisma',
          title: 'Prisma Tegak',
          subtitle: 'Alas & Tutup Kongruen · Sisi Tegak Persegi Panjang',
          shape: 'prisma',
          content:
            'Prisma adalah bangun ruang sisi datar yang memiliki sepasang sisi sejajar dan kongruen sebagai alas dan tutup, serta sisi-sisi tegak berbentuk persegi panjang (pada prisma tegak).\n\nUntuk prisma segi-$n$:\n• Banyak sisi = $n + 2$\n• Banyak rusuk = $3n$\n• Banyak titik sudut = $2n$\n\nPada prisma segitiga siku-siku dengan alas segitiga $a = 6\\text{ cm}$, tinggi segitiga $t_{\\triangle} = 8\\text{ cm}$, dan tinggi prisma $t_p = 10\\text{ cm}$:\n$$V = L_{\\text{alas}} \\times t_p = \\left(\\frac{1}{2} \\times 6 \\times 8\\right) \\times 10 = 240\\text{ cm}^3$$',
          formulas: [
            '$$L_{\\text{permukaan}} = (2 \\times L_{\\text{alas}}) + (K_{\\text{alas}} \\times t_{\\text{prisma}})$$',
            '$$V = L_{\\text{alas}} \\times t_{\\text{prisma}}$$',
          ],
          images: [],
        },
        {
          id: 'mat-limas',
          title: 'Limas',
          subtitle: '1 Sisi Alas · Sisi Tegak Segitiga Bertemu di Puncak',
          shape: 'limas',
          content:
            'Limas adalah bangun ruang sisi datar yang alasnya berbentuk segi-$n$ dan sisi-sisi tegaknya berbentuk segitiga yang berpotongan pada satu titik puncak.\n\nUntuk limas segi-$n$:\n• Banyak sisi = $n + 1$\n• Banyak rusuk = $2n$\n• Banyak titik sudut = $n + 1$\n\nContoh: Limas segiempat beraturan memiliki luas alas $100\\text{ cm}^2$ dan tinggi $t = 9\\text{ cm}$. Volumenya adalah:\n$$V = \\frac{1}{3} \\times L_{\\text{alas}} \\times t = \\frac{1}{3} \\times 100 \\times 9 = 300\\text{ cm}^3$$',
          formulas: [
            '$$L_{\\text{permukaan}} = L_{\\text{alas}} + \\sum L_{\\text{sisi tegak}}$$',
            '$$V = \\frac{1}{3} \\times L_{\\text{alas}} \\times t$$',
          ],
          images: [],
        },
      ],
    },
  },
  materials: [],
  spinList: ['Kelompok Merah', 'Kelompok Biru', 'Kelompok Hijau', 'Kelompok Kuning'],
  historyList: [],
  teacherPassword: DEFAULT_TEACHER_PASSWORD,
};

const STORAGE_KEY = 'MathEdu_Final';
const LEGACY_STORAGE_KEYS = ['LudoEdu_Final', 'LudoEdu_V31'];

export const DEFAULT_MATERIAL_FOLDER_NAME = 'Bangun Ruang Sisi Datar';

export function cleanMaterialItems(raw: unknown): AppData['materials'] {
  if (!Array.isArray(raw)) return [];
  return (raw as AppData['materials']).map((m) => {
    if (!m || typeof m !== 'object' || typeof m.content !== 'string') {
      return m;
    }
    if (m.id === 'mat-kubus') {
      return {
        ...m,
        content: m.content.replace(
          '\n• Diagonal bidang: $d_b = s\\sqrt{2}$ dan diagonal ruang: $d_r = s\\sqrt{3}$.',
          ''
        ),
      };
    }
    if (m.id === 'mat-balok') {
      return {
        ...m,
        content: m.content.replace(
          ' dan $4$ diagonal ruang dengan panjang $\\sqrt{p^2 + l^2 + t^2}$',
          ''
        ),
      };
    }
    return m;
  });
}

export function normalizeMaterialFolders(
  rawFolders: unknown,
  rawLegacyMaterials: unknown,
  fallbackToSample = true
): AppData['materialFolders'] {
  const out: AppData['materialFolders'] = {};
  if (rawFolders && typeof rawFolders === 'object') {
    for (const [key, val] of Object.entries(rawFolders as Record<string, any>)) {
      if (val && typeof val === 'object') {
        out[key] = {
          items: cleanMaterialItems(Array.isArray(val.items) ? val.items : val.materials),
        };
      }
    }
  }
  if (Object.keys(out).length === 0) {
    if (Array.isArray(rawLegacyMaterials) && rawLegacyMaterials.length > 0) {
      out[DEFAULT_MATERIAL_FOLDER_NAME] = {
        items: cleanMaterialItems(rawLegacyMaterials),
      };
    } else if (fallbackToSample) {
      return SAMPLE_APP_DATA.materialFolders;
    }
  }
  return out;
}

export function normalizeAppData(rawParsed: unknown): AppData {
  if (!rawParsed || typeof rawParsed !== 'object') {
    return SAMPLE_APP_DATA;
  }
  const parsed = rawParsed as Record<string, unknown>;

  const normalizeRecord = <T extends Record<string, any>>(
    rec: unknown,
    fallback: Record<string, T>
  ): Record<string, T> => {
    if (!rec || typeof rec !== 'object') return fallback;
    const out: Record<string, T> = {};
    for (const [key, val] of Object.entries(rec as Record<string, T>)) {
      if (val && typeof val === 'object') {
        const rest = { ...val };
        delete (rest as { published?: unknown }).published;
        out[key] = rest;
      }
    }
    return out;
  };

  const materialFolders = normalizeMaterialFolders(
    parsed.materialFolders,
    parsed.materials,
    true
  );
  const firstFolderKey = Object.keys(materialFolders)[0];

  return {
    folders: normalizeRecord(parsed.folders, {}),
    treasureFolders: normalizeRecord(parsed.treasureFolders, {}),
    adventureFolders: normalizeRecord(
      parsed.adventureFolders,
      SAMPLE_APP_DATA.adventureFolders
    ),
    materialFolders,
    materials: firstFolderKey ? materialFolders[firstFolderKey].items : [],
    spinList: Array.isArray(parsed.spinList) ? (parsed.spinList as string[]) : [],
    historyList: Array.isArray(parsed.historyList) ? (parsed.historyList as string[]) : [],
    teacherPassword:
      typeof parsed.teacherPassword === 'string' && parsed.teacherPassword.trim() !== ''
        ? parsed.teacherPassword
        : DEFAULT_TEACHER_PASSWORD,
  };
}

function readRawLegacyLocalStorage(): string | null {
  try {
    return (
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem(LEGACY_STORAGE_KEYS[0]) ||
      localStorage.getItem(LEGACY_STORAGE_KEYS[1])
    );
  } catch {
    return null;
  }
}

export function loadAppData(): AppData {
  try {
    const raw = readRawLegacyLocalStorage();
    if (!raw) {
      return SAMPLE_APP_DATA;
    }
    return normalizeAppData(JSON.parse(raw));
  } catch {
    return SAMPLE_APP_DATA;
  }
}

const EASY_SEED_FLAG = 'MathEdu_EasySeed_v3';

function isLegacyCobaAdventureName(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  return (
    normalized === 'ekspedisi pulau geometri' ||
    /^(folder\s+|peta\s+|uji\s+)?coba(\s*\d*)?$/.test(normalized)
  );
}

function applyEasyStarterSeedOnce(data: AppData): { data: AppData; changed: boolean } {
  try {
    if (localStorage.getItem(EASY_SEED_FLAG) === '1') {
      return { data, changed: false };
    }
  } catch {
    return { data, changed: false };
  }

  let changed = false;
  const nextFolders = { ...data.folders };
  const nextTreasure = { ...data.treasureFolders };
  const nextAdventure = { ...data.adventureFolders };

  // Hapus folder soal lama bawaan
  if ('Bangun Ruang Sisi Datar' in nextFolders) {
    delete nextFolders['Bangun Ruang Sisi Datar'];
    changed = true;
  }
  if ('Misi Geometri' in nextTreasure) {
    delete nextTreasure['Misi Geometri'];
    changed = true;
  }
  for (const key of Object.keys(nextAdventure)) {
    if (isLegacyCobaAdventureName(key)) {
      delete nextAdventure[key];
      changed = true;
    }
  }

  // Pastikan 3 folder soal mudah selalu tersedia saat migrasi
  if (!nextFolders['Bangun Ruang Mudah']) {
    nextFolders['Bangun Ruang Mudah'] = SAMPLE_APP_DATA.folders['Bangun Ruang Mudah'];
    changed = true;
  }
  if (!nextTreasure['Kotak Harta Mudah: Bangun Ruang']) {
    nextTreasure['Kotak Harta Mudah: Bangun Ruang'] =
      SAMPLE_APP_DATA.treasureFolders['Kotak Harta Mudah: Bangun Ruang'];
    changed = true;
  }
  if (!nextAdventure['Peta Mudah: Bangun Ruang']) {
    nextAdventure['Peta Mudah: Bangun Ruang'] =
      SAMPLE_APP_DATA.adventureFolders['Peta Mudah: Bangun Ruang'];
    changed = true;
  }

  try {
    localStorage.setItem(EASY_SEED_FLAG, '1');
  } catch {
    // Ignore storage quota / private mode errors
  }

  return {
    data: changed
      ? {
          ...data,
          folders: nextFolders,
          treasureFolders: nextTreasure,
          adventureFolders: nextAdventure,
        }
      : data,
    changed,
  };
}

/**
 * Loads app data preferring IndexedDB (large offline capacity).
 * If IndexedDB is empty and legacy localStorage data exists, migrates it automatically.
 */
export async function loadAppDataAsync(): Promise<{
  data: AppData;
  engine: 'indexeddb' | 'localstorage' | 'default';
}> {
  const idbRaw = await readAppDataFromIndexedDB();
  if (idbRaw && typeof idbRaw === 'object') {
    const normalized = normalizeAppData(idbRaw);
    const seeded = applyEasyStarterSeedOnce(normalized);
    if (seeded.changed) {
      await writeAppDataToIndexedDB(seeded.data);
    }
    return {
      data: seeded.data,
      engine: 'indexeddb',
    };
  }

  const legacyRaw = readRawLegacyLocalStorage();
  if (legacyRaw) {
    try {
      const migrated = normalizeAppData(JSON.parse(legacyRaw));
      const seeded = applyEasyStarterSeedOnce(migrated);
      const migrationRes = await writeAppDataToIndexedDB(seeded.data);
      return {
        data: seeded.data,
        engine: migrationRes.ok ? 'indexeddb' : 'localstorage',
      };
    } catch {
      // Fall through to default sample data if legacy JSON is corrupt
    }
  }

  try {
    localStorage.setItem(EASY_SEED_FLAG, '1');
  } catch {
    // Ignore
  }

  return {
    data: SAMPLE_APP_DATA,
    engine: 'default',
  };
}

export async function saveAppData(data: AppData): Promise<SaveStorageResult> {
  const idbRes = await writeAppDataToIndexedDB(data);
  if (idbRes.ok) {
    return idbRes;
  }

  // If IndexedDB is unavailable (not just full), try legacy localStorage as fallback
  if (!idbRes.isQuotaExceeded) {
    const fallbackRes = writeAppDataToLocalStorageFallback(STORAGE_KEY, data);
    if (fallbackRes.ok) {
      return fallbackRes;
    }
    return fallbackRes;
  }

  return idbRes;
}
