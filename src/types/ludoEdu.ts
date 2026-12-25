export type SystemMode = 'quiz' | 'treasure' | 'adventure' | 'materials';

export type UserRole = 'select' | 'student' | 'teacher';

export type ViewState =
  | 'home'
  | 'list-setup'
  | 'list-play'
  | 'setup-edit-run'
  | 'play-run'
  | 'treasure-edit-run'
  | 'treasure-play-run'
  | 'adventure-edit-run'
  | 'adventure-play-run'
  | 'spin'
  | '3d-viewer'
  | 'materials';

export interface Question {
  soal: string;
  benar: string;
  opsi: string[];
  img: string | null;
  poin: number;
}

export interface QuizConfig {
  displayMode: 'single' | 'split';
  duelType: 'normal' | 'rebutan';
  shuffleMode: 'no' | 'yes';
  timerOn: 'off' | 'on';
  mode: '1' | '2'; // '1' = Ketat (per soal), '2' = Bebas (total waktu)
  duration: number;
  unit: 'detik' | 'menit' | 'jam';
  scoreMode: 'general' | 'specific';
  globalPoin: number;
  navMode: 'manual' | 'auto';
  autoNextTimer: number;
  showFeedback: 'no' | 'yes';
  soundEnabled?: boolean;
}

export interface QuizFolder {
  questions: Question[];
  config: QuizConfig;
}

export interface TreasureBoxItem {
  soal: string;
  jawaban: string;
}

export interface TreasureConfig {
  mode: '1' | '2'; // '1' = Pop-up tengah, '2' = Kotak langsung (inline multi)
  soundEnabled?: boolean;
}

export interface TreasureFolder {
  boxes: TreasureBoxItem[];
  config: TreasureConfig;
}

export type AdventureTheme = 'pulau' | 'hutan' | 'angkasa' | 'kerajaan';

export type AdventurePlayMode = 'individual' | 'team';

export type SpecialTileType = 'boost' | 'bonus' | 'trap';

export interface SpecialTileRule {
  tileIndex: number;
  type: SpecialTileType;
  value: number; // steps forward (boost), bonus points (bonus), steps backward (trap)
}

export interface AdventureQuestion {
  soal: string;
  type: 'choice' | 'short';
  benar: string;
  opsi: string[];
  img: string | null;
  poin: number;
}

export interface AdventureConfig {
  playMode: AdventurePlayMode;
  participantCount: number;
  participantNames: string[];
  theme: AdventureTheme;
  boardSize: number; // 6 - 60 petak (panjang perjalanan dapat diatur bebas)
  moveMethod: 'dice' | 'sequential';
  wrongPenalty: 'stay' | 'back1' | 'minus_points';
  enableSpecialTiles: boolean;
  specialTiles?: SpecialTileRule[];
  timerEnabled: boolean;
  timerSeconds: number;
  pointsPerCorrect: number;
  shuffleQuestions: boolean;
  winCondition: 'first_finish' | 'highest_score';
  soundEnabled: boolean;
}

export interface AdventureFolder {
  questions: AdventureQuestion[];
  config: AdventureConfig;
}

export type ShapeType = 'kubus' | 'balok' | 'prisma' | 'limas';

export interface MaterialImage {
  url: string;
  caption: string;
}

export interface MaterialItem {
  id: string;
  title: string;
  subtitle: string;
  shape: ShapeType | 'lainnya';
  content: string;
  formulas: string[];
  images: MaterialImage[];
}

export interface MaterialFolder {
  items: MaterialItem[];
}

export interface AppData {
  folders: Record<string, QuizFolder>;
  treasureFolders: Record<string, TreasureFolder>;
  adventureFolders: Record<string, AdventureFolder>;
  materialFolders: Record<string, MaterialFolder>;
  materials: MaterialItem[];
  spinList: string[];
  historyList: string[];
  teacherPassword: string;
}

export const DEFAULT_QUIZ_CONFIG: QuizConfig = {
  displayMode: 'single',
  duelType: 'normal',
  shuffleMode: 'no',
  timerOn: 'off',
  mode: '1',
  duration: 60,
  unit: 'detik',
  scoreMode: 'general',
  globalPoin: 10,
  navMode: 'manual',
  autoNextTimer: 3,
  showFeedback: 'yes',
  soundEnabled: true,
};

export const DEFAULT_TREASURE_CONFIG: TreasureConfig = {
  mode: '1',
  soundEnabled: true,
};

export function buildDefaultSpecialTiles(boardSize: number): SpecialTileRule[] {
  const rules: SpecialTileRule[] = [];
  for (let i = 1; i < boardSize; i++) {
    if (i % 6 === 3 && i + 2 < boardSize) {
      rules.push({ tileIndex: i, type: 'boost', value: 2 });
    } else if (i % 5 === 2) {
      rules.push({ tileIndex: i, type: 'bonus', value: 15 });
    } else if (i % 7 === 5 && i > 2) {
      rules.push({ tileIndex: i, type: 'trap', value: 2 });
    }
  }
  return rules;
}

export const DEFAULT_ADVENTURE_CONFIG: AdventureConfig = {
  playMode: 'team',
  participantCount: 4,
  participantNames: [
    'Kelompok Merah',
    'Kelompok Biru',
    'Kelompok Hijau',
    'Kelompok Kuning',
    'Kelompok Ungu',
    'Kelompok Oranye',
  ],
  theme: 'pulau',
  boardSize: 16,
  moveMethod: 'dice',
  wrongPenalty: 'stay',
  enableSpecialTiles: true,
  specialTiles: buildDefaultSpecialTiles(16),
  timerEnabled: false,
  timerSeconds: 30,
  pointsPerCorrect: 10,
  shuffleQuestions: true,
  winCondition: 'first_finish',
  soundEnabled: true,
};

export function createEmptyQuestion(): Question {
  return { soal: '', benar: '', opsi: [], img: null, poin: 10 };
}

export function createEmptyTreasureBoxes(count = 6): TreasureBoxItem[] {
  return Array.from({ length: count }, () => ({ soal: '', jawaban: '' }));
}

export function createEmptyAdventureQuestion(): AdventureQuestion {
  return {
    soal: '',
    type: 'choice',
    benar: '',
    opsi: ['', '', '', ''],
    img: null,
    poin: 10,
  };
}

export function createEmptyMaterial(): MaterialItem {
  return {
    id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Materi Baru',
    subtitle: 'Bangun Ruang Sisi Datar',
    shape: 'kubus',
    content:
      'Tuliskan penjelasan materi di sini. Gunakan $...$ untuk rumus sebaris seperti $V = s^3$ atau $$...$$ untuk rumus di tengah baris.',
    formulas: ['$$V = s^3$$'],
    images: [],
  };
}
