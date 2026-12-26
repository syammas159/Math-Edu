import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  Compass,
  Disc3,
  Gem,
  GraduationCap,
  Home,
  KeyRound,
  LayoutGrid,
  Lock,
  Maximize2,
  Minimize2,
  PackageOpen,
  Play,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import {
  AdventureConfig,
  AdventureFolder,
  AppData,
  createEmptyAdventureQuestion,
  createEmptyMaterial,
  createEmptyQuestion,
  createEmptyTreasureBoxes,
  DEFAULT_ADVENTURE_CONFIG,
  DEFAULT_QUIZ_CONFIG,
  DEFAULT_TREASURE_CONFIG,
  MaterialItem,
  QuizConfig,
  QuizFolder,
  ShapeType,
  SystemMode,
  TreasureConfig,
  TreasureFolder,
  UserRole,
  ViewState,
} from './types/ludoEdu';
import {
  loadAppData,
  loadAppDataAsync,
  SAMPLE_APP_DATA,
  saveAppData,
} from './data/sampleData';
import { FolderBrowser } from './components/FolderBrowser';
import { QuizSetup } from './components/QuizSetup';
import { QuizPlayer } from './components/QuizPlayer';
import { TreasureSetup } from './components/TreasureSetup';
import { TreasurePlayer } from './components/TreasurePlayer';
import { AdventureSetup } from './components/AdventureSetup';
import { AdventurePlayer } from './components/AdventurePlayer';
import { SpinWheelView } from './components/SpinWheelView';
import { Geometry3DView } from './components/Geometry3DView';
import { MaterialsHub } from './components/MaterialsHub';
import { RoleSelectScreen } from './components/RoleSelectScreen';
import { BackupStorageModal } from './components/BackupStorageModal';
import {
  AlertDialog,
  ChangePasswordModal,
  TeacherPasswordModal,
} from './components/AppDialogs';
import {
  downloadStandaloneHtmlApp,
  makeUniqueFolderName,
} from './utils/backupStorage';
import { PWAInstallButton } from './components/PWAInstallButton';
import { FloatingSpinWheel } from './components/FloatingSpinWheel';
import { ExamFocusGuard } from './components/ExamFocusGuard';
import {
  GeometryTransitionOverlay,
  ModeTransitionData,
  TargetRect,
  TransitionAccent,
  TransitionVariant,
} from './components/GeometryTransitionOverlay';
import { initAutoHideScrollbar } from './utils/autoHideScrollbar';
import {
  playButtonClickSound,
  playFeatureGateTransitionSound,
  playPortalTransitionSound,
} from './utils/soundFx';
import { initTouchSlideHighlight } from './utils/touchInteractive';
import {
  TeacherTutorialOverlay,
  TutorialChoiceButton,
} from './components/TeacherTutorialOverlay';
import {
  build3DTutorialSteps,
  buildFeatureButtonPromptStep,
  buildHomeFeatureSelectStep,
  buildRoleSelectTutorialSteps,
  buildSpinTutorialSteps,
  buildStudentFolderTutorialSteps,
  buildTeacherTutorialSteps,
  buildTourCompleteCelebrationStep,
  FEATURE_TOUR_ORDER,
  FeatureTourKey,
  TeacherTutorialStepDef,
} from './data/teacherTutorialSteps';

const NAV_STORAGE_KEY = 'MathEdu_NavState';

const VALID_ROLES: UserRole[] = ['select', 'student', 'teacher'];
const VALID_SYSTEMS: SystemMode[] = ['quiz', 'treasure', 'adventure', 'materials'];
const VALID_SHAPES: ShapeType[] = ['kubus', 'balok', 'prisma', 'limas'];
const VALID_VIEWS: ViewState[] = [
  'home',
  'list-setup',
  'list-play',
  'setup-edit-run',
  'play-run',
  'treasure-edit-run',
  'treasure-play-run',
  'adventure-edit-run',
  'adventure-play-run',
  'spin',
  '3d-viewer',
  'materials',
];
const TEACHER_ONLY_VIEWS: ViewState[] = [
  'list-setup',
  'setup-edit-run',
  'treasure-edit-run',
  'adventure-edit-run',
];

interface SavedNavState {
  role: UserRole;
  teacherUnlocked: boolean;
  view: ViewState;
  activeSystem: SystemMode;
  activeFolder: string;
  adventureTestReturn: boolean;
  material3DReturn: boolean;
  activeMaterialTopicId: string;
  materialEditMode: boolean;
  active3DShape: ShapeType;
}

function cloneAppData(data: AppData): AppData {
  return JSON.parse(JSON.stringify(data)) as AppData;
}

function loadNavState(data: AppData): SavedNavState {
  const defaults: SavedNavState = {
    role: 'select',
    teacherUnlocked: false,
    view: 'home',
    activeSystem: 'quiz',
    activeFolder: '',
    adventureTestReturn: false,
    material3DReturn: false,
    activeMaterialTopicId: '',
    materialEditMode: false,
    active3DShape: 'kubus',
  };

  try {
    // Bersihkan sisa navigasi lama di localStorage agar aplikasi yang baru dibuka selalu mulai dari Dashboard awal
    localStorage.removeItem(NAV_STORAGE_KEY);
    const raw = sessionStorage.getItem(NAV_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedNavState>;
    if (!parsed || typeof parsed !== 'object') return defaults;

    let teacherUnlocked = Boolean(parsed.teacherUnlocked);
    let role: UserRole =
      parsed.role && VALID_ROLES.includes(parsed.role) ? parsed.role : 'select';

    if (role === 'teacher' && !teacherUnlocked) {
      role = 'select';
    }

    let activeSystem: SystemMode =
      parsed.activeSystem && VALID_SYSTEMS.includes(parsed.activeSystem)
        ? parsed.activeSystem
        : 'quiz';

    let view: ViewState =
      parsed.view && VALID_VIEWS.includes(parsed.view) ? parsed.view : 'home';

    let activeFolder =
      typeof parsed.activeFolder === 'string' ? parsed.activeFolder : '';

    let materialEditMode = Boolean(parsed.materialEditMode) && role === 'teacher';
    let adventureTestReturn =
      Boolean(parsed.adventureTestReturn) && role === 'teacher';
    let material3DReturn =
      Boolean(parsed.material3DReturn) &&
      view === '3d-viewer' &&
      Boolean(activeFolder) &&
      Boolean(data.materialFolders[activeFolder]);
    const activeMaterialTopicId =
      typeof parsed.activeMaterialTopicId === 'string'
        ? parsed.activeMaterialTopicId
        : '';

    const active3DShape: ShapeType =
      parsed.active3DShape && VALID_SHAPES.includes(parsed.active3DShape)
        ? parsed.active3DShape
        : 'kubus';

    if (role === 'select') {
      teacherUnlocked = false;
      view = 'home';
      materialEditMode = false;
      adventureTestReturn = false;
      material3DReturn = false;
    } else if (role === 'student' && TEACHER_ONLY_VIEWS.includes(view)) {
      view = 'home';
      materialEditMode = false;
      adventureTestReturn = false;
      material3DReturn = false;
    }

    // Validate folder existence for folder-dependent views
    if (view === 'setup-edit-run' || view === 'play-run') {
      activeSystem = 'quiz';
      const target = activeFolder ? data.folders[activeFolder] : undefined;
      if (!target) {
        activeFolder = '';
        view = view === 'setup-edit-run' ? 'list-setup' : 'list-play';
      }
    } else if (view === 'treasure-edit-run' || view === 'treasure-play-run') {
      activeSystem = 'treasure';
      const target = activeFolder ? data.treasureFolders[activeFolder] : undefined;
      if (!target) {
        activeFolder = '';
        view = view === 'treasure-edit-run' ? 'list-setup' : 'list-play';
      }
    } else if (view === 'adventure-edit-run' || view === 'adventure-play-run') {
      activeSystem = 'adventure';
      const target = activeFolder ? data.adventureFolders[activeFolder] : undefined;
      if (!target) {
        activeFolder = '';
        view = view === 'adventure-edit-run' ? 'list-setup' : 'list-play';
      }
    } else if (view === 'materials') {
      activeSystem = 'materials';
      const target = activeFolder ? data.materialFolders[activeFolder] : undefined;
      if (!target) {
        activeFolder = '';
        view = role === 'teacher' ? 'list-setup' : 'list-play';
      }
    }

    return {
      role,
      teacherUnlocked,
      view,
      activeSystem,
      activeFolder,
      adventureTestReturn,
      material3DReturn,
      activeMaterialTopicId,
      materialEditMode,
      active3DShape,
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const [appData, setAppData] = useState<AppData>(() => loadAppData());
  const [storageReady, setStorageReady] = useState(false);
  const skipNextSaveRef = useRef(true);
  const lastStorageErrRef = useRef('');

  const [initialNav] = useState<SavedNavState>(() => loadNavState(appData));
  const [previewData, setPreviewData] = useState<AppData | null>(() =>
    initialNav.role === 'student' && initialNav.teacherUnlocked
      ? cloneAppData(appData)
      : null
  );

  const [role, setRole] = useState<UserRole>(initialNav.role);
  const [teacherUnlocked, setTeacherUnlocked] = useState(
    initialNav.teacherUnlocked
  );
  const [view, setView] = useState<ViewState>(initialNav.view);
  const [activeSystem, setActiveSystem] = useState<SystemMode>(
    initialNav.activeSystem
  );
  const [activeFolder, setActiveFolder] = useState<string>(
    initialNav.activeFolder
  );
  const [adventureTestReturn, setAdventureTestReturn] = useState(
    initialNav.adventureTestReturn
  );
  const [material3DReturn, setMaterial3DReturn] = useState(
    initialNav.material3DReturn
  );
  const [activeMaterialTopicId, setActiveMaterialTopicId] = useState(
    initialNav.activeMaterialTopicId
  );
  const [materialEditMode, setMaterialEditMode] = useState(
    initialNav.materialEditMode
  );
  const [active3DShape, setActive3DShape] = useState<ShapeType>(
    initialNav.active3DShape
  );

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [isAppFullscreen, setIsAppFullscreen] = useState(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [changePassOpen, setChangePassOpen] = useState(false);
  const [backupModalState, setBackupModalState] = useState<{
    open: boolean;
    initialView: 'backup' | 'restore';
  }>({ open: false, initialView: 'backup' });
  const [alertState, setAlertState] = useState<{
    open: boolean;
    title: string;
    message: string;
  }>({ open: false, title: '', message: '' });

  const [modeTransition, setModeTransition] =
    useState<ModeTransitionData | null>(null);
  const [guidedTour, setGuidedTour] = useState<{
    role: 'teacher' | 'student' | null;
    phase:
      | 'role-select'
      | 'home-select'
      | 'feature-prompt-btn'
      | 'in-feature'
      | 'celebrate';
    featureIndex: number;
    roleStepIndex: number;
  } | null>(null);
  const [pendingGuidedTeacher, setPendingGuidedTeacher] = useState(false);
  const [featureTutorial, setFeatureTutorial] = useState<{
    role: 'teacher' | 'student';
    scope:
      | {
          kind: 'folder';
          system: SystemMode;
          targetFolder: string;
          includeCreateModal: boolean;
        }
      | { kind: 'spin' }
      | { kind: '3d' };
    stepIndex: number;
  } | null>(null);
  const lastPressedRectRef = useRef<{ rect: TargetRect; at: number } | null>(
    null
  );
  const transitionTimerRef = useRef<{
    switchTimer: number | null;
    endTimer: number | null;
    pendingSwitch: (() => void) | null;
    switched: boolean;
  }>({
    switchTimer: null,
    endTimer: null,
    pendingSwitch: null,
    switched: false,
  });

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current.switchTimer !== null) {
        window.clearTimeout(transitionTimerRef.current.switchTimer);
      }
      if (transitionTimerRef.current.endTimer !== null) {
        window.clearTimeout(transitionTimerRef.current.endTimer);
      }
    };
  }, []);

  useEffect(() => {
    return initAutoHideScrollbar();
  }, []);

  useEffect(() => {
    return initTouchSlideHighlight();
  }, []);

  useEffect(() => {
    const onButtonInteract = (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const interactive = target.closest(
        'button, [role="button"], a[href], summary, input[type="button"], input[type="submit"], input[type="reset"], input[type="checkbox"], input[type="radio"], select'
      );
      if (!interactive) return;
      if (
        interactive.hasAttribute('disabled') ||
        interactive.getAttribute('aria-disabled') === 'true' ||
        (interactive as HTMLButtonElement).disabled
      ) {
        return;
      }
      const targetEl = interactive.closest('.feature-pop') ?? interactive;
      const box = targetEl.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) {
        lastPressedRectRef.current = {
          rect: {
            left: box.left,
            top: box.top,
            width: box.width,
            height: box.height,
          },
          at: performance.now(),
        };
      }
      playButtonClickSound();
    };
    document.addEventListener('click', onButtonInteract, true);
    return () => document.removeEventListener('click', onButtonInteract, true);
  }, []);

  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const syncHeaderHeight = () => {
      const el = headerRef.current;
      if (!el) return;
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--app-header-h', `${h}px`);
      }
    };
    syncHeaderHeight();
    const ro =
      typeof ResizeObserver !== 'undefined' && headerRef.current
        ? new ResizeObserver(syncHeaderHeight)
        : null;
    if (ro && headerRef.current) {
      ro.observe(headerRef.current);
    }
    window.addEventListener('resize', syncHeaderHeight);
    window.addEventListener('orientationchange', syncHeaderHeight);
    window.visualViewport?.addEventListener('resize', syncHeaderHeight);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncHeaderHeight);
      window.removeEventListener('orientationchange', syncHeaderHeight);
      window.visualViewport?.removeEventListener('resize', syncHeaderHeight);
    };
  }, [storageReady, role, view]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
    } catch {
      // Ignore browser history restrictions
    }
    window.scrollTo(0, 0);
  }, [storageReady, role, view]);

  useEffect(() => {
    const onFsChange = () => {
      setIsAppFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Hydrate from IndexedDB first (migrates legacy localStorage automatically if present)
  useEffect(() => {
    let cancelled = false;
    void loadAppDataAsync().then(({ data }) => {
      if (cancelled) return;
      const hydratedNav = loadNavState(data);
      skipNextSaveRef.current = true;
      setAppData(data);
      setRole(hydratedNav.role);
      setTeacherUnlocked(hydratedNav.teacherUnlocked);
      setView(hydratedNav.view);
      setActiveSystem(hydratedNav.activeSystem);
      setActiveFolder(hydratedNav.activeFolder);
      setAdventureTestReturn(hydratedNav.adventureTestReturn);
      setMaterial3DReturn(hydratedNav.material3DReturn);
      setActiveMaterialTopicId(hydratedNav.activeMaterialTopicId);
      setMaterialEditMode(hydratedNav.materialEditMode);
      setActive3DShape(hydratedNav.active3DShape);
      setPreviewData(
        hydratedNav.role === 'student' && hydratedNav.teacherUnlocked
          ? cloneAppData(data)
          : null
      );
      setStorageReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    let cancelled = false;
    void saveAppData(appData).then((res) => {
      if (cancelled) return;
      if (res.ok) {
        lastStorageErrRef.current = '';
        return;
      }
      const errMsg =
        res.errorMessage ||
        'Gagal menyimpan perubahan ke penyimpanan perangkat. Coba hapus gambar yang tidak terpakai atau lakukan Pencadangan (.json).';
      if (lastStorageErrRef.current !== errMsg) {
        lastStorageErrRef.current = errMsg;
        setAlertState({
          open: true,
          title: res.isQuotaExceeded
            ? 'Penyimpanan Penuh'
            : 'Penyimpanan Gagal',
          message: errMsg,
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [appData, storageReady]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      const payload: SavedNavState = {
        role,
        teacherUnlocked,
        view,
        activeSystem,
        activeFolder,
        adventureTestReturn,
        material3DReturn,
        activeMaterialTopicId,
        materialEditMode,
        active3DShape,
      };
      sessionStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [
    storageReady,
    role,
    teacherUnlocked,
    view,
    activeSystem,
    activeFolder,
    adventureTestReturn,
    material3DReturn,
    activeMaterialTopicId,
    materialEditMode,
    active3DShape,
  ]);

  const showAlert = (title: string, message: string) => {
    setAlertState({ open: true, title, message });
  };

  const handleBackupNow = () => {
    setBackupModalState({ open: true, initialView: 'backup' });
  };

  const handleOpenRestore = () => {
    setBackupModalState({ open: true, initialView: 'restore' });
  };

  const handleDownloadHtmlApp = async () => {
    const res = await downloadStandaloneHtmlApp();
    showAlert(
      res.type === 'error' ? 'Info File HTML' : 'Aplikasi 1 File HTML',
      res.message
    );
  };

  const goBack = () => {
    if (view === 'adventure-play-run' && role === 'teacher' && adventureTestReturn) {
      setAdventureTestReturn(false);
      setView('adventure-edit-run');
    } else if (
      view === '3d-viewer' &&
      material3DReturn &&
      Boolean(activeViewData.materialFolders[activeFolder])
    ) {
      setMaterial3DReturn(false);
      setActiveSystem('materials');
      setView('materials');
    } else if (
      view === 'setup-edit-run' ||
      view === 'treasure-edit-run' ||
      view === 'adventure-edit-run'
    ) {
      setView('list-setup');
    } else if (
      view === 'play-run' ||
      view === 'treasure-play-run' ||
      view === 'adventure-play-run'
    ) {
      setView('list-play');
    } else if (view === 'materials') {
      setMaterial3DReturn(false);
      setView(role === 'teacher' ? 'list-setup' : 'list-play');
    } else {
      setMaterial3DReturn(false);
      setView('home');
    }
  };

  const runModeTransition = (
    meta: {
      title: string;
      subtitle: string;
      accent: TransitionAccent;
      roleVariant: 'student' | 'teacher';
      durationMs: 2000 | 3000;
      variant: TransitionVariant;
    },
    onSwitch: () => void
  ) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      onSwitch();
      return;
    }

    const state = transitionTimerRef.current;
    if (state.switchTimer !== null) {
      window.clearTimeout(state.switchTimer);
      state.switchTimer = null;
    }
    if (state.endTimer !== null) {
      window.clearTimeout(state.endTimer);
      state.endTimer = null;
    }
    if (state.pendingSwitch && !state.switched) {
      state.switched = true;
      state.pendingSwitch();
    }

    if (meta.variant === 'split-gate') {
      playFeatureGateTransitionSound(meta.durationMs);
    } else {
      playPortalTransitionSound(meta.durationMs);
    }

    const recentPressed =
      meta.variant === 'split-gate' &&
      lastPressedRectRef.current &&
      performance.now() - lastPressedRectRef.current.at < 650
        ? lastPressedRectRef.current.rect
        : null;

    state.pendingSwitch = onSwitch;
    state.switched = false;

    setModeTransition({
      id: Date.now() + Math.floor(Math.random() * 1000),
      ...meta,
      targetRect: recentPressed,
    });

    const switchAtMs =
      meta.variant === 'split-gate'
        ? Math.round(meta.durationMs * 0.5)
        : Math.round(meta.durationMs * 0.56);
    state.switchTimer = window.setTimeout(() => {
      state.switchTimer = null;
      if (!state.switched) {
        state.switched = true;
        onSwitch();
      }
    }, switchAtMs);

    state.endTimer = window.setTimeout(() => {
      state.endTimer = null;
      state.pendingSwitch = null;
      setModeTransition(null);
    }, meta.durationMs);
  };

  const skipModeTransition = () => {
    const state = transitionTimerRef.current;
    if (state.switchTimer !== null) {
      window.clearTimeout(state.switchTimer);
      state.switchTimer = null;
    }
    if (state.endTimer !== null) {
      window.clearTimeout(state.endTimer);
      state.endTimer = null;
    }
    if (state.pendingSwitch && !state.switched) {
      state.switched = true;
      state.pendingSwitch();
    }
    state.pendingSwitch = null;
    setModeTransition(null);
  };

  const openModule = (system: SystemMode, mode: 'setup' | 'play') => {
    if (mode === 'setup' && role !== 'teacher') {
      setPasswordModalOpen(true);
      return;
    }
    const targetView: ViewState = mode === 'setup' ? 'list-setup' : 'list-play';
    if (activeSystem === system && view === targetView) return;

    const isMatchingTourStep = Boolean(
      guidedTour &&
        guidedTour.phase === 'home-select' &&
        FEATURE_TOUR_ORDER[guidedTour.featureIndex] === system &&
        ((guidedTour.role === 'teacher' && mode === 'setup') ||
          (guidedTour.role === 'student' && mode === 'play'))
    );
    if (isMatchingTourStep) {
      setMaterial3DReturn(false);
      setActiveSystem(system);
      setView(targetView);
      setGuidedTour((prev) =>
        prev ? { ...prev, phase: 'feature-prompt-btn' } : null
      );
      return;
    }

    const moduleMeta: Record<
      SystemMode,
      { title: string; setupSub: string; playSub: string; accent: TransitionAccent }
    > = {
      materials: {
        title: 'Materi Bangun Ruang',
        setupSub: 'Studio Materi Guru',
        playSub: 'Kubus · Balok · Prisma · Limas',
        accent: 'materials',
      },
      quiz: {
        title: 'Kuis Interaktif',
        setupSub: 'Pengaturan Bank Soal',
        playSub: 'Arena Kuis Matematika',
        accent: 'quiz',
      },
      adventure: {
        title: 'Peta Petualangan',
        setupSub: 'Studio Peta & Tantangan',
        playSub: 'Papan Petualangan Kelas',
        accent: 'adventure',
      },
      treasure: {
        title: 'Harta Karun',
        setupSub: 'Pengaturan Peti Soal',
        playSub: 'Papan Peti Misterius',
        accent: 'treasure',
      },
    };

    const meta = moduleMeta[system];
    runModeTransition(
      {
        title: meta.title,
        subtitle: mode === 'setup' ? meta.setupSub : meta.playSub,
        accent: meta.accent,
        roleVariant: role === 'teacher' ? 'teacher' : 'student',
        durationMs: 2000,
        variant: 'split-gate',
      },
      () => {
        setMaterial3DReturn(false);
        setActiveSystem(system);
        setView(targetView);
      }
    );
  };

  const openSpinMode = () => {
    if (view === 'spin') return;
    if (
      guidedTour &&
      guidedTour.phase === 'home-select' &&
      FEATURE_TOUR_ORDER[guidedTour.featureIndex] === 'spin'
    ) {
      setMaterial3DReturn(false);
      setView('spin');
      setGuidedTour((prev) =>
        prev ? { ...prev, phase: 'feature-prompt-btn' } : null
      );
      return;
    }
    runModeTransition(
      {
        title: 'Spin Game',
        subtitle: 'Roda Undian Kelas',
        accent: 'spin',
        roleVariant: role === 'teacher' ? 'teacher' : 'student',
        durationMs: 2000,
        variant: 'split-gate',
      },
      () => {
        setMaterial3DReturn(false);
        setView('spin');
      }
    );
  };

  const open3DMode = (shape?: ShapeType, fromMaterialTopicId?: string) => {
    const isFromMaterials = typeof fromMaterialTopicId === 'string';
    if (view === '3d-viewer' && (!shape || shape === active3DShape) && !isFromMaterials) {
      return;
    }
    if (
      guidedTour &&
      guidedTour.phase === 'home-select' &&
      FEATURE_TOUR_ORDER[guidedTour.featureIndex] === '3d'
    ) {
      if (shape) setActive3DShape(shape);
      setMaterial3DReturn(false);
      setView('3d-viewer');
      setGuidedTour((prev) =>
        prev ? { ...prev, phase: 'feature-prompt-btn' } : null
      );
      return;
    }
    runModeTransition(
      {
        title: 'Geometri 3D',
        subtitle: 'Kubus · Balok · Prisma · Limas 3D',
        accent: '3d',
        roleVariant: role === 'teacher' ? 'teacher' : 'student',
        durationMs: 2000,
        variant: 'split-gate',
      },
      () => {
        if (shape) setActive3DShape(shape);
        if (isFromMaterials) {
          setActiveMaterialTopicId(fromMaterialTopicId);
          setMaterial3DReturn(true);
        } else {
          setMaterial3DReturn(false);
        }
        setView('3d-viewer');
      }
    );
  };

  const enterStudentMode = () => {
    if (guidedTour?.phase === 'role-select') {
      setPreviewData(null);
      setTeacherUnlocked(false);
      setMaterial3DReturn(false);
      setRole('student');
      setView('home');
      setGuidedTour({
        role: 'student',
        phase: 'home-select',
        featureIndex: 0,
        roleStepIndex: 2,
      });
      return;
    }
    runModeTransition(
      {
        title: 'Mode Siswa',
        subtitle: 'Membuka Area Belajar',
        accent: 'student',
        roleVariant: 'student',
        durationMs: 3000,
        variant: 'shutter',
      },
      () => {
        setPreviewData(null);
        setTeacherUnlocked(false);
        setMaterial3DReturn(false);
        setRole('student');
        setView('home');
      }
    );
  };

  const previewStudentMode = () => {
    runModeTransition(
      {
        title: 'Tampilan Siswa',
        subtitle: 'Pratinjau Mode Belajar',
        accent: 'student',
        roleVariant: 'student',
        durationMs: 3000,
        variant: 'shutter',
      },
      () => {
        setPreviewData(cloneAppData(appData));
        setMaterial3DReturn(false);
        setRole('student');
        setView('home');
      }
    );
  };

  const returnToTeacherMode = () => {
    if (teacherUnlocked) {
      runModeTransition(
        {
          title: 'Mode Guru',
          subtitle: 'Kembali ke Studio Pengajar',
          accent: 'teacher',
          roleVariant: 'teacher',
          durationMs: 3000,
          variant: 'shutter',
        },
        () => {
          setPreviewData(null);
          setMaterial3DReturn(false);
          setRole('teacher');
          setView('home');
        }
      );
    } else {
      setPasswordModalOpen(true);
    }
  };

  const lockTeacherMode = () => {
    setPreviewData(null);
    setTeacherUnlocked(false);
    setMaterial3DReturn(false);
    setRole('select');
    setView('home');
  };

  const goToInitialDashboard = () => {
    setPreviewData(null);
    setTeacherUnlocked(false);
    setAdventureTestReturn(false);
    setMaterial3DReturn(false);
    setRole('select');
    setView('home');
  };

  const requestTeacherMode = () => {
    if (teacherUnlocked) {
      if (guidedTour?.phase === 'role-select') {
        setPreviewData(null);
        setMaterial3DReturn(false);
        setRole('teacher');
        setView('home');
        setGuidedTour({
          role: 'teacher',
          phase: 'home-select',
          featureIndex: 0,
          roleStepIndex: 2,
        });
        return;
      }
      runModeTransition(
        {
          title: 'Mode Guru',
          subtitle: 'Membuka Studio Pengajar',
          accent: 'teacher',
          roleVariant: 'teacher',
          durationMs: 3000,
          variant: 'shutter',
        },
        () => {
          setPreviewData(null);
          setMaterial3DReturn(false);
          setRole('teacher');
          setView('home');
        }
      );
    } else {
      if (guidedTour?.phase === 'role-select') {
        setPendingGuidedTeacher(true);
      }
      setPasswordModalOpen(true);
    }
  };

  const handleTeacherVerified = () => {
    setPasswordModalOpen(false);
    if (pendingGuidedTeacher || guidedTour?.phase === 'role-select') {
      setPendingGuidedTeacher(false);
      setPreviewData(null);
      setTeacherUnlocked(true);
      setMaterial3DReturn(false);
      setRole('teacher');
      setView('home');
      setGuidedTour({
        role: 'teacher',
        phase: 'home-select',
        featureIndex: 0,
        roleStepIndex: 2,
      });
      return;
    }
    runModeTransition(
      {
        title: 'Mode Guru',
        subtitle: 'Membuka Studio Pengajar',
        accent: 'teacher',
        roleVariant: 'teacher',
        durationMs: 3000,
        variant: 'shutter',
      },
      () => {
        setPreviewData(null);
        setTeacherUnlocked(true);
        setMaterial3DReturn(false);
        setRole('teacher');
        setView('home');
      }
    );
  };

  // Folder CRUD (Teacher only)
  const handleCreateFolder = (name: string) => {
    if (role !== 'teacher') return;
    if (activeSystem === 'quiz') {
      setAppData((prev) => ({
        ...prev,
        folders: {
          ...prev.folders,
          [name]: {
            questions: [createEmptyQuestion()],
            config: { ...DEFAULT_QUIZ_CONFIG },
          },
        },
      }));
    } else if (activeSystem === 'treasure') {
      setAppData((prev) => ({
        ...prev,
        treasureFolders: {
          ...prev.treasureFolders,
          [name]: {
            boxes: createEmptyTreasureBoxes(6),
            config: { ...DEFAULT_TREASURE_CONFIG },
          },
        },
      }));
    } else if (activeSystem === 'materials') {
      setAppData((prev) => ({
        ...prev,
        materialFolders: {
          ...prev.materialFolders,
          [name]: {
            items: [createEmptyMaterial()],
          },
        },
      }));
    } else {
      setAppData((prev) => ({
        ...prev,
        adventureFolders: {
          ...prev.adventureFolders,
          [name]: {
            questions: [createEmptyAdventureQuestion()],
            config: { ...DEFAULT_ADVENTURE_CONFIG },
          },
        },
      }));
    }
  };

  const handleRenameFolder = (oldName: string, newName: string) => {
    if (role !== 'teacher') return;
    if (activeSystem === 'quiz') {
      setAppData((prev) => {
        const next = { ...prev.folders };
        next[newName] = next[oldName];
        delete next[oldName];
        return { ...prev, folders: next };
      });
    } else if (activeSystem === 'treasure') {
      setAppData((prev) => {
        const next = { ...prev.treasureFolders };
        next[newName] = next[oldName];
        delete next[oldName];
        return { ...prev, treasureFolders: next };
      });
    } else if (activeSystem === 'materials') {
      setAppData((prev) => {
        const next = { ...prev.materialFolders };
        next[newName] = next[oldName];
        delete next[oldName];
        return { ...prev, materialFolders: next };
      });
    } else {
      setAppData((prev) => {
        const next = { ...prev.adventureFolders };
        next[newName] = next[oldName];
        delete next[oldName];
        return { ...prev, adventureFolders: next };
      });
    }
    if (activeFolder === oldName) {
      setActiveFolder(newName);
    }
  };

  const handleDuplicateFolder = (name: string) => {
    if (role !== 'teacher') return;
    let duplicatedName = '';
    if (activeSystem === 'quiz') {
      setAppData((prev) => {
        const target = prev.folders[name];
        if (!target) return prev;
        duplicatedName = makeUniqueFolderName(name, prev.folders, 'Salinan');
        return {
          ...prev,
          folders: {
            ...prev.folders,
            [duplicatedName]: JSON.parse(JSON.stringify(target)) as QuizFolder,
          },
        };
      });
    } else if (activeSystem === 'treasure') {
      setAppData((prev) => {
        const target = prev.treasureFolders[name];
        if (!target) return prev;
        duplicatedName = makeUniqueFolderName(name, prev.treasureFolders, 'Salinan');
        return {
          ...prev,
          treasureFolders: {
            ...prev.treasureFolders,
            [duplicatedName]: JSON.parse(JSON.stringify(target)) as TreasureFolder,
          },
        };
      });
    } else if (activeSystem === 'materials') {
      setAppData((prev) => {
        const target = prev.materialFolders[name];
        if (!target) return prev;
        duplicatedName = makeUniqueFolderName(name, prev.materialFolders, 'Salinan');
        const nextFolders = {
          ...prev.materialFolders,
          [duplicatedName]: JSON.parse(JSON.stringify(target)),
        };
        const firstKey = Object.keys(nextFolders)[0];
        return {
          ...prev,
          materialFolders: nextFolders,
          materials: firstKey ? nextFolders[firstKey].items : [],
        };
      });
    } else {
      setAppData((prev) => {
        const target = prev.adventureFolders[name];
        if (!target) return prev;
        duplicatedName = makeUniqueFolderName(name, prev.adventureFolders, 'Salinan');
        return {
          ...prev,
          adventureFolders: {
            ...prev.adventureFolders,
            [duplicatedName]: JSON.parse(JSON.stringify(target)) as AdventureFolder,
          },
        };
      });
    }
    showAlert(
      'Folder Diduplikasi',
      `Salinan baru dari "${name}" berhasil dibuat.`
    );
  };

  const handleDeleteFolder = (name: string) => {
    if (role !== 'teacher') return;
    if (activeSystem === 'quiz') {
      setAppData((prev) => {
        const next = { ...prev.folders };
        delete next[name];
        return { ...prev, folders: next };
      });
    } else if (activeSystem === 'treasure') {
      setAppData((prev) => {
        const next = { ...prev.treasureFolders };
        delete next[name];
        return { ...prev, treasureFolders: next };
      });
    } else if (activeSystem === 'materials') {
      setAppData((prev) => {
        const next = { ...prev.materialFolders };
        delete next[name];
        const firstKey = Object.keys(next)[0];
        return {
          ...prev,
          materialFolders: next,
          materials: firstKey ? next[firstKey].items : [],
        };
      });
    } else {
      setAppData((prev) => {
        const next = { ...prev.adventureFolders };
        delete next[name];
        return { ...prev, adventureFolders: next };
      });
    }
    if (activeFolder === name) {
      setActiveFolder('');
    }
  };

  const handleSaveQuizConfig = (name: string, config: QuizConfig) => {
    if (role !== 'teacher') return;
    setAppData((prev) => ({
      ...prev,
      folders: {
        ...prev.folders,
        [name]: {
          ...prev.folders[name],
          config,
        },
      },
    }));
  };

  const handleSaveTreasureConfig = (name: string, config: TreasureConfig) => {
    if (role !== 'teacher') return;
    setAppData((prev) => ({
      ...prev,
      treasureFolders: {
        ...prev.treasureFolders,
        [name]: {
          ...prev.treasureFolders[name],
          config,
        },
      },
    }));
  };

  const handleSaveAdventureConfig = (name: string, config: AdventureConfig) => {
    if (role !== 'teacher') return;
    setAppData((prev) => ({
      ...prev,
      adventureFolders: {
        ...prev.adventureFolders,
        [name]: {
          ...prev.adventureFolders[name],
          config,
        },
      },
    }));
  };

  const getFolderKeysForSystem = (
    sys: SystemMode,
    sourceData: AppData = appData
  ): string[] => {
    if (sys === 'quiz') return Object.keys(sourceData.folders);
    if (sys === 'treasure') return Object.keys(sourceData.treasureFolders);
    if (sys === 'materials') return Object.keys(sourceData.materialFolders);
    return Object.keys(sourceData.adventureFolders);
  };

  const enterFolderDirectly = (sys: SystemMode, name: string, isTeacherSetup: boolean) => {
    setActiveFolder(name);
    setAdventureTestReturn(false);
    setMaterial3DReturn(false);
    if (sys === 'materials') {
      setActiveMaterialTopicId('');
      setMaterialEditMode(false);
      setView('materials');
      return;
    }
    if (isTeacherSetup) {
      if (sys === 'quiz') setView('setup-edit-run');
      else if (sys === 'treasure') setView('treasure-edit-run');
      else setView('adventure-edit-run');
    } else {
      if (sys === 'quiz') setView('play-run');
      else if (sys === 'treasure') setView('treasure-play-run');
      else setView('adventure-play-run');
    }
  };

  const handleOpenFolder = (name: string) => {
    const isTeacherSetup = view === 'list-setup' && role === 'teacher';
    const isStudentList = view === 'list-play';
    if (
      featureTutorial &&
      featureTutorial.scope.kind === 'folder' &&
      featureTutorial.scope.system === activeSystem &&
      ((featureTutorial.role === 'teacher' && isTeacherSetup) ||
        (featureTutorial.role === 'student' && isStudentList))
    ) {
      const folderCount = getFolderKeysForSystem(
        activeSystem,
        featureTutorial.role === 'teacher' ? appData : activeViewData
      ).length;
      const isGuidedInFeature = Boolean(
        guidedTour && guidedTour.phase === 'in-feature'
      );
      const isLastTourFeature = Boolean(
        isGuidedInFeature &&
          guidedTour!.featureIndex === FEATURE_TOUR_ORDER.length - 1
      );
      const steps =
        featureTutorial.role === 'teacher'
          ? buildTeacherTutorialSteps(
              activeSystem,
              name,
              false,
              folderCount > 0,
              { isGuidedTour: isGuidedInFeature, isLastTourFeature }
            )
          : buildStudentFolderTutorialSteps(
              activeSystem,
              name,
              folderCount > 0,
              { isGuidedTour: isGuidedInFeature, isLastTourFeature }
            );
      const insideIdx = steps.findIndex((s) => s.id === 'inside-1');
      enterFolderDirectly(
        activeSystem,
        name,
        featureTutorial.role === 'teacher'
      );
      if (insideIdx >= 0) {
        setFeatureTutorial({
          role: featureTutorial.role,
          scope: {
            kind: 'folder',
            system: activeSystem,
            targetFolder: name,
            includeCreateModal: false,
          },
          stepIndex: insideIdx,
        });
      }
      return;
    }

    const folderAccentMap: Record<SystemMode, TransitionAccent> = {
      materials: 'materials',
      quiz: 'quiz',
      treasure: 'treasure',
      adventure: 'adventure',
    };
    const subtitle = isTeacherSetup
      ? activeSystem === 'materials'
        ? 'Mengedit Folder Materi'
        : activeSystem === 'quiz'
          ? 'Mengedit Folder Kuis'
          : activeSystem === 'treasure'
            ? 'Mengedit Peti Harta Karun'
            : 'Mengedit Peta Petualangan'
      : activeSystem === 'materials'
        ? 'Membuka Folder Materi'
        : activeSystem === 'quiz'
          ? 'Membuka Paket Kuis'
          : activeSystem === 'treasure'
            ? 'Membuka Papan Peti'
            : 'Membuka Peta Petualangan';

    runModeTransition(
      {
        title: name,
        subtitle,
        accent: folderAccentMap[activeSystem],
        roleVariant: role === 'teacher' ? 'teacher' : 'student',
        durationMs: 2000,
        variant: 'split-gate',
      },
      () => {
        enterFolderDirectly(activeSystem, name, isTeacherSetup);
      }
    );
  };

  const handleUpdateQuizFolder = (updated: QuizFolder) => {
    if (role !== 'teacher') return;
    setAppData((prev) => ({
      ...prev,
      folders: {
        ...prev.folders,
        [activeFolder]: updated,
      },
    }));
  };

  const handleUpdateTreasureFolder = (updated: TreasureFolder) => {
    if (role !== 'teacher') return;
    setAppData((prev) => ({
      ...prev,
      treasureFolders: {
        ...prev.treasureFolders,
        [activeFolder]: updated,
      },
    }));
  };

  const handleUpdateAdventureFolder = (updated: AdventureFolder) => {
    if (role !== 'teacher') return;
    setAppData((prev) => ({
      ...prev,
      adventureFolders: {
        ...prev.adventureFolders,
        [activeFolder]: updated,
      },
    }));
  };

  const handleLoadSample = () => {
    if (role !== 'teacher') return;
    if (activeSystem === 'quiz') {
      setAppData((prev) => ({
        ...prev,
        folders: { ...SAMPLE_APP_DATA.folders, ...prev.folders },
      }));
    } else if (activeSystem === 'treasure') {
      setAppData((prev) => ({
        ...prev,
        treasureFolders: {
          ...SAMPLE_APP_DATA.treasureFolders,
          ...prev.treasureFolders,
        },
      }));
    } else if (activeSystem === 'materials') {
      setAppData((prev) => {
        const nextMat = {
          ...SAMPLE_APP_DATA.materialFolders,
          ...prev.materialFolders,
        };
        const firstKey = Object.keys(nextMat)[0];
        return {
          ...prev,
          materialFolders: nextMat,
          materials: firstKey ? nextMat[firstKey].items : [],
        };
      });
    } else {
      setAppData((prev) => ({
        ...prev,
        adventureFolders: {
          ...SAMPLE_APP_DATA.adventureFolders,
          ...prev.adventureFolders,
        },
      }));
    }
  };

  const materialFolderCount = Object.keys(appData.materialFolders || {}).length;
  const quizCount = Object.keys(appData.folders).length;
  const treasureCount = Object.keys(appData.treasureFolders).length;
  const adventureCount = Object.keys(appData.adventureFolders).length;
  const totalQuestions = Object.values(appData.folders).reduce(
    (sum, f) => sum + f.questions.length,
    0
  );

  const handleUpdateMaterials = (next: MaterialItem[]) => {
    if (role !== 'teacher' || !activeFolder) return;
    setAppData((prev) => {
      const nextFolders = {
        ...prev.materialFolders,
        [activeFolder]: { items: next },
      };
      const firstKey = Object.keys(nextFolders)[0];
      return {
        ...prev,
        materialFolders: nextFolders,
        materials: firstKey ? nextFolders[firstKey].items : next,
      };
    });
  };

  const isTeacher = role === 'teacher';
  const isStudent = role === 'student';
  const isStudentPreview = isStudent && teacherUnlocked;
  const activeViewData = isStudentPreview && previewData ? previewData : appData;

  const displayMaterialFolderCount = Object.keys(
    activeViewData.materialFolders || {}
  ).length;
  const displayQuizCount = Object.keys(activeViewData.folders).length;
  const displayTreasureCount = Object.keys(activeViewData.treasureFolders).length;
  const displayAdventureCount = Object.keys(activeViewData.adventureFolders).length;

  // Cancel stale feature/guided tutorial if the user navigates out unexpectedly
  useEffect(() => {
    if (featureTutorial) {
      const expectedRole: UserRole = featureTutorial.role;
      const validFolderViews: ViewState[] =
        featureTutorial.role === 'teacher'
          ? [
              'list-setup',
              'setup-edit-run',
              'treasure-edit-run',
              'adventure-edit-run',
              'materials',
            ]
          : [
              'list-play',
              'play-run',
              'treasure-play-run',
              'adventure-play-run',
              'materials',
            ];
      const validView =
        featureTutorial.scope.kind === 'spin'
          ? view === 'spin'
          : featureTutorial.scope.kind === '3d'
            ? view === '3d-viewer'
            : validFolderViews.includes(view);

      if (role !== expectedRole || !validView) {
        setFeatureTutorial(null);
      }
    }
  }, [featureTutorial, role, view]);

  useEffect(() => {
    if (!guidedTour) return;
    if (guidedTour.phase === 'role-select' || guidedTour.phase === 'celebrate') {
      if (role !== 'select') {
        setGuidedTour(null);
      }
      return;
    }
    if (role !== guidedTour.role) {
      setGuidedTour(null);
      return;
    }
    if (guidedTour.phase === 'home-select' && view !== 'home') {
      setGuidedTour(null);
      return;
    }
    if (guidedTour.phase === 'feature-prompt-btn') {
      const featKey = FEATURE_TOUR_ORDER[guidedTour.featureIndex];
      const expectedListView: ViewState =
        guidedTour.role === 'teacher' ? 'list-setup' : 'list-play';
      const matchesFeatureScreen =
        featKey === 'spin'
          ? view === 'spin'
          : featKey === '3d'
            ? view === '3d-viewer'
            : view === expectedListView && activeSystem === featKey;
      if (!matchesFeatureScreen) {
        setGuidedTour(null);
      }
    }
  }, [guidedTour, role, view, activeSystem]);

  const isQuizTutorialActive = Boolean(
    featureTutorial &&
      featureTutorial.role === 'student' &&
      featureTutorial.scope.kind === 'folder' &&
      featureTutorial.scope.system === 'quiz' &&
      view === 'play-run'
  );

  const isGuidedInFeature = Boolean(
    guidedTour && guidedTour.phase === 'in-feature'
  );
  const isLastGuidedFeature = Boolean(
    guidedTour && guidedTour.featureIndex === FEATURE_TOUR_ORDER.length - 1
  );

  const featureTutorialSourceData =
    featureTutorial?.role === 'teacher' ? appData : activeViewData;
  const tutorialFolderKeys =
    featureTutorial && featureTutorial.scope.kind === 'folder'
      ? getFolderKeysForSystem(
          featureTutorial.scope.system,
          featureTutorialSourceData
        )
      : [];

  let activeTutorialStepsList: TeacherTutorialStepDef[] = [];
  let activeTutorialStepIdx = 0;

  if (featureTutorial) {
    if (featureTutorial.scope.kind === 'folder') {
      const targetName =
        featureTutorial.scope.targetFolder || tutorialFolderKeys[0] || '';
      activeTutorialStepsList =
        featureTutorial.role === 'teacher'
          ? buildTeacherTutorialSteps(
              featureTutorial.scope.system,
              targetName,
              featureTutorial.scope.includeCreateModal,
              tutorialFolderKeys.length > 0,
              {
                isGuidedTour: isGuidedInFeature,
                isLastTourFeature: isLastGuidedFeature,
              }
            )
          : buildStudentFolderTutorialSteps(
              featureTutorial.scope.system,
              targetName,
              tutorialFolderKeys.length > 0,
              {
                isGuidedTour: isGuidedInFeature,
                isLastTourFeature: isLastGuidedFeature,
              }
            );
    } else if (featureTutorial.scope.kind === 'spin') {
      activeTutorialStepsList = buildSpinTutorialSteps(
        true,
        featureTutorial.role,
        {
          isGuidedTour: isGuidedInFeature,
          isLastTourFeature: isLastGuidedFeature,
        }
      );
    } else {
      activeTutorialStepsList = build3DTutorialSteps(featureTutorial.role, {
        isGuidedTour: isGuidedInFeature,
      });
    }
    activeTutorialStepIdx = Math.min(
      featureTutorial.stepIndex,
      Math.max(0, activeTutorialStepsList.length - 1)
    );
  } else if (guidedTour) {
    if (guidedTour.phase === 'role-select') {
      activeTutorialStepsList = buildRoleSelectTutorialSteps();
      activeTutorialStepIdx = Math.min(
        guidedTour.roleStepIndex,
        activeTutorialStepsList.length - 1
      );
    } else if (guidedTour.phase === 'home-select' && guidedTour.role) {
      activeTutorialStepsList = [
        buildHomeFeatureSelectStep(
          guidedTour.role,
          FEATURE_TOUR_ORDER[guidedTour.featureIndex],
          guidedTour.featureIndex
        ),
      ];
      activeTutorialStepIdx = 0;
    } else if (guidedTour.phase === 'feature-prompt-btn' && guidedTour.role) {
      activeTutorialStepsList = [
        buildFeatureButtonPromptStep(
          guidedTour.role,
          FEATURE_TOUR_ORDER[guidedTour.featureIndex],
          guidedTour.featureIndex
        ),
      ];
      activeTutorialStepIdx = 0;
    } else if (guidedTour.phase === 'celebrate') {
      activeTutorialStepsList = [
        buildTourCompleteCelebrationStep(guidedTour.role ?? 'student'),
      ];
      activeTutorialStepIdx = 0;
    }
  }

  const activeTutorialStep: TeacherTutorialStepDef | null =
    activeTutorialStepsList.length > 0
      ? activeTutorialStepsList[activeTutorialStepIdx]
      : null;

  const startInitialGuidedTour = () => {
    setFeatureTutorial(null);
    setPendingGuidedTeacher(false);
    setGuidedTour({
      role: null,
      phase: 'role-select',
      featureIndex: 0,
      roleStepIndex: 0,
    });
  };

  const selectRoleFromTour = (chosenRole: 'student' | 'teacher') => {
    if (chosenRole === 'student') {
      enterStudentMode();
    } else {
      requestTeacherMode();
    }
  };

  const launchTourFeatureScreen = (
    tourRole: 'teacher' | 'student',
    featKey: FeatureTourKey
  ) => {
    setMaterial3DReturn(false);
    if (featKey === 'spin') {
      setView('spin');
    } else if (featKey === '3d') {
      setView('3d-viewer');
    } else {
      setActiveSystem(featKey);
      setView(tourRole === 'teacher' ? 'list-setup' : 'list-play');
    }
    setGuidedTour((prev) =>
      prev ? { ...prev, phase: 'feature-prompt-btn' } : null
    );
  };

  const startFeatureTutorialForCurrentContext = () => {
    const tourRole: 'teacher' | 'student' =
      role === 'teacher' ? 'teacher' : 'student';

    if (view === 'spin') {
      setFeatureTutorial({
        role: tourRole,
        scope: { kind: 'spin' },
        stepIndex: 0,
      });
    } else if (view === '3d-viewer') {
      setFeatureTutorial({
        role: tourRole,
        scope: { kind: '3d' },
        stepIndex: 0,
      });
    } else if (view === 'list-setup' || view === 'list-play') {
      const source = tourRole === 'teacher' ? appData : activeViewData;
      const existingKeys = getFolderKeysForSystem(activeSystem, source);
      setFeatureTutorial({
        role: tourRole,
        scope: {
          kind: 'folder',
          system: activeSystem,
          targetFolder: existingKeys[0] || '',
          includeCreateModal: false,
        },
        stepIndex: 0,
      });
    } else {
      return;
    }

    if (guidedTour && guidedTour.phase === 'feature-prompt-btn') {
      setGuidedTour((prev) => (prev ? { ...prev, phase: 'in-feature' } : null));
    }
  };

  const handleTutorialAction = (
    action: 'opened-create' | 'created-folder' | 'opened-more' | 'canceled-create',
    folderName?: string
  ) => {
    if (
      !featureTutorial ||
      featureTutorial.role !== 'teacher' ||
      featureTutorial.scope.kind !== 'folder'
    ) {
      return;
    }
    const scope = featureTutorial.scope;
    const isGuidedTourNow = Boolean(
      guidedTour && guidedTour.phase === 'in-feature'
    );
    const isLastTourNow = Boolean(
      isGuidedTourNow && guidedTour!.featureIndex === FEATURE_TOUR_ORDER.length - 1
    );

    if (action === 'opened-create') {
      const nextSteps = buildTeacherTutorialSteps(
        scope.system,
        scope.targetFolder,
        true,
        getFolderKeysForSystem(scope.system).length > 0,
        { isGuidedTour: isGuidedTourNow, isLastTourFeature: isLastTourNow }
      );
      const modalIdx = nextSteps.findIndex((s) => s.id === 'fb-create-modal');
      setFeatureTutorial({
        role: 'teacher',
        scope: { ...scope, includeCreateModal: true },
        stepIndex: modalIdx >= 0 ? modalIdx : 1,
      });
    } else if (action === 'canceled-create') {
      setFeatureTutorial({
        role: 'teacher',
        scope: { ...scope, includeCreateModal: false },
        stepIndex: 0,
      });
    } else if (action === 'created-folder' && folderName) {
      const nextSteps = buildTeacherTutorialSteps(
        scope.system,
        folderName,
        false,
        true,
        { isGuidedTour: isGuidedTourNow, isLastTourFeature: isLastTourNow }
      );
      const moreBtnIdx = nextSteps.findIndex((s) => s.id === 'fb-more-btn');
      setFeatureTutorial({
        role: 'teacher',
        scope: { ...scope, targetFolder: folderName, includeCreateModal: false },
        stepIndex: moreBtnIdx >= 0 ? moreBtnIdx : 1,
      });
    } else if (action === 'opened-more') {
      const chosen = folderName || scope.targetFolder;
      const nextSteps = buildTeacherTutorialSteps(
        scope.system,
        chosen,
        scope.includeCreateModal,
        true,
        { isGuidedTour: isGuidedTourNow, isLastTourFeature: isLastTourNow }
      );
      const menuIdx = nextSteps.findIndex((s) => s.id === 'fb-more-menu');
      setFeatureTutorial({
        role: 'teacher',
        scope: { ...scope, targetFolder: chosen },
        stepIndex: menuIdx >= 0 ? menuIdx : featureTutorial.stepIndex + 1,
      });
    }
  };

  const closeAllTutorials = () => {
    const wasStudentQuiz = isQuizTutorialActive;
    setFeatureTutorial(null);
    setGuidedTour(null);
    setPendingGuidedTeacher(false);
    if (wasStudentQuiz) {
      setView('list-play');
    }
  };

  const advanceGuidedTourAfterFeature = () => {
    setFeatureTutorial(null);
    if (!guidedTour || !guidedTour.role) return;

    const nextFeatIdx = guidedTour.featureIndex + 1;
    if (nextFeatIdx < FEATURE_TOUR_ORDER.length) {
      setAdventureTestReturn(false);
      setMaterial3DReturn(false);
      setView('home');
      setGuidedTour({
        ...guidedTour,
        phase: 'home-select',
        featureIndex: nextFeatIdx,
      });
    } else {
      const completedRole = guidedTour.role;
      setPreviewData(null);
      setTeacherUnlocked(false);
      setAdventureTestReturn(false);
      setMaterial3DReturn(false);
      setRole('select');
      setView('home');
      setGuidedTour({
        role: completedRole,
        phase: 'celebrate',
        featureIndex: FEATURE_TOUR_ORDER.length - 1,
        roleStepIndex: 0,
      });
    }
  };

  const handleTutorialPrev = () => {
    if (!activeTutorialStep) return;

    if (featureTutorial) {
      if (featureTutorial.stepIndex === 0) {
        if (guidedTour && guidedTour.phase === 'in-feature') {
          setFeatureTutorial(null);
          setGuidedTour({ ...guidedTour, phase: 'feature-prompt-btn' });
        }
        return;
      }
      const prevIdx = Math.max(0, featureTutorial.stepIndex - 1);
      const prevStep = activeTutorialStepsList[prevIdx];
      if (
        featureTutorial.scope.kind === 'folder' &&
        activeTutorialStep.viewScope === 'inside-folder' &&
        prevStep?.viewScope === 'folder-browser'
      ) {
        setView(featureTutorial.role === 'teacher' ? 'list-setup' : 'list-play');
      }
      setFeatureTutorial({
        ...featureTutorial,
        stepIndex: prevIdx,
      });
      return;
    }

    if (guidedTour) {
      if (guidedTour.phase === 'role-select') {
        setGuidedTour({
          ...guidedTour,
          roleStepIndex: Math.max(0, guidedTour.roleStepIndex - 1),
        });
      } else if (guidedTour.phase === 'feature-prompt-btn') {
        setAdventureTestReturn(false);
        setMaterial3DReturn(false);
        setView('home');
        setGuidedTour({ ...guidedTour, phase: 'home-select' });
      }
    }
  };

  const handleTutorialNext = () => {
    if (!activeTutorialStep) return;

    if (featureTutorial) {
      if (featureTutorial.scope.kind === 'folder') {
        const scope = featureTutorial.scope;

        // Teacher Step 1 / 1b: ensure an example folder exists before Step 2
        if (
          featureTutorial.role === 'teacher' &&
          (activeTutorialStep.id === 'fb-create' ||
            activeTutorialStep.id === 'fb-create-modal')
        ) {
          const existing = getFolderKeysForSystem(scope.system);
          let chosenFolder = scope.targetFolder || existing[0] || '';
          if (!chosenFolder || activeTutorialStep.id === 'fb-create-modal') {
            const baseDataset =
              scope.system === 'quiz'
                ? appData.folders
                : scope.system === 'treasure'
                  ? appData.treasureFolders
                  : scope.system === 'materials'
                    ? appData.materialFolders
                    : appData.adventureFolders;
            const exampleName =
              existing.length === 0
                ? 'Contoh Paket Belajar'
                : makeUniqueFolderName('Contoh Paket Belajar', baseDataset, 'Tutorial');
            if (existing.length === 0 || activeTutorialStep.id === 'fb-create-modal') {
              handleCreateFolder(exampleName);
              chosenFolder = exampleName;
            } else {
              chosenFolder = existing[0];
            }
          }
          const nextSteps = buildTeacherTutorialSteps(
            scope.system,
            chosenFolder,
            false,
            true,
            {
              isGuidedTour: isGuidedInFeature,
              isLastTourFeature: isLastGuidedFeature,
            }
          );
          const moreBtnIdx = nextSteps.findIndex((s) => s.id === 'fb-more-btn');
          setFeatureTutorial({
            role: 'teacher',
            scope: { ...scope, targetFolder: chosenFolder, includeCreateModal: false },
            stepIndex: moreBtnIdx >= 0 ? moreBtnIdx : 1,
          });
          return;
        }

        // Guru OR Siswa Step (fb-open-folder): enter folder cleanly to show inside features
        if (activeTutorialStep.id === 'fb-open-folder') {
          const source =
            featureTutorial.role === 'teacher' ? appData : activeViewData;
          const existing = getFolderKeysForSystem(scope.system, source);
          const chosen =
            (scope.targetFolder && existing.includes(scope.targetFolder)
              ? scope.targetFolder
              : existing[0]) || '';
          if (chosen) {
            enterFolderDirectly(
              scope.system,
              chosen,
              featureTutorial.role === 'teacher'
            );
            setFeatureTutorial({
              role: featureTutorial.role,
              scope: { ...scope, targetFolder: chosen },
              stepIndex: Math.min(
                featureTutorial.stepIndex + 1,
                activeTutorialStepsList.length - 1
              ),
            });
            return;
          }
        }
      }

      if (featureTutorial.stepIndex >= activeTutorialStepsList.length - 1) {
        if (guidedTour && guidedTour.phase === 'in-feature') {
          advanceGuidedTourAfterFeature();
        } else {
          const wasStudentQuiz = isQuizTutorialActive;
          setFeatureTutorial(null);
          if (wasStudentQuiz) {
            setView('list-play');
          }
        }
        return;
      }

      setFeatureTutorial({
        ...featureTutorial,
        stepIndex: featureTutorial.stepIndex + 1,
      });
      return;
    }

    if (guidedTour) {
      if (guidedTour.phase === 'role-select') {
        if (guidedTour.roleStepIndex < activeTutorialStepsList.length - 1) {
          setGuidedTour({
            ...guidedTour,
            roleStepIndex: guidedTour.roleStepIndex + 1,
          });
        }
        return;
      }
      if (guidedTour.phase === 'home-select' && guidedTour.role) {
        launchTourFeatureScreen(
          guidedTour.role,
          FEATURE_TOUR_ORDER[guidedTour.featureIndex]
        );
        return;
      }
      if (guidedTour.phase === 'feature-prompt-btn') {
        startFeatureTutorialForCurrentContext();
        return;
      }
      if (guidedTour.phase === 'celebrate') {
        setGuidedTour(null);
      }
    }
  };

  if (!storageReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center math-grid-bg px-4 text-center">
        <div className="rounded-2xl border border-sky-300/80 bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100/85 px-7 py-6 shadow-sm">
          <p className="font-display text-xl font-extrabold text-slate-900">
            Math Edu
          </p>
          <p className="mt-1 text-sm font-medium text-slate-600">
            Memuat data aplikasi...
          </p>
        </div>
      </div>
    );
  }

  const canReturnToMaterials =
    view === '3d-viewer' &&
    material3DReturn &&
    Boolean(activeViewData.materialFolders[activeFolder]);
  const isFixed3DViewport = role !== 'select' && view === '3d-viewer';

  return (
    <div
      className={`${
        isFixed3DViewport
          ? 'h-[100dvh] overflow-hidden'
          : 'min-h-[100dvh]'
      } flex flex-col math-grid-bg text-slate-800 overflow-x-clip`}
    >
      {/* Top Bar */}
      <header
        ref={headerRef}
        className="app-header sticky top-0 z-40 flex h-12 sm:h-14 shrink-0 items-center justify-between gap-2 sm:gap-4 lg:gap-6 bg-gradient-to-r from-blue-600 via-sky-600 to-teal-600 px-3 sm:px-6 text-white shadow-sm"
      >
        <button
          type="button"
          onClick={() => {
            if (role === 'select') return;
            setMaterial3DReturn(false);
            setAdventureTestReturn(false);
            setView('home');
          }}
          className="font-display text-base sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-amber-200"
        >
          Math Edu
        </button>

        {role !== 'select' ? (
          <nav className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-semibold text-white/90">
            <button
              type="button"
              onClick={() => openModule('materials', isTeacher ? 'setup' : 'play')}
              className={`feature-pop-sm rounded-lg px-2 py-1 whitespace-nowrap shrink-0 hover:bg-white/15 hover:text-white ${
                view === 'materials' ||
                (activeSystem === 'materials' && (view === 'list-setup' || view === 'list-play'))
                  ? 'text-white font-bold underline decoration-amber-300 decoration-2 underline-offset-4'
                  : ''
              }`}
            >
              Materi
            </button>
            <button
              type="button"
              onClick={() => openModule('quiz', 'play')}
              className={`feature-pop-sm rounded-lg px-2 py-1 whitespace-nowrap shrink-0 hover:bg-white/15 hover:text-white ${
                activeSystem === 'quiz' && (view === 'list-play' || view === 'play-run')
                  ? 'text-white font-bold underline decoration-amber-300 decoration-2 underline-offset-4'
                  : ''
              }`}
            >
              {isTeacher ? 'Uji Kuis' : 'Kuis'}
            </button>
            <button
              type="button"
              onClick={() => openModule('adventure', 'play')}
              className={`feature-pop-sm rounded-lg px-2 py-1 whitespace-nowrap shrink-0 hover:bg-white/15 hover:text-white ${
                activeSystem === 'adventure' &&
                (view === 'list-play' || view === 'adventure-play-run')
                  ? 'text-white font-bold underline decoration-amber-300 decoration-2 underline-offset-4'
                  : ''
              }`}
            >
              Petualangan
            </button>
            <button
              type="button"
              onClick={() => openModule('treasure', 'play')}
              className={`feature-pop-sm rounded-lg px-2 py-1 whitespace-nowrap shrink-0 hover:bg-white/15 hover:text-white ${
                activeSystem === 'treasure' &&
                (view === 'list-play' || view === 'treasure-play-run')
                  ? 'text-white font-bold underline decoration-amber-300 decoration-2 underline-offset-4'
                  : ''
              }`}
            >
              Harta Karun
            </button>
            <button
              type="button"
              onClick={openSpinMode}
              className={`feature-pop-sm rounded-lg px-2 py-1 whitespace-nowrap shrink-0 hover:bg-white/15 hover:text-white ${
                view === 'spin'
                  ? 'text-white font-bold underline decoration-amber-300 decoration-2 underline-offset-4'
                  : ''
              }`}
            >
              Spin Game
            </button>
            <button
              type="button"
              onClick={() => open3DMode()}
              className={`feature-pop-sm rounded-lg px-2 py-1 whitespace-nowrap shrink-0 hover:bg-white/15 hover:text-white ${
                view === '3d-viewer'
                  ? 'text-white font-bold underline decoration-amber-300 decoration-2 underline-offset-4'
                  : ''
              }`}
            >
              Geometri 3D
            </button>
          </nav>
        ) : (
          <div className="hidden md:block text-sm font-medium text-white/95">
            Media Pembelajaran Matematika Interaktif
          </div>
        )}

        <div className="flex min-w-0 items-center gap-1 sm:gap-2 overflow-x-auto touch-pan-x">
          <PWAInstallButton />

          {isStudent && view !== 'home' && (
            <>
              {(view === 'play-run' ||
                view === 'treasure-play-run' ||
                view === 'adventure-play-run' ||
                view === 'materials' ||
                canReturnToMaterials) && (
                <button
                  type="button"
                  onClick={goBack}
                  title={
                    canReturnToMaterials
                      ? 'Kembali ke halaman Materi'
                      : 'Kembali ke tampilan folder'
                  }
                  className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {canReturnToMaterials
                      ? 'Kembali ke Materi'
                      : 'Kembali ke Folder'}
                  </span>
                  <span className="sm:hidden">
                    {canReturnToMaterials ? 'Materi' : 'Folder'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMaterial3DReturn(false);
                  setAdventureTestReturn(false);
                  setView('home');
                }}
                title="Kembali ke Menu Siswa"
                className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-2.5 sm:px-3 py-1.5 text-xs font-bold text-sky-700 shadow-sm hover:bg-sky-50 whitespace-nowrap shrink-0"
              >
                <Home className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Menu Siswa</span>
                <span className="sm:hidden">Menu</span>
              </button>
              {teacherUnlocked && (
                <button
                  type="button"
                  onClick={returnToTeacherMode}
                  className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-400 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow-sm hover:bg-amber-300 whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Kembali ke Tampilan Guru</span>
                  <span className="sm:hidden">Guru</span>
                </button>
              )}
            </>
          )}

          {isStudent && view === 'home' && teacherUnlocked && (
            <button
              type="button"
              onClick={returnToTeacherMode}
              className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow-sm hover:bg-amber-300 whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Kembali ke Tampilan Guru</span>
              <span className="sm:hidden">Guru</span>
            </button>
          )}

          {isTeacher && view !== 'home' && (
            <>
              {(view === 'play-run' ||
                view === 'treasure-play-run' ||
                view === 'adventure-play-run' ||
                view === 'materials' ||
                view === 'setup-edit-run' ||
                view === 'treasure-edit-run' ||
                view === 'adventure-edit-run' ||
                canReturnToMaterials) && (
                <button
                  type="button"
                  onClick={goBack}
                  title={
                    view === 'adventure-play-run' && adventureTestReturn
                      ? 'Kembali ke editor peta petualangan'
                      : canReturnToMaterials
                        ? 'Kembali ke halaman Materi'
                        : 'Kembali ke tampilan folder'
                  }
                  className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {view === 'adventure-play-run' && adventureTestReturn
                      ? 'Kembali ke Editor'
                      : canReturnToMaterials
                        ? 'Kembali ke Materi'
                        : 'Kembali ke Folder'}
                  </span>
                  <span className="sm:hidden">
                    {view === 'adventure-play-run' && adventureTestReturn
                      ? 'Editor'
                      : canReturnToMaterials
                        ? 'Materi'
                        : 'Folder'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMaterial3DReturn(false);
                  setAdventureTestReturn(false);
                  setView('home');
                }}
                title="Kembali ke Menu Guru"
                className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-2.5 sm:px-3 py-1.5 text-xs font-bold text-orange-600 shadow-sm hover:bg-orange-50 whitespace-nowrap shrink-0"
              >
                <Home className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Menu Guru</span>
                <span className="sm:hidden">Menu</span>
              </button>
            </>
          )}

          {isTeacher && view === 'home' && (
            <button
              type="button"
              onClick={previewStudentMode}
              className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-2.5 sm:px-3.5 py-1.5 text-xs font-bold text-sky-700 shadow-sm hover:bg-sky-50 whitespace-nowrap shrink-0"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span className="sm:hidden">Siswa</span>
              <span className="hidden sm:inline">Tampilan Siswa</span>
            </button>
          )}

          {role !== 'select' &&
            view === 'home' &&
            !(isStudent && teacherUnlocked) && (
              <button
                type="button"
                onClick={goToInitialDashboard}
                title="Kembali ke Dashboard Awal (Pilih Guru / Siswa)"
                className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dashboard</span>
              </button>
            )}

          {!(
            isStudent &&
            view === 'play-run' &&
            Boolean(activeViewData.folders[activeFolder])
          ) &&
            typeof document !== 'undefined' &&
            document.fullscreenEnabled && (
              <button
                type="button"
                onClick={() => {
                  if (document.fullscreenElement) {
                    void document.exitFullscreen().catch(() => {});
                  } else {
                    void document.documentElement.requestFullscreen().catch(() => {});
                  }
                }}
                title={
                  isAppFullscreen
                    ? 'Keluar Layar Penuh (tekan Esc)'
                    : 'Layar Penuh (tekan Esc untuk keluar)'
                }
                aria-label={isAppFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                className="inline-flex h-9 w-9 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white hover:bg-white/25"
              >
                {isAppFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            )}
        </div>
      </header>

      {/* Student Exam Focus Lock strictly for Student Interactive Quiz (disabled during Quiz Tutorial preview) */}
      {isStudent &&
        view === 'play-run' &&
        !isQuizTutorialActive &&
        Boolean(activeViewData.folders[activeFolder]) && (
          <ExamFocusGuard
            active={true}
            folderName={activeFolder}
            expectedPassword={activeViewData.teacherPassword}
            isTeacherPreview={teacherUnlocked}
            onExitExam={() => setView('list-play')}
            onReturnToTeacher={
              teacherUnlocked ? returnToTeacherMode : undefined
            }
          />
        )}

      {/* Main Content Area */}
      <main
        className={
          isFixed3DViewport
            ? 'min-h-0 flex-1 flex flex-col overflow-hidden'
            : 'flex-1 flex flex-col'
        }
      >
        {role === 'select' && (
          <RoleSelectScreen
            materialCount={materialFolderCount}
            quizCount={quizCount}
            treasureCount={treasureCount}
            adventureCount={adventureCount}
            onSelectStudent={enterStudentMode}
            onSelectTeacher={requestTeacherMode}
            onBackupNow={() => void handleBackupNow()}
            onOpenRestore={handleOpenRestore}
            onDownloadHtmlApp={handleDownloadHtmlApp}
            onStartTutorial={startInitialGuidedTour}
          />
        )}

        {/* TAMPILAN SISWA */}
        {isStudent && view === 'home' && (
          <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-5 px-3 sm:px-5 py-5 sm:py-7">
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 px-5 py-5 sm:px-7 sm:py-6 text-white shadow-md">
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-200 truncate">
                  {isStudentPreview
                    ? 'PRATINJAU SISWA · MATH EDU'
                    : 'MODE SISWA · MATH EDU'}
                </p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                  Ayo Belajar Bangun Ruang!
                </h1>
                {isStudentPreview && (
                  <p className="mt-1 text-xs sm:text-sm font-medium text-white/90">
                    Uji coba di tampilan ini tidak mengubah data asli pada perangkat.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openModule('materials', 'play')}
                  className="feature-pop-sm inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-50 whitespace-nowrap"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Baca Materi</span>
                </button>
                <button
                  type="button"
                  onClick={() => open3DMode()}
                  className="feature-pop-sm inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-slate-900 shadow-sm transition hover:bg-amber-300 whitespace-nowrap"
                >
                  <Box className="h-4 w-4" />
                  <span>Geometri 3D</span>
                </button>
              </div>
            </section>

            {/* 6 Aktivitas Belajar */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {/* 1. Materi Bangun Ruang */}
              <button
                type="button"
                data-tutorial-id="tutorial-home-feat-materials"
                onClick={() => openModule('materials', 'play')}
                className="feature-pop group flex flex-col justify-between rounded-2xl border border-sky-300/80 bg-gradient-to-br from-sky-50 via-blue-50/95 to-cyan-100/85 p-5 text-left shadow-sm hover:border-sky-400"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Materi Bangun Ruang
                      </h2>
                      <p className="font-mono text-xs font-bold text-sky-700 tabular-nums truncate">
                        {displayMaterialFolderCount} Folder
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Ringkasan Kubus, Balok, Prisma &amp; Limas lengkap dengan gambar dan rumus.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm font-bold text-sky-700">
                  <span>Buka Materi</span>
                  <ArrowRight className="feature-pop-arrow h-4 w-4" />
                </div>
              </button>

              {/* 2. Kuis Interaktif */}
              <button
                type="button"
                data-tutorial-id="tutorial-home-feat-quiz"
                onClick={() => openModule('quiz', 'play')}
                className="feature-pop group flex flex-col justify-between rounded-2xl border border-emerald-300/80 bg-gradient-to-br from-emerald-50 via-teal-50/95 to-green-100/85 p-5 text-left shadow-sm hover:border-emerald-400"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Kuis Interaktif
                      </h2>
                      <p className="font-mono text-xs font-bold text-emerald-700 tabular-nums truncate">
                        {displayQuizCount} Paket Kuis
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Kerjakan soal matematika secara mandiri atau duel split-screen bersama teman.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm font-bold text-emerald-700">
                  <span>Mulai Kuis</span>
                  <ArrowRight className="feature-pop-arrow h-4 w-4" />
                </div>
              </button>

              {/* 3. Peta Petualangan */}
              <button
                type="button"
                data-tutorial-id="tutorial-home-feat-adventure"
                onClick={() => openModule('adventure', 'play')}
                className="feature-pop group flex flex-col justify-between rounded-2xl border border-orange-300/80 bg-gradient-to-br from-orange-50 via-amber-50/95 to-yellow-100/85 p-5 text-left shadow-sm hover:border-orange-400"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm">
                      <Compass className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Peta Petualangan
                      </h2>
                      <p className="font-mono text-xs font-bold text-orange-700 tabular-nums truncate">
                        {displayAdventureCount} Peta
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Lempar dadu, lompati pos tantangan, dan capai garis Finish bersama tim.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm font-bold text-orange-700">
                  <span>Main</span>
                  <ArrowRight className="feature-pop-arrow h-4 w-4" />
                </div>
              </button>

              {/* 4. Harta Karun */}
              <button
                type="button"
                data-tutorial-id="tutorial-home-feat-treasure"
                onClick={() => openModule('treasure', 'play')}
                className="feature-pop group flex flex-col justify-between rounded-2xl border border-purple-300/80 bg-gradient-to-br from-purple-50 via-fuchsia-50/90 to-violet-100/85 p-5 text-left shadow-sm hover:border-purple-400"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-sm">
                      <Gem className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Harta Karun
                      </h2>
                      <p className="font-mono text-xs font-bold text-purple-700 tabular-nums truncate">
                        {displayTreasureCount} Papan Peti
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Jawab pertanyaan isian singkat untuk membuka setiap peti harta karun misterius.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm font-bold text-purple-700">
                  <span>Buka Peti</span>
                  <ArrowRight className="feature-pop-arrow h-4 w-4" />
                </div>
              </button>

              {/* 5. Spin Game */}
              <button
                type="button"
                data-tutorial-id="tutorial-home-feat-spin"
                onClick={openSpinMode}
                className="feature-pop group flex flex-col justify-between rounded-2xl border border-indigo-300/80 bg-gradient-to-br from-indigo-50 via-blue-50/95 to-sky-100/85 p-5 text-left shadow-sm hover:border-indigo-400"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm">
                      <Disc3 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Spin Game
                      </h2>
                      <p className="font-mono text-xs font-bold text-indigo-700 tabular-nums truncate">
                        {activeViewData.spinList.length} Item
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Isi daftar nama siswa atau kelompok dan putar roda undian kelas secara acak.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm font-bold text-indigo-700">
                  <span>Putar Roda</span>
                  <ArrowRight className="feature-pop-arrow h-4 w-4" />
                </div>
              </button>

              {/* 6. Geometri 3D */}
              <button
                type="button"
                data-tutorial-id="tutorial-home-feat-3d"
                onClick={() => open3DMode()}
                className="feature-pop group flex flex-col justify-between rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50 via-yellow-50/90 to-orange-100/85 p-5 text-left shadow-sm hover:border-amber-400"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
                      <Box className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Geometri 3D
                      </h2>
                      <p className="font-mono text-xs font-bold text-amber-800 tabular-nums truncate">
                        4 Bangun 3D
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Putar, transparansikan, dan pisahkan sisi kubus, balok, prisma, dan limas dalam 3D.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm font-bold text-amber-800">
                  <span>Buka 3D</span>
                  <ArrowRight className="feature-pop-arrow h-4 w-4" />
                </div>
              </button>
            </section>
          </div>
        )}

        {/* TAMPILAN GURU */}
        {isTeacher && view === 'home' && (
          <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-5 px-3 sm:px-5 py-5 sm:py-7">
            <section className="rounded-2xl bg-gradient-to-r from-orange-500 via-orange-600 to-rose-500 px-5 py-5 sm:px-7 sm:py-6 text-white shadow-md">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-100 truncate">
                    MODE GURU · STUDIO MATH EDU
                  </p>
                  <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                    Kelola Materi, Soal &amp; Uji Coba Kelas
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs sm:text-sm font-medium text-white/95 tabular-nums">
                    <span>{materialFolderCount} Materi</span>
                    <span aria-hidden="true">·</span>
                    <span>{quizCount} Kuis ({totalQuestions})</span>
                    <span aria-hidden="true">·</span>
                    <span>{adventureCount} Peta</span>
                    <span aria-hidden="true">·</span>
                    <span>{treasureCount} Harta</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setChangePassOpen(true)}
                    className="feature-pop-sm inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-3.5 py-2 text-xs sm:text-sm font-bold text-white transition hover:bg-white/25 whitespace-nowrap"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>Ganti Sandi</span>
                  </button>
                  <button
                    type="button"
                    onClick={lockTeacherMode}
                    className="feature-pop-sm inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-3.5 py-2 text-xs sm:text-sm font-bold text-white transition hover:bg-white/25 whitespace-nowrap"
                  >
                    <Lock className="h-4 w-4" />
                    <span>Kunci Sesi</span>
                  </button>
                  <button
                    type="button"
                    onClick={previewStudentMode}
                    className="feature-pop-sm inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs sm:text-sm font-extrabold text-orange-600 shadow-sm transition hover:bg-orange-50 whitespace-nowrap"
                  >
                    <GraduationCap className="h-4 w-4" />
                    <span>Tampilan Siswa</span>
                  </button>
                </div>
              </div>
            </section>

            {/* 6 Fitur Guru */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {/* 1. Materi Bangun Ruang */}
              <div className="feature-pop flex flex-col justify-between rounded-2xl border border-sky-300/80 bg-gradient-to-br from-sky-50 via-blue-50/95 to-cyan-100/85 p-5 shadow-sm hover:border-sky-400">
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Materi Bangun Ruang
                      </h2>
                      <p className="font-mono text-xs font-bold text-sky-700 tabular-nums truncate">
                        {materialFolderCount} Folder
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Kelola folder materi bangun ruang, gambar, tulisan materi, dan equation LaTeX.
                  </p>
                </div>
                <div className="mt-4">
                  <button
                    type="button"
                    data-tutorial-id="tutorial-home-feat-materials"
                    onClick={() => openModule('materials', 'setup')}
                    className="feature-pop-sm inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700"
                  >
                    <Settings className="h-4 w-4 shrink-0" />
                    <span>Edit Materi</span>
                  </button>
                </div>
              </div>

              {/* 2. Kuis Interaktif */}
              <div className="feature-pop flex flex-col justify-between rounded-2xl border border-emerald-300/80 bg-gradient-to-br from-emerald-50 via-teal-50/95 to-green-100/85 p-5 shadow-sm hover:border-emerald-400">
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                      <Settings className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Kuis Interaktif
                      </h2>
                      <p className="font-mono text-xs font-bold text-emerald-700 tabular-nums truncate">
                        {quizCount} Folder
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Susun soal pilihan ganda berumus LaTeX, atur timer, bobot poin, serta uji mode duel.
                  </p>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-tutorial-id="tutorial-home-feat-quiz"
                    onClick={() => openModule('quiz', 'setup')}
                    className="feature-pop-sm inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                  >
                    <Settings className="h-4 w-4 shrink-0" />
                    <span>Atur</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openModule('quiz', 'play')}
                    className="feature-pop-sm inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white/85 px-3 py-2 text-sm font-bold text-emerald-700 transition hover:bg-white"
                  >
                    <Play className="h-4 w-4 shrink-0" />
                    <span>Uji</span>
                  </button>
                </div>
              </div>

              {/* 3. Peta Petualangan */}
              <div className="feature-pop flex flex-col justify-between rounded-2xl border border-orange-300/80 bg-gradient-to-br from-orange-50 via-amber-50/95 to-yellow-100/85 p-5 shadow-sm hover:border-orange-400">
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm">
                      <Compass className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Peta Petualangan
                      </h2>
                      <p className="font-mono text-xs font-bold text-orange-700 tabular-nums truncate">
                        {adventureCount} Peta
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Atur mode individu/kelompok, panjang rute, timer, jalan pintas, dan bank soal.
                  </p>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-tutorial-id="tutorial-home-feat-adventure"
                    onClick={() => openModule('adventure', 'setup')}
                    className="feature-pop-sm inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-3 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-orange-700"
                  >
                    <Settings className="h-4 w-4 shrink-0" />
                    <span>Atur</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openModule('adventure', 'play')}
                    className="feature-pop-sm inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-orange-300 bg-white/85 px-3 py-2 text-sm font-bold text-orange-700 transition hover:bg-white"
                  >
                    <Play className="h-4 w-4 shrink-0" />
                    <span>Uji</span>
                  </button>
                </div>
              </div>

              {/* 4. Harta Karun */}
              <div className="feature-pop flex flex-col justify-between rounded-2xl border border-purple-300/80 bg-gradient-to-br from-purple-50 via-fuchsia-50/90 to-violet-100/85 p-5 shadow-sm hover:border-purple-400">
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-sm">
                      <PackageOpen className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Harta Karun
                      </h2>
                      <p className="font-mono text-xs font-bold text-purple-700 tabular-nums truncate">
                        {treasureCount} Set Peti
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Kelola soal isian singkat peti harta karun dengan tampilan pop-up atau langsung.
                  </p>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-tutorial-id="tutorial-home-feat-treasure"
                    onClick={() => openModule('treasure', 'setup')}
                    className="feature-pop-sm inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-violet-700"
                  >
                    <Settings className="h-4 w-4 shrink-0" />
                    <span>Atur</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openModule('treasure', 'play')}
                    className="feature-pop-sm inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-purple-300 bg-white/85 px-3 py-2 text-sm font-bold text-purple-700 transition hover:bg-white"
                  >
                    <Play className="h-4 w-4 shrink-0" />
                    <span>Uji</span>
                  </button>
                </div>
              </div>

              {/* 5. Spin Game */}
              <button
                type="button"
                data-tutorial-id="tutorial-home-feat-spin"
                onClick={openSpinMode}
                className="feature-pop group flex flex-col justify-between rounded-2xl border border-indigo-300/80 bg-gradient-to-br from-indigo-50 via-blue-50/95 to-sky-100/85 p-5 text-left shadow-sm hover:border-indigo-400"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm">
                      <Disc3 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Spin Game
                      </h2>
                      <p className="font-mono text-xs font-bold text-indigo-700 tabular-nums truncate">
                        {appData.spinList.length} Item
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Isi daftar nama siswa atau kelompok dan putar roda undian kelas secara acak.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm font-bold text-indigo-700">
                  <span>Putar Roda</span>
                  <ArrowRight className="feature-pop-arrow h-4 w-4" />
                </div>
              </button>

              {/* 6. Geometri 3D */}
              <button
                type="button"
                data-tutorial-id="tutorial-home-feat-3d"
                onClick={() => open3DMode()}
                className="feature-pop group flex flex-col justify-between rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50 via-yellow-50/90 to-orange-100/85 p-5 text-left shadow-sm hover:border-amber-400"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
                      <Box className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight truncate">
                        Geometri 3D
                      </h2>
                      <p className="font-mono text-xs font-bold text-amber-800 tabular-nums truncate">
                        4 Bangun 3D
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
                    Presentasikan jaring, transparansi, dan sisi bangun ruang sisi datar secara 3D.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm font-bold text-amber-800">
                  <span>Buka 3D</span>
                  <ArrowRight className="feature-pop-arrow h-4 w-4" />
                </div>
              </button>
            </section>
          </div>
        )}

        {/* Subviews */}
        {role !== 'select' && (view === 'list-setup' || view === 'list-play') && (
          <FolderBrowser
            system={activeSystem}
            mode={isTeacher && view === 'list-setup' ? 'setup' : 'play'}
            canManage={isTeacher}
            folders={activeViewData.folders}
            treasureFolders={activeViewData.treasureFolders}
            adventureFolders={activeViewData.adventureFolders}
            materialFolders={activeViewData.materialFolders}
            onOpenFolder={handleOpenFolder}
            onCreateFolder={handleCreateFolder}
            onRenameFolder={handleRenameFolder}
            onDuplicateFolder={isTeacher ? handleDuplicateFolder : undefined}
            onDeleteFolder={handleDeleteFolder}
            onSaveQuizConfig={handleSaveQuizConfig}
            onSaveTreasureConfig={handleSaveTreasureConfig}
            onSaveAdventureConfig={handleSaveAdventureConfig}
            onShowAlert={showAlert}
            onLoadSample={isTeacher ? handleLoadSample : undefined}
            onStartTutorial={
              (isTeacher && view === 'list-setup') ||
              (isStudent && view === 'list-play')
                ? startFeatureTutorialForCurrentContext
                : undefined
            }
            tutorialStage={
              featureTutorial &&
              featureTutorial.scope.kind === 'folder' &&
              featureTutorial.scope.system === activeSystem &&
              ((featureTutorial.role === 'teacher' && view === 'list-setup') ||
                (featureTutorial.role === 'student' && view === 'list-play'))
                ? activeTutorialStep?.fbStage ?? null
                : null
            }
            tutorialFolderName={
              featureTutorial?.scope.kind === 'folder'
                ? featureTutorial.scope.targetFolder
                : undefined
            }
            onTutorialAction={handleTutorialAction}
          />
        )}

        {isTeacher && view === 'setup-edit-run' && appData.folders[activeFolder] && (
          <QuizSetup
            folderName={activeFolder}
            folder={appData.folders[activeFolder]}
            onUpdateFolder={handleUpdateQuizFolder}
            onDone={() => setView('list-setup')}
          />
        )}

        {role !== 'select' &&
          view === 'play-run' &&
          activeViewData.folders[activeFolder] && (
            <QuizPlayer
              folderName={activeFolder}
              folder={activeViewData.folders[activeFolder]}
              onUpdateConfig={
                isTeacher
                  ? (nextCfg) => handleSaveQuizConfig(activeFolder, nextCfg)
                  : undefined
              }
              onExit={() => setView('list-play')}
            />
          )}

        {isTeacher &&
          view === 'treasure-edit-run' &&
          appData.treasureFolders[activeFolder] && (
            <TreasureSetup
              folderName={activeFolder}
              folder={appData.treasureFolders[activeFolder]}
              onUpdateFolder={handleUpdateTreasureFolder}
              onDone={() => setView('list-setup')}
            />
          )}

        {role !== 'select' &&
          view === 'treasure-play-run' &&
          activeViewData.treasureFolders[activeFolder] && (
            <TreasurePlayer
              folderName={activeFolder}
              folder={activeViewData.treasureFolders[activeFolder]}
              onUpdateConfig={
                isTeacher
                  ? (nextCfg) => handleSaveTreasureConfig(activeFolder, nextCfg)
                  : undefined
              }
              onExit={() => setView('list-play')}
            />
          )}

        {isTeacher &&
          view === 'adventure-edit-run' &&
          appData.adventureFolders[activeFolder] && (
            <AdventureSetup
              folderName={activeFolder}
              folder={appData.adventureFolders[activeFolder]}
              spinList={appData.spinList}
              tutorialTab={
                featureTutorial?.role === 'teacher' &&
                featureTutorial.scope.kind === 'folder' &&
                featureTutorial.scope.system === 'adventure'
                  ? activeTutorialStep?.adventureTab ?? null
                  : null
              }
              onUpdateFolder={handleUpdateAdventureFolder}
              onDone={() => setView('list-setup')}
              onTestPlay={() => {
                runModeTransition(
                  {
                    title: activeFolder || 'Peta Petualangan',
                    subtitle: 'Uji Coba Peta Petualangan',
                    accent: 'adventure',
                    roleVariant: 'teacher',
                    durationMs: 2000,
                    variant: 'split-gate',
                  },
                  () => {
                    setAdventureTestReturn(true);
                    setView('adventure-play-run');
                  }
                );
              }}
            />
          )}

        {role !== 'select' &&
          view === 'adventure-play-run' &&
          activeViewData.adventureFolders[activeFolder] && (
            <AdventurePlayer
              folderName={activeFolder}
              folder={activeViewData.adventureFolders[activeFolder]}
              canQuickConfig={isTeacher}
              exitLabel={
                isTeacher && adventureTestReturn
                  ? 'Kembali ke Editor'
                  : 'Keluar'
              }
              onUpdateConfig={
                isTeacher
                  ? (nextCfg) => handleSaveAdventureConfig(activeFolder, nextCfg)
                  : undefined
              }
              onExit={() => {
                if (isTeacher && adventureTestReturn) {
                  setAdventureTestReturn(false);
                  setView('adventure-edit-run');
                } else {
                  setView('list-play');
                }
              }}
            />
          )}

        {role !== 'select' && view === 'spin' && (
          <SpinWheelView
            canEdit={true}
            spinList={activeViewData.spinList}
            historyList={activeViewData.historyList}
            onStartTutorial={startFeatureTutorialForCurrentContext}
            onUpdateSpinList={(list) => {
              if (isStudentPreview) {
                setPreviewData((prev) => ({
                  ...(prev ?? cloneAppData(appData)),
                  spinList: list,
                }));
              } else {
                setAppData((prev) => ({ ...prev, spinList: list }));
              }
            }}
            onRecordWinner={(winnerIdx, winnerName) => {
              const applyWinner = (prev: AppData): AppData => ({
                ...prev,
                historyList: [...prev.historyList, winnerName],
                spinList: prev.spinList.filter((_, idx) => idx !== winnerIdx),
              });
              if (isStudentPreview) {
                setPreviewData((prev) => applyWinner(prev ?? cloneAppData(appData)));
              } else {
                setAppData(applyWinner);
              }
            }}
            onClearSpinList={() => {
              if (isStudentPreview) {
                setPreviewData((prev) => ({
                  ...(prev ?? cloneAppData(appData)),
                  spinList: [],
                }));
              } else {
                setAppData((prev) => ({ ...prev, spinList: [] }));
              }
            }}
            onClearHistory={() => {
              if (isStudentPreview) {
                setPreviewData((prev) => ({
                  ...(prev ?? cloneAppData(appData)),
                  historyList: [],
                }));
              } else {
                setAppData((prev) => ({ ...prev, historyList: [] }));
              }
            }}
          />
        )}

        {role !== 'select' &&
          view === 'materials' &&
          activeViewData.materialFolders[activeFolder] && (
            <MaterialsHub
              key={activeFolder}
              folderName={activeFolder}
              canEdit={isTeacher}
              materials={
                activeViewData.materialFolders[activeFolder].items.length > 0
                  ? activeViewData.materialFolders[activeFolder].items
                  : [createEmptyMaterial()]
              }
              initialEditMode={materialEditMode}
              initialTopicId={activeMaterialTopicId}
              onUpdateMaterials={handleUpdateMaterials}
              onOpen3D={(shape, topicId) => {
                open3DMode(shape, topicId ?? '');
              }}
            />
          )}

        {role !== 'select' && view === '3d-viewer' && (
          <Geometry3DView
            initialShape={active3DShape}
            onStartTutorial={startFeatureTutorialForCurrentContext}
            onReturnToMaterials={canReturnToMaterials ? goBack : undefined}
            tutorialForceExpandDock={Boolean(
              activeTutorialStep?.targetId === 'tutorial-3d-dock'
            )}
          />
        )}
      </main>

      {/* Teacher Floating Mini Spin Wheel ONLY inside question views of Kuis Interaktif & Harta Karun */}
      {isTeacher &&
        ((view === 'play-run' && Boolean(appData.folders[activeFolder])) ||
          (view === 'treasure-play-run' &&
            Boolean(appData.treasureFolders[activeFolder]))) && (
          <FloatingSpinWheel
            spinList={appData.spinList}
            historyList={appData.historyList}
            onUpdateSpinList={(list) =>
              setAppData((prev) => ({ ...prev, spinList: list }))
            }
            onRecordWinner={(winnerIdx, winnerName) =>
              setAppData((prev) => ({
                ...prev,
                historyList: [...prev.historyList, winnerName],
                spinList: prev.spinList.filter((_, idx) => idx !== winnerIdx),
              }))
            }
            onClearSpinList={() =>
              setAppData((prev) => ({ ...prev, spinList: [] }))
            }
            onClearHistory={() =>
              setAppData((prev) => ({ ...prev, historyList: [] }))
            }
          />
        )}

      <TeacherPasswordModal
        open={passwordModalOpen}
        expectedPassword={appData.teacherPassword}
        onSuccess={handleTeacherVerified}
        onCancel={() => {
          setPasswordModalOpen(false);
          setPendingGuidedTeacher(false);
        }}
      />

      <ChangePasswordModal
        open={changePassOpen}
        currentPassword={appData.teacherPassword}
        onSavePassword={(newPass) => {
          setAppData((prev) => ({ ...prev, teacherPassword: newPass }));
          setChangePassOpen(false);
          showAlert('Berhasil', 'Sandi guru berhasil diperbarui.');
        }}
        onCancel={() => setChangePassOpen(false)}
      />

      <BackupStorageModal
        open={backupModalState.open}
        initialView={backupModalState.initialView}
        appData={appData}
        onRestoreAppData={async (restoredData, fileName, summary) => {
          skipNextSaveRef.current = true;
          setAppData(restoredData);
          const saveRes = await saveAppData(restoredData);
          setBackupModalState({ open: false, initialView: 'restore' });
          if (saveRes.ok) {
            lastStorageErrRef.current = '';
            const parts: string[] = [];
            if (summary.addedCount > 0) parts.push(`${summary.addedCount} folder baru ditambahkan`);
            if (summary.updatedCount > 0) parts.push(`${summary.updatedCount} folder ditimpa`);
            if (summary.copiedCount > 0) parts.push(`${summary.copiedCount} folder disimpan sebagai salinan baru`);
            if (summary.skippedCount > 0) parts.push(`${summary.skippedCount} folder dilewati`);
            const detail =
              parts.length > 0
                ? `${parts.join(', ')} dari "${fileName}" dan disimpan permanen di perangkat ini.`
                : `Data dari "${fileName}" telah berhasil dimuat dan disimpan permanen di perangkat ini.`;
            showAlert(
              summary.isPartial ? 'Pemulihan Gabungan Berhasil' : 'Pemulihan Berhasil',
              detail
            );
          } else {
            lastStorageErrRef.current = saveRes.errorMessage || '';
            showAlert(
              'Pemulihan Gagal Disimpan Permanen',
              `Data dari "${fileName}" hanya tampil sementara di layar dan belum tersimpan permanen. ${saveRes.errorMessage || 'Coba kurangi ukuran gambar atau bebaskan ruang penyimpanan perangkat.'}`
            );
          }
        }}
        onClose={() => setBackupModalState({ open: false, initialView: 'backup' })}
      />

      <AlertDialog
        open={alertState.open}
        title={alertState.title}
        message={alertState.message}
        onClose={() => setAlertState({ open: false, title: '', message: '' })}
      />

      <GeometryTransitionOverlay
        transition={modeTransition}
        onSkip={skipModeTransition}
      />

      {(() => {
        const isRoleChooseStep =
          !featureTutorial &&
          guidedTour?.phase === 'role-select' &&
          activeTutorialStep?.id === 'role-choose';
        const tourChoiceButtons: TutorialChoiceButton[] | undefined = isRoleChooseStep
          ? [
              {
                label: 'Pilih Mode Siswa',
                tone: 'emerald',
                onClick: () => selectRoleFromTour('student'),
              },
              {
                label: 'Pilih Mode Guru',
                tone: 'orange',
                onClick: () => selectRoleFromTour('teacher'),
              },
            ]
          : undefined;
        const avatarIsTeacher = featureTutorial
          ? featureTutorial.role === 'teacher'
          : guidedTour?.phase === 'role-select'
            ? activeTutorialStep?.id !== 'role-student'
            : guidedTour?.role === 'teacher';
        const canGoPrev = featureTutorial
          ? featureTutorial.stepIndex > 0 ||
            Boolean(guidedTour && guidedTour.phase === 'in-feature')
          : guidedTour?.phase === 'role-select'
            ? guidedTour.roleStepIndex > 0
            : guidedTour?.phase === 'feature-prompt-btn';

        return (
          <TeacherTutorialOverlay
            open={Boolean(
              activeTutorialStep && !passwordModalOpen && !alertState.open
            )}
            stepNumber={activeTutorialStepIdx + 1}
            totalSteps={activeTutorialStepsList.length}
            targetId={activeTutorialStep?.targetId ?? null}
            allowSpotlightInteraction={Boolean(
              activeTutorialStep?.allowSpotlightInteraction
            )}
            allowModalPassthrough={Boolean(
              activeTutorialStep?.allowModalPassthrough
            )}
            isTeacherAvatar={avatarIsTeacher}
            celebrationBanner={Boolean(activeTutorialStep?.celebrationBanner)}
            kicker={activeTutorialStep?.kicker ?? ''}
            title={activeTutorialStep?.title ?? ''}
            description={activeTutorialStep?.description ?? ''}
            bullets={activeTutorialStep?.bullets}
            featureOverview={activeTutorialStep?.featureOverview}
            nextLabel={activeTutorialStep?.nextLabel ?? 'Lanjutkan'}
            choiceButtons={tourChoiceButtons}
            canPrev={canGoPrev}
            onPrev={handleTutorialPrev}
            onNext={handleTutorialNext}
            onClose={closeAllTutorials}
          />
        );
      })()}
    </div>
  );
}
