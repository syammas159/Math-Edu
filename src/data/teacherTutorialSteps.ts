import {
  TutorialBulletItem,
  TutorialFeatureOverviewItem,
} from '../components/TeacherTutorialOverlay';
import { SystemMode } from '../types/ludoEdu';

export type FeatureTourKey =
  | 'materials'
  | 'quiz'
  | 'adventure'
  | 'treasure'
  | 'spin'
  | '3d';

export const FEATURE_TOUR_ORDER: FeatureTourKey[] = [
  'materials',
  'quiz',
  'adventure',
  'treasure',
  'spin',
  '3d',
];

export type TutorialStepId =
  | 'role-student'
  | 'role-teacher'
  | 'role-choose'
  | 'home-feature'
  | 'feature-btn-prompt'
  | 'fb-create'
  | 'fb-create-modal'
  | 'fb-more-btn'
  | 'fb-more-menu'
  | 'fb-open-folder'
  | 'student-fb-empty'
  | 'inside-1'
  | 'inside-2'
  | 'inside-3'
  | 'inside-4'
  | 'inside-5'
  | 'inside-6-features'
  | 'tour-celebrate';

export interface TeacherTutorialStepDef {
  id: TutorialStepId;
  viewScope:
    | 'role-select'
    | 'home'
    | 'feature-prompt'
    | 'folder-browser'
    | 'inside-folder'
    | 'spin'
    | '3d'
    | 'celebrate';
  fbStage?:
    | 'fb-create'
    | 'fb-create-modal'
    | 'fb-more-btn'
    | 'fb-more-menu'
    | 'fb-open-folder';
  adventureTab?: 'settings' | 'tiles' | 'questions';
  targetId: string | null;
  allowSpotlightInteraction?: boolean;
  allowModalPassthrough?: boolean;
  celebrationBanner?: boolean;
  kicker: string;
  title: string;
  description: string;
  bullets?: TutorialBulletItem[];
  featureOverview?: TutorialFeatureOverviewItem[];
  nextLabel?: string;
}

export const SIX_MAIN_FEATURES_OVERVIEW: TutorialFeatureOverviewItem[] = [
  {
    key: 'materials',
    name: '1. Materi Bangun Ruang',
    roleDesc: 'Menyajikan ringkasan materi, gambar, unsur, dan rumus matematika lengkap.',
  },
  {
    key: 'quiz',
    name: '2. Kuis Interaktif',
    roleDesc: 'Soal pilihan ganda berumus LaTeX dengan timer, skor, dan mode Duel 2 pemain.',
  },
  {
    key: 'adventure',
    name: '3. Peta Petualangan',
    roleDesc: 'Permainan papan dadu individu atau kelompok melewati pos soal dan jalan pintas.',
  },
  {
    key: 'treasure',
    name: '4. Harta Karun',
    roleDesc: 'Tebak jawaban singkat untuk membuka peti harta karun secara bergantian atau serentak.',
  },
  {
    key: 'spin',
    name: '5. Spin Game',
    roleDesc: 'Roda undian acak untuk memilih siswa, kelompok, atau giliran tampil di kelas.',
  },
  {
    key: '3d',
    name: '6. Geometri 3D',
    roleDesc: 'Model 3D Kubus, Balok, Prisma & Limas yang bisa diputar dan dibuka jaring-jaringnya.',
  },
];

export function getFeatureTourDisplayName(key: FeatureTourKey): string {
  switch (key) {
    case 'materials':
      return 'Materi Bangun Ruang';
    case 'quiz':
      return 'Kuis Interaktif';
    case 'adventure':
      return 'Peta Petualangan';
    case 'treasure':
      return 'Harta Karun';
    case 'spin':
      return 'Spin Game';
    case '3d':
      return 'Geometri 3D';
  }
}

export function getSystemDisplayName(system: SystemMode): string {
  return getFeatureTourDisplayName(system);
}

/** Phase 1: Tampilan Awal (Pemilihan Mode Siswa / Guru) */
export function buildRoleSelectTutorialSteps(): TeacherTutorialStepDef[] {
  return [
    {
      id: 'role-student',
      viewScope: 'role-select',
      targetId: 'tutorial-role-student',
      kicker: 'Panduan Awal · Peran Pengguna',
      title: '1. Mengenal Mode Siswa',
      description:
        'Kartu sebelah kiri ini adalah Mode Siswa. Siswa bisa langsung masuk tanpa sandi untuk membaca materi bangun ruang, mengerjakan kuis, bermain peta petualangan, membuka peti harta karun, memutar spin game, dan mengeksplorasi bangun 3D.',
      nextLabel: 'Lanjutkan',
    },
    {
      id: 'role-teacher',
      viewScope: 'role-select',
      targetId: 'tutorial-role-teacher',
      kicker: 'Panduan Awal · Peran Pengguna',
      title: '2. Mengenal Mode Guru',
      description:
        'Kartu sebelah kanan adalah Mode Guru (dilindungi Sandi Guru). Di mode ini guru dapat membuat folder baru, mengisi materi dan gambar, menyusun soal berumus matematika, mengatur permainan, serta melakukan uji coba kelas.',
      nextLabel: 'Lanjutkan',
    },
    {
      id: 'role-choose',
      viewScope: 'role-select',
      targetId: 'tutorial-role-grid',
      allowSpotlightInteraction: true,
      kicker: 'Pilih Mode Tur Panduan',
      title: 'Mau Mencoba Tutorial Mode Mana?',
      description:
        'Silakan pilih mode yang ingin Anda pelajari! Anda dapat langsung mengetuk kartu Saya Siswa atau Saya Guru yang menyala di layar, atau pilih tombol di bawah ini.',
      nextLabel: 'Pilih Mode',
    },
  ];
}

/** Phase 2: Tampilan 6 Fitur di Beranda (Guru / Siswa) -> mengarahkan ke fitur ke-N secara berurutan */
export function buildHomeFeatureSelectStep(
  tourRole: 'teacher' | 'student',
  featureKey: FeatureTourKey,
  indexZeroBased: number
): TeacherTutorialStepDef {
  const num = indexZeroBased + 1;
  const total = FEATURE_TOUR_ORDER.length;
  const featureName = getFeatureTourDisplayName(featureKey);
  const isTeacher = tourRole === 'teacher';

  const actionHintMap: Record<FeatureTourKey, string> = isTeacher
    ? {
        materials: 'Ketuk tombol "Edit Materi" yang menyala (atau tekan Lanjutkan) untuk masuk ke folder Materi.',
        quiz: 'Ketuk tombol "Atur" pada kartu Kuis Interaktif yang menyala (atau tekan Lanjutkan).',
        adventure: 'Ketuk tombol "Atur" pada kartu Peta Petualangan yang menyala (atau tekan Lanjutkan).',
        treasure: 'Ketuk tombol "Atur" pada kartu Harta Karun yang menyala (atau tekan Lanjutkan).',
        spin: 'Ketuk kartu "Spin Game" yang menyala (atau tekan Lanjutkan) untuk mengenal roda undian.',
        '3d': 'Ketuk kartu "Geometri 3D" yang menyala (atau tekan Lanjutkan) untuk melihat simulasi bangun 3D.',
      }
    : {
        materials: 'Ketuk kartu "Materi Bangun Ruang" yang menyala (atau tekan Lanjutkan) untuk memulai dari fitur pertama!',
        quiz: 'Sekarang giliran fitur kedua! Ketuk kartu "Kuis Interaktif" yang menyala (atau tekan Lanjutkan).',
        adventure: 'Lanjut ke fitur ketiga! Ketuk kartu "Peta Petualangan" yang menyala (atau tekan Lanjutkan).',
        treasure: 'Berikutnya fitur keempat! Ketuk kartu "Harta Karun" yang menyala (atau tekan Lanjutkan).',
        spin: 'Fitur kelima! Ketuk kartu "Spin Game" yang menyala (atau tekan Lanjutkan).',
        '3d': 'Fitur terakhir! Ketuk kartu "Geometri 3D" yang menyala (atau tekan Lanjutkan).',
      };

  return {
    id: 'home-feature',
    viewScope: 'home',
    targetId: `tutorial-home-feat-${featureKey}`,
    allowSpotlightInteraction: true,
    kicker: `Tur ${isTeacher ? 'Mode Guru' : 'Mode Siswa'} · Fitur ${num} dari ${total}`,
    title: `${num}. Masuk ke Fitur ${featureName}`,
    description: actionHintMap[featureKey],
    nextLabel: 'Lanjutkan',
  };
}

/** Phase 3: Di dalam fitur -> menunjuk ke tombol Tutorial fitur tersebut */
export function buildFeatureButtonPromptStep(
  tourRole: 'teacher' | 'student',
  featureKey: FeatureTourKey,
  indexZeroBased: number
): TeacherTutorialStepDef {
  const num = indexZeroBased + 1;
  const featureName = getFeatureTourDisplayName(featureKey);
  const roleLabel = tourRole === 'teacher' ? 'Mode Guru' : 'Mode Siswa';

  return {
    id: 'feature-btn-prompt',
    viewScope: 'feature-prompt',
    targetId: 'tutorial-feature-btn',
    allowSpotlightInteraction: true,
    kicker: `Tombol Tutorial · ${featureName} (${num}/6)`,
    title: `Kenali Tombol Tutorial ${featureName}`,
    description: `Di halaman ${featureName} (${roleLabel}) ini tersedia tombol "Tutorial" tersendiri. Jadi lain kali jika Anda lupa cara pakainya, cukup tekan tombol ini langsung tanpa perlu mengulang dari tampilan awal! Sekarang ketuk tombol yang menyala (atau tekan Lanjutkan).`,
    nextLabel: 'Lanjutkan',
  };
}

/** Tutorial Mode Guru untuk 4 fitur berbasis folder (Materi, Kuis, Petualangan, Harta Karun) */
export function buildTeacherTutorialSteps(
  system: SystemMode,
  targetFolderName: string,
  includeCreateModal: boolean,
  hasAnyFolder: boolean,
  options?: {
    isGuidedTour?: boolean;
    isLastTourFeature?: boolean;
  }
): TeacherTutorialStepDef[] {
  const systemLabel = getSystemDisplayName(system);
  const safeFolder = targetFolderName || 'Contoh Paket Belajar';
  const isGuidedTour = Boolean(options?.isGuidedTour);
  const isLastTourFeature = Boolean(options?.isLastTourFeature);

  const moreBullets: TutorialBulletItem[] = [
    {
      label: 'Ganti Nama Folder',
      detail: 'Mengubah judul folder agar mudah dikenali sesuai bab atau kelas.',
    },
    {
      label: 'Duplikasi Folder',
      detail: 'Membuat salinan cepat beserta seluruh soal/materi di dalamnya.',
    },
  ];

  if (system === 'quiz') {
    moreBullets.push({
      label: 'Pengaturan Kuis',
      detail:
        'Mengatur mode 1 layar atau Duel 2 pemain, timer pengerjaan, mode skor (pukul rata/bobot per soal), acak urutan soal, info benar/salah, dan musik latar.',
    });
  } else if (system === 'treasure') {
    moreBullets.push({
      label: 'Pengaturan Harta Karun',
      detail:
        'Memilih Mode 1 (Pop-up Tengah gantian) atau Mode 2 (Kotak Langsung bersamaan) serta mengatur musik latar peti.',
    });
  } else if (system === 'adventure') {
    moreBullets.push({
      label: 'Pengaturan Peta Petualangan',
      detail:
        'Mengatur mode Individu/Kelompok, jumlah peserta, tema peta, panjang perjalanan (6–60 petak), cara melangkah (dadu/maju +1), dan batas waktu soal.',
    });
  } else {
    moreBullets.push({
      label: 'Catatan Pengaturan',
      detail:
        'Folder Materi tidak memakai timer atau skor karena fokus untuk membaca materi & membuka 3D.',
    });
  }

  moreBullets.push({
    label: 'Hapus Folder',
    detail: 'Menghapus folder beserta seluruh isinya secara permanen.',
  });

  const folderBrowserSteps: TeacherTutorialStepDef[] = [
    {
      id: 'fb-create',
      viewScope: 'folder-browser',
      fbStage: 'fb-create',
      targetId: 'tutorial-add-btn',
      allowSpotlightInteraction: true,
      kicker: `Tutorial Guru · ${systemLabel}`,
      title: '1. Tambah Folder Contoh',
      description: hasAnyFolder
        ? `Ketuk tombol Tambah Folder yang menyala untuk mencoba membuat folder contoh baru, atau tekan Lanjutkan untuk memakai folder yang sudah ada.`
        : `Ketuk tombol Tambah Folder yang menyala untuk membuat folder contoh pertama Anda, atau tekan "Buat Contoh & Lanjut" agar langsung dibuatkan otomatis.`,
      nextLabel: hasAnyFolder ? 'Lanjutkan' : 'Buat Contoh & Lanjut',
    },
  ];

  if (includeCreateModal) {
    folderBrowserSteps.push({
      id: 'fb-create-modal',
      viewScope: 'folder-browser',
      fbStage: 'fb-create-modal',
      targetId: 'tutorial-create-modal',
      allowSpotlightInteraction: true,
      allowModalPassthrough: true,
      kicker: `Tutorial Guru · ${systemLabel}`,
      title: 'Isi Nama Folder Contoh',
      description:
        'Ketik nama folder bebas (atau ketuk "Isi Nama Contoh Otomatis"), lalu tekan Simpan untuk melanjutkan ke tahap berikutnya.',
      nextLabel: 'Lanjutkan',
    });
  }

  folderBrowserSteps.push(
    {
      id: 'fb-more-btn',
      viewScope: 'folder-browser',
      fbStage: 'fb-more-btn',
      targetId: 'tutorial-target-more',
      allowSpotlightInteraction: true,
      kicker: `Tutorial Guru · ${systemLabel}`,
      title: '2. Kenali Tombol Titik Tiga (⋮)',
      description: `Di pojok kanan bawah kartu "${safeFolder}" terdapat tombol Titik Tiga (⋮). Ketuk tombol tersebut (atau tekan Lanjutkan) untuk membuka menu opsi dan pengaturannya.`,
      nextLabel: 'Lanjutkan',
    },
    {
      id: 'fb-more-menu',
      viewScope: 'folder-browser',
      fbStage: 'fb-more-menu',
      targetId: 'tutorial-more-menu',
      allowSpotlightInteraction: true,
      allowModalPassthrough: true,
      kicker: `Isi Menu Titik Tiga · ${systemLabel}`,
      title: 'Penjelasan Menu Opsi & Pengaturan',
      description:
        system === 'materials'
          ? 'Berikut fungsi setiap tombol di dalam menu Titik Tiga untuk folder Materi:'
          : `Berikut fungsi setiap tombol di dalam menu Titik Tiga, termasuk isi Pengaturan ${systemLabel}:`,
      bullets: moreBullets,
      nextLabel: 'Lanjutkan',
    },
    {
      id: 'fb-open-folder',
      viewScope: 'folder-browser',
      fbStage: 'fb-open-folder',
      targetId: 'tutorial-target-card',
      allowSpotlightInteraction: true,
      kicker: `Tutorial Guru · ${systemLabel}`,
      title: '3. Masuk ke Pengelolaan Folder',
      description: `Sekarang ketuk kartu folder "${safeFolder}" (atau tekan Lanjutkan) untuk melihat pengenalan fitur-fitur di dalamnya secara sederhana tanpa perlu menyunting isi sekarang.`,
      nextLabel: 'Lanjutkan',
    }
  );

  let insideSteps: TeacherTutorialStepDef[] = [];

  if (system === 'materials') {
    insideSteps = [
      {
        id: 'inside-1',
        viewScope: 'inside-folder',
        targetId: 'tutorial-mat-sidebar',
        kicker: 'Dalam Folder · Materi Bangun Ruang',
        title: 'Daftar Topik & Tombol Tambah (+)',
        description:
          'Panel ini menampilkan daftar topik bangun ruang (Kubus, Balok, Prisma, Limas). Tombol (+) di atasnya dipakai untuk menambah topik materi baru.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-2',
        viewScope: 'inside-folder',
        targetId: 'tutorial-mat-mode-switch',
        kicker: 'Dalam Folder · Materi Bangun Ruang',
        title: 'Pindah Mode Baca & Mode Edit',
        description:
          'Gunakan tombol ini untuk berpindah antara "Tampilan Baca" (saat mengajar di kelas) dan "Edit Materi & Gambar" (saat mengubah teks, gambar, atau rumus).',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-3',
        viewScope: 'inside-folder',
        targetId: 'tutorial-mat-content',
        kicker: 'Dalam Folder · Materi Bangun Ruang',
        title: 'Wadah Gambar, Rumus & Penjelasan',
        description:
          'Bagian utama ini memadukan ilustrasi bangun ruang, daftar rumus penting di kiri, serta penjelasan dan contoh soal di sebelah kanan.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-4',
        viewScope: 'inside-folder',
        targetId: 'tutorial-mat-open-3d',
        kicker: 'Terhubung ke Fitur Geometri 3D',
        title: 'Tombol Buka Bangun 3D Langsung',
        description:
          'Saat menjelaskan bangun ruang, guru bisa langsung melompat ke simulasi Geometri 3D untuk memutar bangun dan membentangkan jaring-jaringnya.',
        nextLabel: 'Lanjutkan',
      },
    ];
  } else if (system === 'quiz') {
    insideSteps = [
      {
        id: 'inside-1',
        viewScope: 'inside-folder',
        targetId: 'tutorial-quiz-nav',
        kicker: 'Dalam Folder · Kuis Interaktif',
        title: 'Navigasi Nomor & Tambah Soal',
        description:
          'Deretan angka digunakan untuk berpindah antar nomor soal, sedangkan tombol "Tambah Soal" menambah butir pertanyaan baru.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-2',
        viewScope: 'inside-folder',
        targetId: 'tutorial-quiz-tools',
        kicker: 'Dalam Folder · Kuis Interaktif',
        title: 'Unggah Gambar & Simbol Matematika',
        description:
          'Guru dapat melampirkan gambar ilustrasi soal serta menyisipkan pecahan, pangkat, akar, atau simbol matematika otomatis lewat toolbar rumus.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-3',
        viewScope: 'inside-folder',
        targetId: 'tutorial-quiz-editor',
        kicker: 'Dalam Folder · Kuis Interaktif',
        title: 'Ketik Soal & Pratinjau Rumus Live',
        description:
          'Tulis teks pertanyaan di kotak kiri; hasil tampilan rumus matematika (LaTeX) akan langsung terlihat rapi di kotak kanan.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-4',
        viewScope: 'inside-folder',
        targetId: 'tutorial-quiz-options',
        kicker: 'Dalam Folder · Kuis Interaktif',
        title: 'Pilihan Jawaban A–E & Kunci Jawaban',
        description:
          'Isi pilihan jawaban (mendukung rumus matematika) lalu klik lingkaran di kiri opsi untuk menandai kunci jawaban yang benar.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-5',
        viewScope: 'inside-folder',
        targetId: 'tutorial-quiz-save',
        kicker: 'Dalam Folder · Kuis Interaktif',
        title: 'Simpan Soal & Uji Coba',
        description:
          'Tekan "Simpan Soal" setelah selesai. Untuk mencobanya, buka tombol "Uji" di Menu Guru atau masuk ke "Tampilan Siswa".',
        nextLabel: 'Lanjutkan',
      },
    ];
  } else if (system === 'adventure') {
    insideSteps = [
      {
        id: 'inside-1',
        viewScope: 'inside-folder',
        adventureTab: 'settings',
        targetId: 'tutorial-adv-tabs',
        kicker: 'Dalam Folder · Peta Petualangan',
        title: '3 Tab Pengelolaan Studio Peta',
        description:
          'Studio Peta Petualangan terbagi menjadi 3 tab: "Aturan & Pemain", "Jalan Pintas & Petak", serta "Bank Soal".',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-2',
        viewScope: 'inside-folder',
        adventureTab: 'settings',
        targetId: 'tutorial-adv-settings',
        kicker: 'Tab 1 · Aturan & Pemain',
        title: 'Atur Mode Individu/Kelompok & Tema Peta',
        description:
          'Di sini guru menentukan bermain individu atau berkelompok (bisa mengimpor daftar nama dari Spin Game), tema papan, jumlah petak (6–60), dan timer.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-3',
        viewScope: 'inside-folder',
        adventureTab: 'tiles',
        targetId: 'tutorial-adv-tiles',
        kicker: 'Tab 2 · Jalan Pintas & Petak',
        title: 'Pasang Petak Spesial di Papan',
        description:
          'Guru dapat menentukan petak mana yang menjadi Jalan Pintas (maju cepat), Bintang Bonus poin, atau Rintangan (mundur) secara manual maupun acak.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-4',
        viewScope: 'inside-folder',
        adventureTab: 'questions',
        targetId: 'tutorial-adv-questions',
        kicker: 'Tab 3 · Bank Soal',
        title: 'Susun Bank Soal Petualangan',
        description:
          'Berisi soal pilihan ganda (dengan gambar & rumus matematika) yang akan muncul saat siswa menjawab tantangan untuk melangkah di peta.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-5',
        viewScope: 'inside-folder',
        targetId: 'tutorial-adv-actions',
        kicker: 'Dalam Folder · Peta Petualangan',
        title: 'Uji Coba Peta & Simpan',
        description:
          'Gunakan "Uji Coba Peta" untuk mencoba papan permainan langsung dari studio, atau tekan "Simpan & Selesai" untuk kembali ke daftar folder.',
        nextLabel: 'Lanjutkan',
      },
    ];
  } else {
    insideSteps = [
      {
        id: 'inside-1',
        viewScope: 'inside-folder',
        targetId: 'tutorial-treasure-nav',
        kicker: 'Dalam Folder · Harta Karun',
        title: 'Daftar Nomor Peti & Tambah Peti',
        description:
          'Setiap nomor mewakili 1 peti harta karun. Ketuk angka untuk berpindah peti atau tekan "Tambah Peti" untuk menambah jumlah peti.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-2',
        viewScope: 'inside-folder',
        targetId: 'tutorial-treasure-tools',
        kicker: 'Dalam Folder · Harta Karun',
        title: 'Toolbar Simbol & Rumus Matematika',
        description:
          'Gunakan tombol "Bungkus ($)" atau "Simbol Matematika" untuk menuliskan pecahan, pangkat, akar, dan notasi bangun ruang dengan rapi.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-3',
        viewScope: 'inside-folder',
        targetId: 'tutorial-treasure-fields',
        kicker: 'Dalam Folder · Harta Karun',
        title: 'Pertanyaan & Kunci Jawaban Singkat',
        description:
          'Isi pertanyaan peti serta kunci jawaban isian singkat yang harus dijawab tepat oleh siswa agar peti terbuka.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-4',
        viewScope: 'inside-folder',
        targetId: 'tutorial-treasure-save',
        kicker: 'Dalam Folder · Harta Karun',
        title: 'Simpan & Uji Papan Peti',
        description:
          'Tekan "Simpan Soal" saat selesai. Guru dapat menguji papan peti lewat tombol "Uji" di Menu Guru atau lewat "Tampilan Siswa".',
        nextLabel: 'Lanjutkan',
      },
    ];
  }

  if (isGuidedTour) {
    const lastIdx = insideSteps.length - 1;
    insideSteps[lastIdx] = {
      ...insideSteps[lastIdx],
      nextLabel: isLastTourFeature
        ? 'Selesai & Kembali ke Awal'
        : 'Kembali ke 6 Fitur',
    };
    return [...folderBrowserSteps, ...insideSteps];
  }

  const closingStep: TeacherTutorialStepDef = {
    id: 'inside-6-features',
    viewScope: 'inside-folder',
    targetId: null,
    kicker: 'Ringkasan Akhir Tutorial',
    title: 'Mengenal 6 Fitur Utama Math Edu',
    description:
      'Semua tahap pengelolaan folder telah selesai dikenalkan! Berikut fungsi ringkas dari keenam fitur utama yang tersedia di Menu Guru dan Siswa:',
    featureOverview: SIX_MAIN_FEATURES_OVERVIEW,
    nextLabel: 'Selesai Tutorial',
  };

  return [...folderBrowserSteps, ...insideSteps, closingStep];
}

/** Tutorial Mode Siswa untuk 4 fitur berbasis folder (Materi, Kuis, Petualangan, Harta Karun) */
export function buildStudentFolderTutorialSteps(
  system: SystemMode,
  targetFolderName: string,
  hasAnyFolder: boolean,
  options?: {
    isGuidedTour?: boolean;
    isLastTourFeature?: boolean;
  }
): TeacherTutorialStepDef[] {
  const systemLabel = getSystemDisplayName(system);
  const safeFolder = targetFolderName || 'Paket Belajar';
  const isGuidedTour = Boolean(options?.isGuidedTour);
  const isLastTourFeature = Boolean(options?.isLastTourFeature);
  const endLabel = isGuidedTour
    ? isLastTourFeature
      ? 'Selesai & Kembali ke Awal'
      : 'Kembali ke 6 Fitur'
    : 'Selesai Tutorial';

  if (!hasAnyFolder) {
    return [
      {
        id: 'student-fb-empty',
        viewScope: 'folder-browser',
        targetId: null,
        kicker: `Tutorial Siswa · ${systemLabel}`,
        title: `Daftar Paket ${systemLabel}`,
        description: `Saat ini belum ada paket ${systemLabel.toLowerCase()} yang ditambahkan guru. Nanti setelah guru menambahkan folder, paket belajar akan tampil di halaman ini untuk langsung kamu pilih.`,
        nextLabel: endLabel,
      },
    ];
  }

  const pickStep: TeacherTutorialStepDef = {
    id: 'fb-open-folder',
    viewScope: 'folder-browser',
    fbStage: 'fb-open-folder',
    targetId: 'tutorial-target-card',
    allowSpotlightInteraction: true,
    kicker: `Tutorial Siswa · ${systemLabel}`,
    title: `1. Pilih Paket "${safeFolder}"`,
    description: `Di halaman ini tampil seluruh paket ${systemLabel.toLowerCase()} dari guru. Ketuk kartu "${safeFolder}" yang menyala (atau tekan Lanjutkan) untuk melihat cara belajar di dalamnya.`,
    nextLabel: 'Lanjutkan',
  };

  let insideSteps: TeacherTutorialStepDef[] = [];

  if (system === 'materials') {
    insideSteps = [
      {
        id: 'inside-1',
        viewScope: 'inside-folder',
        targetId: 'tutorial-mat-sidebar',
        kicker: 'Dalam Materi Siswa',
        title: 'Pilih Topik Bangun Ruang',
        description:
          'Ketuk salah satu topik di daftar ini (Kubus, Balok, Prisma Segitiga, atau Limas Segiempat) untuk membaca pembahasannya.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-2',
        viewScope: 'inside-folder',
        targetId: 'tutorial-mat-content',
        kicker: 'Dalam Materi Siswa',
        title: 'Pelajari Gambar, Rumus & Penjelasan',
        description:
          'Di sebelah kiri terdapat gambar ilustrasi (bisa diperbesar) dan kotak Rumus Utama, sedangkan di sebelah kanan berisi penjelasan serta contoh soalnya.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-3',
        viewScope: 'inside-folder',
        targetId: 'tutorial-mat-open-3d',
        kicker: 'Terhubung ke Geometri 3D',
        title: 'Lihat Bentuk Bangun 3D Langsung',
        description:
          'Ingin melihat bangun ruangnya berputar secara nyata? Tekan tombol "Buka 3D" ini untuk langsung berpindah ke simulasi 3D!',
        nextLabel: endLabel,
      },
    ];
  } else if (system === 'quiz') {
    insideSteps = [
      {
        id: 'inside-1',
        viewScope: 'inside-folder',
        targetId: 'tutorial-quiz-header',
        kicker: 'Dalam Kuis Siswa',
        title: 'Info Paket, Timer & Musik Latar',
        description:
          'Bagian atas menampilkan nama paket, mode pengerjaan (Kuis Mandiri atau Duel 2 Pemain), jumlah soal, serta tombol nyala/matikan musik latar.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-2',
        viewScope: 'inside-folder',
        targetId: 'tutorial-quiz-nav',
        kicker: 'Dalam Kuis Siswa',
        title: 'Nomor Soal & Penanda Progres',
        description:
          'Garis progres dan tombol nomor memudahkanmu melihat soal mana yang sudah dijawab atau melompat antar nomor soal.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-3',
        viewScope: 'inside-folder',
        targetId: 'tutorial-quiz-stage',
        kicker: 'Dalam Kuis Siswa',
        title: 'Jawab Soal & Mode Fokus Ujian',
        description:
          'Baca pertanyaan lalu pilih jawaban A–E (bisa juga menekan angka 1–5 di keyboard). Saat kuis siswa dimulai secara normal, Mode Fokus Layar Penuh aktif menjaga konsentrasi selama mengerjakan soal!',
        nextLabel: endLabel,
      },
    ];
  } else if (system === 'adventure') {
    insideSteps = [
      {
        id: 'inside-1',
        viewScope: 'inside-folder',
        targetId: 'tutorial-adv-hud',
        kicker: 'Dalam Peta Petualangan',
        title: 'Info Pemain, Tema Peta & Layar Penuh',
        description:
          'Di atas terdapat jumlah petak perjalanan, jumlah soal tersisa, tombol Layar Penuh agar papan makin lega, dan pengatur musik latar.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-2',
        viewScope: 'inside-folder',
        targetId: 'tutorial-adv-board',
        kicker: 'Dalam Peta Petualangan',
        title: 'Papan Rute, Jalan Pintas & Rintangan',
        description:
          'Amati posisi pion kelompok atau individumu di peta! Ada petak Jalan Pintas (+maju cepat), Bintang Bonus (+poin), dan Rintangan (-mundur) menuju garis FINISH.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-3',
        viewScope: 'inside-folder',
        targetId: 'tutorial-adv-controls',
        kicker: 'Dalam Peta Petualangan',
        title: 'Panel Giliran & Lempar Dadu',
        description:
          'Lihat giliran siapa yang aktif, lalu tekan tombol lempar dadu atau melangkah dan jawab soal tantangan dengan tepat untuk memperoleh poin tertinggi!',
        nextLabel: endLabel,
      },
    ];
  } else {
    insideSteps = [
      {
        id: 'inside-1',
        viewScope: 'inside-folder',
        targetId: 'tutorial-treasure-banner',
        kicker: 'Dalam Papan Harta Karun',
        title: 'Pantau Progres Peti Terbuka',
        description:
          'Bagian atas menampilkan jumlah peti yang sudah berhasil dibuka dan bilah progres menuju kemenangan bersama.',
        nextLabel: 'Lanjutkan',
      },
      {
        id: 'inside-2',
        viewScope: 'inside-folder',
        targetId: 'tutorial-treasure-grid',
        kicker: 'Dalam Papan Harta Karun',
        title: 'Ketuk Peti & Jawab Soal Singkat',
        description:
          'Pilih salah satu peti harta karun yang masih terkunci, ketik jawaban singkat yang tepat, lalu buka permata di dalamnya!',
        nextLabel: endLabel,
      },
    ];
  }

  return [pickStep, ...insideSteps];
}

/** Tutorial Fitur 5: Spin Game (untuk Guru maupun Siswa) */
export function buildSpinTutorialSteps(
  canEdit: boolean,
  tourRole: 'teacher' | 'student',
  options?: {
    isGuidedTour?: boolean;
    isLastTourFeature?: boolean;
  }
): TeacherTutorialStepDef[] {
  const isGuidedTour = Boolean(options?.isGuidedTour);
  const isLastTourFeature = Boolean(options?.isLastTourFeature);
  const roleLabel = tourRole === 'teacher' ? 'Guru' : 'Siswa';
  const endLabel = isGuidedTour
    ? isLastTourFeature
      ? 'Selesai & Kembali ke Awal'
      : 'Kembali ke 6 Fitur'
    : 'Selesai Tutorial';

  const steps: TeacherTutorialStepDef[] = [
    {
      id: 'inside-1',
      viewScope: 'spin',
      targetId: 'tutorial-spin-wheel',
      kicker: `Tutorial ${roleLabel} · Spin Game`,
      title: '1. Putar Roda Undian Acak',
      description:
        'Tekan tombol "Putar Roda" untuk mengundi nama siswa, kelompok, atau nomor soal secara adil. Pemenang yang muncul dapat langsung dipindahkan ke riwayat agar tidak terpilih dua kali.',
      nextLabel: 'Lanjutkan',
    },
  ];

  if (canEdit) {
    steps.push({
      id: 'inside-2',
      viewScope: 'spin',
      targetId: 'tutorial-spin-input',
      kicker: `Tutorial ${roleLabel} · Spin Game`,
      title: '2. Isi Daftar Nama atau Angka Cepat',
      description:
        'Tambahkan nama peserta satu per satu, gunakan fitur "Isi angka 1–N" untuk nomor absen otomatis, atau ketik/tempel daftar nama per baris di kotak teks bawah.',
      nextLabel: 'Lanjutkan',
    });
  }

  steps.push({
    id: canEdit ? 'inside-3' : 'inside-2',
    viewScope: 'spin',
    targetId: 'tutorial-spin-history',
    kicker: `Tutorial ${roleLabel} · Spin Game`,
    title: `${canEdit ? '3' : '2'}. Pantau Riwayat Hasil Undian`,
    description:
      'Semua nama atau angka yang sudah terpilih tercatat berurutan di panel Riwayat Hasil ini sehingga jalannya undian kelas tetap tertib dan transparan.',
    nextLabel: endLabel,
  });

  return steps;
}

/** Tutorial Fitur 6: Geometri 3D (untuk Guru maupun Siswa) */
export function build3DTutorialSteps(
  tourRole: 'teacher' | 'student',
  options?: {
    isGuidedTour?: boolean;
  }
): TeacherTutorialStepDef[] {
  const isGuidedTour = Boolean(options?.isGuidedTour);
  const roleLabel = tourRole === 'teacher' ? 'Guru' : 'Siswa';
  const endLabel = isGuidedTour
    ? 'Selesai & Kembali ke Awal'
    : 'Selesai Tutorial';

  return [
    {
      id: 'inside-1',
      viewScope: '3d',
      targetId: 'tutorial-3d-info',
      kicker: `Tutorial ${roleLabel} · Geometri 3D`,
      title: '1. Kartu Unsur & Rumus Bangun Ruang',
      description:
        'Kotak informasi di kiri atas selalu menampilkan jumlah Sisi, Rusuk, Titik Sudut, serta rumus Volume dan Luas Permukaan dari bangun yang sedang aktif.',
      nextLabel: 'Lanjutkan',
    },
    {
      id: 'inside-2',
      viewScope: '3d',
      targetId: 'tutorial-3d-canvas',
      kicker: `Tutorial ${roleLabel} · Geometri 3D`,
      title: '2. Putar, Perbesar & Ketuk Sisi 3D',
      description:
        'Seret layar untuk memutar bangun 360° dari segala sudut dan scroll/cubit untuk memperbesar. Jika mode "Interaksi" aktif, ketuk langsung tiap sisi bangun untuk memisahkan atau melipatnya satu per satu!',
      nextLabel: 'Lanjutkan',
    },
    {
      id: 'inside-3',
      viewScope: '3d',
      targetId: 'tutorial-3d-dock',
      kicker: `Tutorial ${roleLabel} · Geometri 3D`,
      title: '3. Panel Kontrol Bangun & Jaring-Jaring',
      description:
        'Pilih bangun (Kubus, Balok, Prisma Segitiga, Limas Segiempat), ganti tampilan Original atau beragam pola Jaring-Jaring, jalankan animasi buka/tutup otomatis atau geser slider manual, serta atur warna dan transparansi.',
      nextLabel: endLabel,
    },
  ];
}

/** Phase 5: Kembali ke Tampilan Awal + Ucapan Selamat dari Karakter Roblox */
export function buildTourCompleteCelebrationStep(
  completedRole: 'teacher' | 'student'
): TeacherTutorialStepDef {
  const isTeacher = completedRole === 'teacher';
  return {
    id: 'tour-celebrate',
    viewScope: 'celebrate',
    targetId: null,
    celebrationBanner: true,
    kicker: 'Tur Panduan Selesai!',
    title: isTeacher
      ? 'Selamat! Anda Telah Menguasai Semua Fitur Guru Math Edu'
      : 'Selamat! Kamu Hebat Telah Menyelesaikan Semua Tutorial Math Edu',
    description: isTeacher
      ? 'Luar biasa! Anda sudah mengenal alur lengkap mulai dari menyusun Materi, membuat Kuis Interaktif, merancang Peta Petualangan & Harta Karun, mengundi dengan Spin Game, hingga simulasi Geometri 3D. Ingat, setiap fitur juga memiliki tombol Tutorial sendiri agar dapat dibuka kapan saja!'
      : 'Keren sekali! Kamu sudah mengenal semua tempat belajar dan bermain di Math Edu: mulai dari membaca Materi Bangun Ruang, ikut Kuis Interaktif, bertualang di Peta, membuka Harta Karun, memutar Spin Game, hingga melihat model 3D. Jika lupa, tekan saja tombol Tutorial di masing-masing fitur ya!',
    featureOverview: SIX_MAIN_FEATURES_OVERVIEW,
    nextLabel: 'Selesai & Mulai Eksplorasi',
  };
}
