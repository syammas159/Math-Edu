import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Flag,
  GripHorizontal,
  HelpCircle,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  AdventureConfig,
  AdventureFolder,
  AdventureQuestion,
  AdventureTheme,
  buildDefaultSpecialTiles,
  DEFAULT_ADVENTURE_CONFIG,
  SpecialTileRule,
} from '../types/ludoEdu';
import { MathText } from './MathText';
import {
  playSoundTone,
  startBackgroundMusic,
  stopBackgroundMusic,
} from '../utils/soundFx';
import mapBgPulau from '../assets/images/map_bg_pulau_1794977501093.jpg';
import mapBgHutan from '../assets/images/map_bg_hutan_1794977500222.jpg';
import mapBgAngkasa from '../assets/images/map_bg_angkasa_1794977502527.jpg';
import mapBgKerajaan from '../assets/images/map_bg_kerajaan_1794977503876.jpg';

interface AdventurePlayerProps {
  folderName: string;
  folder: AdventureFolder;
  canQuickConfig?: boolean;
  exitLabel?: string;
  onUpdateConfig?: (nextCfg: AdventureConfig) => void;
  onExit: () => void;
}

interface ParticipantState {
  id: number;
  name: string;
  colorHex: string;
  darkHex: string;
  bgClass: string;
  position: number;
  score: number;
  correctCount: number;
  finished: boolean;
  finishOrder: number | null;
}

type TileKind = 'start' | 'normal' | 'boost' | 'bonus' | 'trap' | 'finish';

interface BoardNode {
  index: number;
  kind: TileKind;
  specialValue: number;
  xPercent: number;
  yPercent: number;
}

const PAWN_PALETTE = [
  { hex: '#EF4444', dark: '#B91C1C', bg: 'bg-rose-500' },
  { hex: '#0284C7', dark: '#0369A1', bg: 'bg-sky-600' },
  { hex: '#10B981', dark: '#047857', bg: 'bg-emerald-500' },
  { hex: '#F59E0B', dark: '#B45309', bg: 'bg-amber-500' },
  { hex: '#8B5CF6', dark: '#6D28D9', bg: 'bg-violet-600' },
  { hex: '#F97316', dark: '#C2410C', bg: 'bg-orange-500' },
];

const THEME_CONFIG: Record<
  AdventureTheme,
  {
    label: string;
    imageSrc: string;
    fallbackGradient: string;
    roadBorder: string;
    roadFill: string;
    roadDash: string;
  }
> = {
  pulau: {
    label: 'Pulau Tropis',
    imageSrc: mapBgPulau,
    fallbackGradient: 'bg-sky-100',
    roadBorder: '#B45309',
    roadFill: '#FEF3C7',
    roadDash: '#D97706',
  },
  hutan: {
    label: 'Hutan Rimba',
    imageSrc: mapBgHutan,
    fallbackGradient: 'bg-emerald-100',
    roadBorder: '#065F46',
    roadFill: '#FEF3C7',
    roadDash: '#D97706',
  },
  angkasa: {
    label: 'Luar Angkasa',
    imageSrc: mapBgAngkasa,
    fallbackGradient: 'bg-slate-900',
    roadBorder: '#1E40AF',
    roadFill: '#E0F2FE',
    roadDash: '#0284C7',
  },
  kerajaan: {
    label: 'Kastil Kerajaan',
    imageSrc: mapBgKerajaan,
    fallbackGradient: 'bg-amber-100',
    roadBorder: '#92400E',
    roadFill: '#FFFBEB',
    roadDash: '#D97706',
  },
};

const SCENIC_WAYPOINTS: { x: number; y: number }[] = [
  { x: 12, y: 84 },
  { x: 34, y: 88 },
  { x: 64, y: 85 },
  { x: 86, y: 74 },
  { x: 78, y: 58 },
  { x: 48, y: 57 },
  { x: 18, y: 55 },
  { x: 15, y: 37 },
  { x: 42, y: 31 },
  { x: 70, y: 27 },
  { x: 84, y: 16 },
];

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function buildWindingMap(
  boardSize: number,
  enableSpecialTiles: boolean,
  customRules?: SpecialTileRule[]
): { nodes: BoardNode[]; pathD: string } {
  const pts = SCENIC_WAYPOINTS;
  const dense: { x: number; y: number; dist: number }[] = [];
  const stepsPerSeg = 25;

  let accumDist = 0;
  for (let seg = 0; seg < pts.length - 1; seg++) {
    const p0 = pts[Math.max(0, seg - 1)];
    const p1 = pts[seg];
    const p2 = pts[seg + 1];
    const p3 = pts[Math.min(pts.length - 1, seg + 2)];

    for (let s = 0; s < stepsPerSeg; s++) {
      const t = s / stepsPerSeg;
      const x = catmullRom(p0.x, p1.x, p2.x, p3.x, t);
      const y = catmullRom(p0.y, p1.y, p2.y, p3.y, t);
      if (dense.length > 0) {
        const prev = dense[dense.length - 1];
        accumDist += Math.hypot(x - prev.x, y - prev.y);
      }
      dense.push({ x, y, dist: accumDist });
    }
  }
  const lastPt = pts[pts.length - 1];
  const prevLast = dense[dense.length - 1];
  accumDist += Math.hypot(lastPt.x - prevLast.x, lastPt.y - prevLast.y);
  dense.push({ x: lastPt.x, y: lastPt.y, dist: accumDist });

  const pathD = dense
    .filter((_, idx) => idx % 2 === 0 || idx === dense.length - 1)
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
    .join(' ');

  const rulesSource = Array.isArray(customRules)
    ? customRules
    : buildDefaultSpecialTiles(boardSize);
  const ruleMap = new Map<number, SpecialTileRule>();
  if (enableSpecialTiles) {
    rulesSource.forEach((r) => {
      if (r.tileIndex >= 1 && r.tileIndex < boardSize) {
        ruleMap.set(r.tileIndex, r);
      }
    });
  }

  const nodes: BoardNode[] = [];
  for (let i = 0; i <= boardSize; i++) {
    const targetDist = (i / boardSize) * accumDist;
    let found = dense[0];
    for (let k = 1; k < dense.length; k++) {
      if (dense[k].dist >= targetDist) {
        const a = dense[k - 1];
        const b = dense[k];
        const span = b.dist - a.dist || 1;
        const frac = (targetDist - a.dist) / span;
        found = {
          x: a.x + (b.x - a.x) * frac,
          y: a.y + (b.y - a.y) * frac,
          dist: targetDist,
        };
        break;
      }
    }

    let kind: TileKind = 'normal';
    let specialValue = 0;

    if (i === 0) kind = 'start';
    else if (i === boardSize) kind = 'finish';
    else {
      const rule = ruleMap.get(i);
      if (rule) {
        kind = rule.type;
        specialValue = rule.value;
      }
    }

    nodes.push({
      index: i,
      kind,
      specialValue,
      xPercent: found.x,
      yPercent: found.y,
    });
  }

  return { nodes, pathD };
}

function playTone(
  enabled: boolean,
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainVal = 0.08
) {
  if (!enabled || typeof window === 'undefined') return;
  const scaledGain = Math.min(0.48, Math.max(0.28, gainVal * 4.8));
  playSoundTone(true, freq, durationSec, type, scaledGain);
}

const BoardPawnSvg: React.FC<{
  colorHex: string;
  darkHex: string;
  initial: string;
  isActive: boolean;
}> = ({ colorHex, darkHex, initial, isActive }) => (
  <svg
    viewBox="0 0 40 50"
    className="h-9 w-8 sm:h-11 sm:w-9"
    aria-hidden="true"
  >
    <ellipse cx="20" cy="44" rx="14" ry="4.5" fill={darkHex} />
    <ellipse
      cx="20"
      cy="42.5"
      rx="13"
      ry="4"
      fill={colorHex}
      stroke={isActive ? '#FEF3C7' : '#FFFFFF'}
      strokeWidth={isActive ? '2' : '1.5'}
    />
    <path
      d="M10 42 C11 31 14 23 15.5 19 L24.5 19 C26 23 29 31 30 42 Z"
      fill={colorHex}
      stroke="#FFFFFF"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <ellipse
      cx="20"
      cy="19"
      rx="6.5"
      ry="2.5"
      fill={darkHex}
      stroke="#FFFFFF"
      strokeWidth="1.2"
    />
    <circle
      cx="20"
      cy="11"
      r="8"
      fill={colorHex}
      stroke="#FFFFFF"
      strokeWidth="1.8"
    />
    <circle cx="17" cy="8.5" r="2.2" fill="#FFFFFF" opacity="0.5" />
    <text
      x="20"
      y="35"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="10"
      fontWeight="800"
      fontFamily="Segoe UI, system-ui, sans-serif"
    >
      {initial}
    </text>
  </svg>
);

const DICE_PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Target CSS 3D rotation so face N faces directly toward the viewer
const DICE_FACE_ROTATION: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(90deg) rotateY(0deg)',
  3: 'rotateX(0deg) rotateY(-90deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(-90deg) rotateY(0deg)',
  6: 'rotateX(0deg) rotateY(180deg)',
};

const DiceFaceGrid: React.FC<{ face: number }> = ({ face }) => {
  const pips = DICE_PIPS[face] || DICE_PIPS[1];
  return (
    <div className="grid h-full w-full grid-cols-3 grid-rows-3 gap-1.5 p-3">
      {Array.from({ length: 9 }).map((_, idx) => {
        const active = pips.includes(idx);
        return (
          <div key={idx} className="flex items-center justify-center">
            {active && (
              <span
                className={`block rounded-full ${
                  face === 1 ? 'h-4 w-4 bg-rose-600' : 'h-3 w-3 bg-slate-800'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

// Fixed 3D Cube Dice: pop animation is strictly outside `perspective`, so the inner cube's rotateX/rotateY is never overridden!
const Dice3DCube: React.FC<{ value: number; rolling: boolean }> = ({
  value,
  rolling,
}) => {
  const size = 96;
  const half = size / 2;

  const faceStyleBase: React.CSSProperties = {
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
  };

  const faceClass =
    'absolute inset-0 rounded-xl border-2 border-amber-500 bg-white shadow-md';

  return (
    <div className={rolling ? '' : 'animate-dice-pop'}>
      <div
        style={{ perspective: '700px' }}
        className="flex items-center justify-center"
      >
        <div
          className={rolling ? 'animate-dice-tumble' : ''}
          style={{
            width: `${size}px`,
            height: `${size}px`,
            transformStyle: 'preserve-3d',
            transition: rolling
              ? undefined
              : 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
            transform: rolling
              ? undefined
              : DICE_FACE_ROTATION[value] || DICE_FACE_ROTATION[1],
          }}
        >
          {/* 1: Front */}
          <div
            className={faceClass}
            style={{ ...faceStyleBase, transform: `translateZ(${half}px)` }}
          >
            <DiceFaceGrid face={1} />
          </div>
          {/* 6: Back */}
          <div
            className={faceClass}
            style={{
              ...faceStyleBase,
              transform: `rotateY(180deg) translateZ(${half}px)`,
            }}
          >
            <DiceFaceGrid face={6} />
          </div>
          {/* 3: Right */}
          <div
            className={faceClass}
            style={{
              ...faceStyleBase,
              transform: `rotateY(90deg) translateZ(${half}px)`,
            }}
          >
            <DiceFaceGrid face={3} />
          </div>
          {/* 4: Left */}
          <div
            className={faceClass}
            style={{
              ...faceStyleBase,
              transform: `rotateY(-90deg) translateZ(${half}px)`,
            }}
          >
            <DiceFaceGrid face={4} />
          </div>
          {/* 5: Top */}
          <div
            className={faceClass}
            style={{
              ...faceStyleBase,
              transform: `rotateX(90deg) translateZ(${half}px)`,
            }}
          >
            <DiceFaceGrid face={5} />
          </div>
          {/* 2: Bottom */}
          <div
            className={faceClass}
            style={{
              ...faceStyleBase,
              transform: `rotateX(-90deg) translateZ(${half}px)`,
            }}
          >
            <DiceFaceGrid face={2} />
          </div>
        </div>
      </div>
    </div>
  );
};

const MiniDiceFace: React.FC<{ value: number }> = ({ value }) => {
  const pips = DICE_PIPS[value] || DICE_PIPS[1];
  return (
    <div className="grid h-12 w-12 grid-cols-3 grid-rows-3 gap-0.5 rounded-xl border border-slate-300 bg-white p-1.5 shadow-sm">
      {Array.from({ length: 9 }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-center">
          {pips.includes(idx) && (
            <span
              className={`block rounded-full ${
                value === 1 ? 'h-2.5 w-2.5 bg-rose-600' : 'h-2 w-2 bg-slate-800'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
};

function buildParticipants(cfg: AdventureConfig): ParticipantState[] {
  const count =
    cfg.playMode === 'individual'
      ? Math.max(1, Math.min(4, cfg.participantCount || 2))
      : Math.max(2, Math.min(6, cfg.participantCount || 4));

  return Array.from({ length: count }, (_, idx) => {
    const fallbackName =
      cfg.playMode === 'individual' ? `Pemain ${idx + 1}` : `Kelompok ${idx + 1}`;
    const name = cfg.participantNames[idx]?.trim() || fallbackName;
    const palette = PAWN_PALETTE[idx % PAWN_PALETTE.length];
    return {
      id: idx,
      name,
      colorHex: palette.hex,
      darkHex: palette.dark,
      bgClass: palette.bg,
      position: 0,
      score: 0,
      correctCount: 0,
      finished: false,
      finishOrder: null,
    };
  });
}

const PAWN_SLOT_OFFSETS: { dx: number; dy: number }[] = [
  { dx: -12, dy: -6 },
  { dx: 12, dy: -6 },
  { dx: -12, dy: 8 },
  { dx: 12, dy: 8 },
  { dx: 0, dy: -14 },
  { dx: 0, dy: 14 },
];

function buildQuestionQueue(count: number, shuffle: boolean): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  if (shuffle) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }
  return arr;
}

export const AdventurePlayer: React.FC<AdventurePlayerProps> = ({
  folderName,
  folder,
  canQuickConfig = false,
  exitLabel = 'Keluar',
  onUpdateConfig,
  onExit,
}) => {
  const cfg: AdventureConfig = { ...DEFAULT_ADVENTURE_CONFIG, ...folder.config };

  const [participants, setParticipants] = useState<ParticipantState[]>(() =>
    buildParticipants(cfg)
  );
  const [turnIdx, setTurnIdx] = useState(0);
  const [phase, setPhase] = useState<
    | 'READY'
    | 'ROLLING'
    | 'DICE_RESULT'
    | 'MOVING'
    | 'QUESTION'
    | 'FEEDBACK'
    | 'VICTORY'
  >('READY');

  const [diceVal, setDiceVal] = useState(1);
  const [hopCount, setHopCount] = useState(0);
  const [movingPlayerId, setMovingPlayerId] = useState<number | null>(null);
  const [mapImgFailed, setMapImgFailed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [soundOn, setSoundOn] = useState(cfg.soundEnabled);

  useEffect(() => {
    setSoundOn(cfg.soundEnabled);
  }, [cfg.soundEnabled]);

  useEffect(() => {
    const owner = 'adventure-player';
    if (soundOn) {
      startBackgroundMusic(owner, 'adventure');
    } else {
      stopBackgroundMusic(owner);
    }
    return () => stopBackgroundMusic(owner);
  }, [soundOn]);
  const [eventBanner, setEventBanner] = useState<string>(
    'Siap bertualang! Lempar dadu untuk melangkahkan pionmu.'
  );
  const [logs, setLogs] = useState<string[]>([]);

  const initialQueue = useMemo(
    () => buildQuestionQueue(folder.questions.length, cfg.shuffleQuestions),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [folderName, folder.questions.length]
  );
  const [questionQueue, setQuestionQueue] = useState<number[]>(initialQueue);
  const questionQueueRef = useRef<number[]>(initialQueue);
  const [solvedCount, setSolvedCount] = useState(0);
  const [activeQuestionOrigIdx, setActiveQuestionOrigIdx] = useState<number | null>(
    null
  );
  const [activeQuestion, setActiveQuestion] = useState<AdventureQuestion | null>(
    null
  );
  const [shortInput, setShortInput] = useState('');
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);
  const [timeLeft, setTimeLeft] = useState(cfg.timerSeconds);
  const [quickEditOpen, setQuickEditOpen] = useState(false);

  const [dockPos, setDockPos] = useState<{ x: number; y: number } | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isDraggingDock, setIsDraggingDock] = useState(false);

  const arenaContainerRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const dockCardRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  useEffect(() => {
    setMapImgFailed(false);
  }, [cfg.theme]);

  useEffect(() => {
    questionQueueRef.current = initialQueue;
    setQuestionQueue(initialQueue);
    setSolvedCount(0);
    setActiveQuestionOrigIdx(null);
  }, [initialQueue]);

  const ownedFullscreenRef = useRef(false);

  useEffect(() => {
    const onFsChange = () => {
      if (document.fullscreenElement !== arenaContainerRef.current) {
        ownedFullscreenRef.current = false;
      }
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
        setDockPos(null);
        setDockCollapsed(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (
        ownedFullscreenRef.current &&
        document.fullscreenElement === arenaContainerRef.current
      ) {
        ownedFullscreenRef.current = false;
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    let rotTimer = 0;
    const clampDockToBounds = () => {
      if (!dockPos || !mapContainerRef.current || !dockCardRef.current) return;
      const mapRect = mapContainerRef.current.getBoundingClientRect();
      const cardRect = dockCardRef.current.getBoundingClientRect();
      const maxX = Math.max(8, mapRect.width - cardRect.width - 8);
      const maxY = Math.max(8, mapRect.height - cardRect.height - 8);
      setDockPos((prev) =>
        prev
          ? {
              x: Math.max(8, Math.min(maxX, prev.x)),
              y: Math.max(8, Math.min(maxY, prev.y)),
            }
          : null
      );
    };
    const onOrientation = () => {
      clampDockToBounds();
      clearTimeout(rotTimer);
      rotTimer = window.setTimeout(clampDockToBounds, 140);
    };
    window.addEventListener('resize', clampDockToBounds);
    window.addEventListener('orientationchange', onOrientation);
    window.visualViewport?.addEventListener('resize', clampDockToBounds);
    clampDockToBounds();
    return () => {
      clearTimeout(rotTimer);
      window.removeEventListener('resize', clampDockToBounds);
      window.removeEventListener('orientationchange', onOrientation);
      window.visualViewport?.removeEventListener('resize', clampDockToBounds);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFullscreen, dockCollapsed]);

  const handleDockPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const mapEl = mapContainerRef.current;
    const cardEl = dockCardRef.current;
    if (!mapEl || !cardEl) return;

    const mapRect = mapEl.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();
    const currentX = dockPos ? dockPos.x : cardRect.left - mapRect.left;
    const currentY = dockPos ? dockPos.y : cardRect.top - mapRect.top;

    dragOriginRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: currentX,
      startY: currentY,
    };
    setIsDraggingDock(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDockPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      !dragOriginRef.current ||
      !mapContainerRef.current ||
      !dockCardRef.current
    ) {
      return;
    }
    const mapRect = mapContainerRef.current.getBoundingClientRect();
    const cardRect = dockCardRef.current.getBoundingClientRect();
    const dx = e.clientX - dragOriginRef.current.pointerX;
    const dy = e.clientY - dragOriginRef.current.pointerY;

    const maxX = Math.max(8, mapRect.width - cardRect.width - 8);
    const maxY = Math.max(8, mapRect.height - cardRect.height - 8);

    const nextX = Math.max(
      8,
      Math.min(maxX, dragOriginRef.current.startX + dx)
    );
    const nextY = Math.max(
      8,
      Math.min(maxY, dragOriginRef.current.startY + dy)
    );
    setDockPos({ x: nextX, y: nextY });
  };

  const handleDockPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragOriginRef.current) {
      dragOriginRef.current = null;
      setIsDraggingDock(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const toggleFullscreen = async () => {
    if (!isFullscreen) {
      setDockPos(null);
      setDockCollapsed(false);
      setIsFullscreen(true);
      try {
        if (
          arenaContainerRef.current?.requestFullscreen &&
          !document.fullscreenElement
        ) {
          await arenaContainerRef.current.requestFullscreen();
          ownedFullscreenRef.current =
            document.fullscreenElement === arenaContainerRef.current;
        }
      } catch {
        // Fallback CSS full-viewport overlay remains active if iframe restricts native fullscreen
      }
    } else {
      setIsFullscreen(false);
      setDockPos(null);
      setDockCollapsed(false);
      try {
        if (
          ownedFullscreenRef.current &&
          document.fullscreenElement === arenaContainerRef.current
        ) {
          ownedFullscreenRef.current = false;
          await document.exitFullscreen();
        }
      } catch {
        // Ignore exit error
      }
    }
  };

  const { nodes: boardNodes, pathD } = useMemo(
    () =>
      buildWindingMap(
        cfg.boardSize,
        cfg.enableSpecialTiles,
        cfg.specialTiles
      ),
    [cfg.boardSize, cfg.enableSpecialTiles, cfg.specialTiles]
  );

  useEffect(() => {
    if (phase !== 'QUESTION' || !cfg.timerEnabled) return;
    if (timeLeft <= 0) {
      handleSubmitAnswer('__TIMEOUT__', true);
      return;
    }
    const t = window.setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timeLeft, cfg.timerEnabled]);

  const themeStyle = THEME_CONFIG[cfg.theme] ?? THEME_CONFIG.pulau;
  const activePlayer = participants[turnIdx] ?? participants[0];

  const appendLog = (msg: string) => {
    setLogs((prev) => [msg, ...prev].slice(0, 6));
  };

  const handleResetGame = (nextCfg: AdventureConfig = cfg) => {
    clearAllTimers();
    const freshQueue = buildQuestionQueue(
      folder.questions.length,
      nextCfg.shuffleQuestions
    );
    questionQueueRef.current = freshQueue;
    setQuestionQueue(freshQueue);
    setSolvedCount(0);
    setActiveQuestionOrigIdx(null);

    setParticipants(buildParticipants(nextCfg));
    setTurnIdx(0);
    setPhase('READY');
    setDiceVal(1);
    setHopCount(0);
    setMovingPlayerId(null);
    setActiveQuestion(null);
    setFeedback(null);
    setShortInput('');
    setLogs([]);
    setEventBanner('Permainan baru dimulai! Ayo capai puncak Finish.');
  };

  const advanceTurn = (updatedParticipants: ParticipantState[]) => {
    setMovingPlayerId(null);
    const unfinished = updatedParticipants.filter((p) => !p.finished);

    // Tunggu hingga SEMUA pemain/kelompok mencapai garis finish
    if (unfinished.length === 0) {
      playTone(true, 523.25, 0.14, 'triangle');
      setTimeout(() => playTone(true, 659.25, 0.14, 'triangle'), 130);
      setTimeout(() => playTone(true, 783.99, 0.25, 'triangle'), 260);
      setPhase('VICTORY');
      return;
    }

    let nextIdx = (turnIdx + 1) % updatedParticipants.length;
    let guard = 0;
    while (updatedParticipants[nextIdx].finished && guard < updatedParticipants.length) {
      nextIdx = (nextIdx + 1) % updatedParticipants.length;
      guard++;
    }
    setTurnIdx(nextIdx);
    setPhase('READY');
  };

  const openQuestionForTurn = (currentList: ParticipantState[] = participants) => {
    setMovingPlayerId(null);
    if (folder.questions.length === 0) {
      setEventBanner('Belum ada soal di peta ini. Guru dapat menambahkan soal di Setting.');
      advanceTurn(currentList);
      return;
    }

    const queue = questionQueueRef.current;
    if (queue.length === 0) {
      if (cfg.moveMethod === 'sequential') {
        setEventBanner('Semua soal telah terjawab benar! Petualangan selesai.');
        setPhase('VICTORY');
      } else {
        const msg =
          'Semua soal sudah terjawab benar! Lanjutkan lempar dadu menuju garis Finish.';
        setEventBanner(msg);
        appendLog(msg);
        advanceTurn(currentList);
      }
      return;
    }

    const chosenOrigIdx = queue[0];
    const q = folder.questions[chosenOrigIdx];
    setActiveQuestionOrigIdx(chosenOrigIdx);
    setActiveQuestion(q);
    setShortInput('');
    setTimeLeft(cfg.timerSeconds);
    setPhase('QUESTION');
  };

  const applyLandingAndProceed = (
    targetPos: number,
    currentList: ParticipantState[]
  ) => {
    const tile = boardNodes[targetPos];
    let finalPos = targetPos;
    let bonusPts = 0;
    let note = '';

    if (tile?.kind === 'boost') {
      const jump = tile.specialValue || 2;
      finalPos = Math.min(cfg.boardSize, targetPos + jump);
      bonusPts = 5;
      note = `${activePlayer.name} menemukan Jalan Pintas! Pion melompat +${jump} petak (+5 poin).`;
      playTone(true, 660, 0.15, 'triangle');
    } else if (tile?.kind === 'bonus') {
      const pts = tile.specialValue || 15;
      bonusPts = pts;
      note = `${activePlayer.name} meraih Bintang Bonus! +${pts} poin langsung.`;
      playTone(true, 784, 0.18, 'sine');
    } else if (tile?.kind === 'trap') {
      const back = tile.specialValue || 2;
      finalPos = Math.max(0, targetPos - back);
      note = `${activePlayer.name} terkena Rintangan! Pion mundur ${back} petak.`;
      playTone(true, 220, 0.22, 'sawtooth');
    }

    if (finalPos !== targetPos) {
      setHopCount((h) => h + 1);
    }

    const finishedNow = finalPos >= cfg.boardSize;
    const finishedCount = currentList.filter((p) => p.finished).length;
    const nextList = currentList.map((p, idx) =>
      idx === turnIdx
        ? {
            ...p,
            position: finalPos,
            score: p.score + bonusPts + (finishedNow ? 25 : 0),
            finished: finishedNow,
            finishOrder: finishedNow ? finishedCount + 1 : p.finishOrder,
          }
        : p
    );

    setParticipants(nextList);

    if (note) {
      setEventBanner(note);
      appendLog(note);
    }

    if (finishedNow) {
      const remainingCount = nextList.filter((p) => !p.finished).length;
      const rankFinished =
        nextList[turnIdx]?.finishOrder ?? finishedCount + 1;
      const finMsg =
        remainingCount > 0
          ? `${activePlayer.name} mencapai Finish (#${rankFinished})! (+25 Bonus). Menunggu ${remainingCount} peserta lain sampai Finish.`
          : `${activePlayer.name} mencapai Finish (#${rankFinished})! Semua peserta telah mencapai Garis Finish!`;
      setEventBanner(finMsg);
      appendLog(finMsg);
      const t = window.setTimeout(() => advanceTurn(nextList), 950);
      timersRef.current.push(t);
      return;
    }

    const t = window.setTimeout(() => {
      openQuestionForTurn(nextList);
    }, note ? 780 : 320);
    timersRef.current.push(t);
  };

  const startPawnHopSequence = (stepsToRoll: number) => {
    setPhase('MOVING');
    setMovingPlayerId(activePlayer.id);
    const startPos = activePlayer.position;
    const targetPos = Math.min(cfg.boardSize, startPos + stepsToRoll);
    const steps = targetPos - startPos;

    if (steps <= 0) {
      applyLandingAndProceed(targetPos, participants);
      return;
    }

    let currentStep = 0;
    const stepForward = () => {
      currentStep++;
      const nextPos = startPos + currentStep;
      setHopCount((h) => h + 1);
      playTone(true, 460 + currentStep * 45, 0.09, 'sine', 0.08);

      const updated = participants.map((p, idx) =>
        idx === turnIdx ? { ...p, position: nextPos } : p
      );
      setParticipants(updated);

      if (currentStep < steps) {
        const t = window.setTimeout(stepForward, 300);
        timersRef.current.push(t);
      } else {
        const t = window.setTimeout(
          () => applyLandingAndProceed(targetPos, updated),
          320
        );
        timersRef.current.push(t);
      }
    };

    const t = window.setTimeout(stepForward, 150);
    timersRef.current.push(t);
  };

  const handleRollDice = () => {
    if (phase !== 'READY' || !activePlayer) return;

    if (cfg.moveMethod === 'sequential') {
      setEventBanner(
        `${activePlayer.name} mengambil tantangan untuk melompat ke petak berikutnya!`
      );
      openQuestionForTurn(participants);
      return;
    }

    setPhase('ROLLING');
    const finalRoll = Math.floor(Math.random() * 6) + 1;
    let ticks = 0;

    const rollTick = () => {
      ticks++;
      playTone(true, 320 + ticks * 25, 0.05, 'square', 0.04);

      if (ticks < 10) {
        const t = window.setTimeout(rollTick, 85);
        timersRef.current.push(t);
      } else {
        setDiceVal(finalRoll);
        setPhase('DICE_RESULT');
        playTone(true, 660, 0.14, 'triangle', 0.09);

        const msg = `${activePlayer.name} mendapat dadu angka ${finalRoll}!`;
        setEventBanner(msg);
        appendLog(msg);

        const t = window.setTimeout(() => {
          startPawnHopSequence(finalRoll);
        }, 900);
        timersRef.current.push(t);
      }
    };

    rollTick();
  };

  const handleSubmitAnswer = (given: string, isTimeout = false) => {
    if (phase !== 'QUESTION' || !activeQuestion) return;

    const normGiven = given.trim().toLowerCase();
    const normCorrect = activeQuestion.benar.trim().toLowerCase();
    const isCorrect = !isTimeout && normGiven !== '' && normGiven === normCorrect;

    const earnedPoints = isCorrect
      ? activeQuestion.poin || cfg.pointsPerCorrect
      : 0;

    let nextPos = activePlayer.position;
    let nextScore = activePlayer.score + earnedPoints;
    let feedbackMsg = '';

    if (isCorrect) {
      playTone(true, 587.33, 0.12, 'triangle', 0.09);
      setTimeout(() => playTone(true, 880, 0.2, 'triangle', 0.09), 110);

      if (cfg.moveMethod === 'sequential') {
        nextPos = Math.min(cfg.boardSize, activePlayer.position + 1);
        setMovingPlayerId(activePlayer.id);
        setHopCount((h) => h + 1);
        const landedTile = boardNodes[nextPos];
        if (landedTile?.kind === 'boost') {
          const jump = landedTile.specialValue || 2;
          nextPos = Math.min(cfg.boardSize, nextPos + jump);
          nextScore += 5;
          feedbackMsg = `Benar! Pion melompat ke Jalan Pintas (+${jump} petak) & total +${earnedPoints + 5} poin.`;
        } else if (landedTile?.kind === 'bonus') {
          const pts = landedTile.specialValue || 15;
          nextScore += pts;
          feedbackMsg = `Benar! Pion maju & dapat Bintang Bonus (+${pts} poin)!`;
        } else {
          feedbackMsg = `Hebat! Jawaban benar, pion ${activePlayer.name} melompat ke Petak ${nextPos} (+${earnedPoints} poin).`;
        }
      } else {
        feedbackMsg = `Tepat sekali! ${activePlayer.name} memperoleh +${earnedPoints} poin.`;
      }
    } else {
      playTone(true, 200, 0.22, 'sawtooth', 0.07);
      if (cfg.wrongPenalty === 'back1' && cfg.moveMethod === 'dice') {
        nextPos = Math.max(0, activePlayer.position - 1);
        setMovingPlayerId(activePlayer.id);
        setHopCount((h) => h + 1);
        feedbackMsg = isTimeout
          ? `Waktu habis! Pion mundur 1 petak ke Petak ${nextPos}.`
          : `Kurang tepat! Pion mundur 1 petak ke Petak ${nextPos}.`;
      } else if (cfg.wrongPenalty === 'minus_points') {
        nextScore = Math.max(0, activePlayer.score - 5);
        feedbackMsg = isTimeout
          ? 'Waktu habis! Poin dikurangi 5.'
          : 'Kurang tepat! Poin dikurangi 5.';
      } else {
        feedbackMsg = isTimeout
          ? 'Waktu habis! Tidak ada tambahan poin pada giliran ini.'
          : 'Kurang tepat! Tetap semangat di giliran berikutnya.';
      }
    }

    const finishedNow = nextPos >= cfg.boardSize;
    const finishedCount = participants.filter((p) => p.finished).length;
    const nextList = participants.map((p, idx) =>
      idx === turnIdx
        ? {
            ...p,
            position: nextPos,
            score: nextScore + (finishedNow && !p.finished ? 25 : 0),
            correctCount: p.correctCount + (isCorrect ? 1 : 0),
            finished: finishedNow || p.finished,
            finishOrder:
              finishedNow && !p.finished ? finishedCount + 1 : p.finishOrder,
          }
        : p
    );

    if (activeQuestionOrigIdx !== null) {
      const remainingOthers = questionQueueRef.current.filter(
        (idx) => idx !== activeQuestionOrigIdx
      );
      if (isCorrect) {
        // Soal yang dijawab benar dihapus permanen agar tidak muncul lagi
        questionQueueRef.current = remainingOthers;
        setQuestionQueue(remainingOthers);
        setSolvedCount((c) => c + 1);
      } else {
        // Soal salah / timeout dipindah ke antrean belakang agar berganti soal lain dulu
        const rotated = [...remainingOthers, activeQuestionOrigIdx];
        questionQueueRef.current = rotated;
        setQuestionQueue(rotated);
      }
    }

    setParticipants(nextList);
    setFeedback({ correct: isCorrect, message: feedbackMsg });
    setEventBanner(feedbackMsg);
    appendLog(`${activePlayer.name}: ${feedbackMsg}`);
    setPhase('FEEDBACK');
  };

  const handleContinueAfterFeedback = () => {
    setActiveQuestion(null);
    setActiveQuestionOrigIdx(null);
    setFeedback(null);
    advanceTurn(participants);
  };

  const sortedPodium = useMemo(() => {
    return [...participants].sort((a, b) => {
      if (cfg.winCondition === 'first_finish') {
        if (a.finished && b.finished) {
          return (a.finishOrder ?? 99) - (b.finishOrder ?? 99);
        }
        if (a.finished !== b.finished) return a.finished ? -1 : 1;
      }
      if (b.score !== a.score) return b.score - a.score;
      return b.position - a.position;
    });
  }, [participants, cfg.winCondition]);

  const isCompactBoard = cfg.boardSize > 28;
  const isMediumBoard = cfg.boardSize > 18 && cfg.boardSize <= 28;

  const renderDiceTurnPanel = (embedded = false) => {
    if (embedded && dockCollapsed) {
      return (
        <div className="rounded-2xl border border-orange-300/80 bg-gradient-to-r from-orange-50/95 via-amber-50/95 to-yellow-100/90 p-2 shadow-xl">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-orange-600"
              title="Tarik untuk memindahkan panel"
            >
              <GripHorizontal className="h-4 w-4" />
            </span>
            <span
              className={`h-3.5 w-3.5 shrink-0 rounded-full ${activePlayer?.bgClass}`}
              aria-hidden="true"
            />
            <span className="max-w-[95px] truncate text-sm font-extrabold text-slate-800">
              {activePlayer?.name}
            </span>
            <button
              type="button"
              disabled={phase !== 'READY'}
              onClick={handleRollDice}
              className="min-h-[40px] rounded-xl bg-emerald-600 px-3.5 py-1 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 whitespace-nowrap disabled:opacity-50"
            >
              {cfg.moveMethod === 'dice'
                ? phase === 'ROLLING'
                  ? 'Acak...'
                  : 'Lempar'
                : 'Soal'}
            </button>
            <button
              type="button"
              onClick={() => setDockCollapsed(false)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-0 text-slate-600 hover:bg-slate-50"
              title="Perbesar panel dadu"
              aria-label="Perbesar panel dadu"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      );
    }

    return (
      <div
        className={
          embedded
            ? 'rounded-2xl border border-orange-300/80 bg-gradient-to-br from-orange-50/95 via-amber-50/95 to-yellow-100/85 p-3.5 shadow-xl'
            : 'rounded-2xl border border-orange-300/80 bg-gradient-to-br from-orange-50/95 via-amber-50/90 to-yellow-100/80 p-4 sm:p-5 shadow-sm'
        }
      >
        {embedded && (
          <div className="mb-2.5 flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-orange-700">
              <GripHorizontal className="h-4 w-4 text-orange-500" />
              <span>Geser Panel</span>
            </div>
            <button
              type="button"
              onClick={() => setDockCollapsed(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white p-0 text-slate-600 hover:bg-slate-50"
              title="Perkecil panel"
              aria-label="Perkecil panel"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Giliran Sekarang
          </span>
          <span className="text-xs font-extrabold text-orange-600 tabular-nums">
            {turnIdx + 1} / {participants.length}
          </span>
        </div>

        <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 p-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white text-base font-extrabold shadow-sm ${activePlayer?.bgClass}`}
          >
            {activePlayer?.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm sm:text-[15px] font-extrabold text-slate-900 truncate">
              {activePlayer?.name}
            </p>
            <p className="text-xs sm:text-sm font-bold text-orange-700 tabular-nums">
              Petak {activePlayer?.position}/{cfg.boardSize} ·{' '}
              {activePlayer?.score} Poin
            </p>
          </div>
        </div>

        {cfg.moveMethod === 'dice' ? (
          <div className="mt-3.5 flex items-center gap-3">
            <MiniDiceFace value={diceVal} />
            <button
              type="button"
              disabled={phase !== 'READY'}
              onClick={handleRollDice}
              className="flex-1 min-h-[48px] rounded-xl bg-emerald-600 px-4 py-2 text-sm sm:text-[15px] font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {phase === 'ROLLING'
                ? 'Mengocok...'
                : phase === 'DICE_RESULT'
                  ? `Angka ${diceVal}`
                  : phase === 'MOVING'
                    ? 'Pion Melangkah...'
                    : 'Lempar Dadu'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={phase !== 'READY'}
            onClick={handleRollDice}
            className="mt-3.5 flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm sm:text-[15px] font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <HelpCircle className="h-5 w-5" />
            Jawab Soal (+1 Petak)
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      ref={arenaContainerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex h-dvh w-screen flex-col gap-2.5 overflow-hidden bg-slate-900 p-2 sm:p-3.5'
          : 'mx-auto w-full max-w-6xl px-3 sm:px-4 pt-4 sm:pt-5 pb-16 sm:pb-6 space-y-4'
      }
    >
      {phase === 'VICTORY' ? (
        <div
          className={`flex flex-1 items-center justify-center overflow-y-auto ${
            isFullscreen ? 'p-4' : 'py-6'
          }`}
        >
          <div className="w-full max-w-2xl rounded-2xl border border-amber-300/90 bg-gradient-to-b from-amber-50/95 via-orange-50/95 to-yellow-100/85 p-6 sm:p-8 text-center shadow-lg">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md">
              <Trophy className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-3xl font-extrabold text-slate-900">
              Petualangan Selesai
            </h1>
            <p className="mt-1.5 text-sm sm:text-[15px] font-medium text-slate-600">
              Pemenang:{' '}
              <span className="font-extrabold text-orange-600">
                {sortedPodium[0]?.name}
              </span>{' '}
              dengan skor{' '}
              <span className="font-extrabold text-slate-900 tabular-nums">
                {sortedPodium[0]?.score}
              </span>{' '}
              poin.
            </p>

            <div className="mt-6 space-y-3 text-left">
              {sortedPodium.map((p, rank) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-xl border p-3.5 ${
                    rank === 0
                      ? 'border-amber-300 bg-amber-50'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-extrabold text-slate-800 tabular-nums">
                      #{rank + 1}
                    </span>
                    <span
                      className={`h-4 w-4 rounded-full ${p.bgClass}`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm sm:text-[15px] font-extrabold text-slate-900">
                        {p.name}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-slate-500 tabular-nums">
                        Petak {p.position}/{cfg.boardSize} · {p.correctCount} Benar
                      </p>
                    </div>
                  </div>
                  <span className="text-base font-extrabold tabular-nums text-emerald-600">
                    {p.score} Poin
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => handleResetGame()}
                className="inline-flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <RotateCcw className="h-4 w-4" />
                Main Lagi
              </button>
              {isFullscreen && (
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Minimize2 className="h-4 w-4" />
                  Keluar Layar Penuh
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (
                    ownedFullscreenRef.current &&
                    document.fullscreenElement === arenaContainerRef.current
                  ) {
                    ownedFullscreenRef.current = false;
                    document.exitFullscreen().catch(() => {});
                  }
                  onExit();
                }}
                className="flex-1 min-h-[46px] rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                {exitLabel}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Top Info Strip (Normal Mode OR Compact Dark HUD in Fullscreen Mode) */}
          {isFullscreen ? (
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-white shadow-md">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white">
                  <Compass className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm sm:text-base font-extrabold text-white truncate">
                    {folderName}
                  </h1>
                  <p className="text-xs font-semibold text-slate-300 tabular-nums truncate">
                    {cfg.boardSize} Petak · Soal Tersisa {questionQueue.length}/
                    {folder.questions.length}
                  </p>
                </div>
              </div>

              {/* Embedded Turn & Score Strip right inside Fullscreen Top HUD */}
              <div className="flex flex-wrap items-center gap-1.5">
                {participants.map((p, idx) => {
                  const isTurn = idx === turnIdx;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors duration-150 ${
                        isTurn
                          ? 'border-amber-400 bg-amber-500 text-white shadow-sm'
                          : 'border-slate-600 bg-slate-700/70 text-slate-200'
                      }`}
                    >
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${p.bgClass}`}
                        aria-hidden="true"
                      />
                      <span className="max-w-[90px] truncate font-extrabold">
                        {p.name}
                      </span>
                      <span className="text-xs font-bold opacity-95 tabular-nums">
                        {p.finished
                          ? `Finish #${p.finishOrder}`
                          : `P${p.position}`}{' '}
                        · {p.score}pt
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = !soundOn;
                    setSoundOn(next);
                    onUpdateConfig?.({ ...cfg, soundEnabled: next });
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-600 bg-slate-700 px-3 py-1 text-xs font-bold text-white transition-colors duration-150 hover:bg-slate-600"
                  aria-label={soundOn ? 'Matikan musik latar' : 'Nyalakan musik latar'}
                  title={soundOn ? 'Matikan musik latar (suara sentuhan tetap aktif)' : 'Nyalakan musik latar'}
                >
                  {soundOn ? (
                    <Volume2 className="h-4 w-4 text-amber-300" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-slate-300" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleResetGame()}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-700 px-3 py-1 text-xs font-bold text-white transition-colors duration-150 hover:bg-slate-600"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span className="hidden sm:inline">Ulangi</span>
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-1 text-xs font-bold text-white shadow-sm hover:bg-amber-600 whitespace-nowrap"
                >
                  <Minimize2 className="h-4 w-4" />
                  Keluar Layar Penuh
                </button>
              </div>
            </div>
          ) : (
            <div
              data-tutorial-id="tutorial-adv-hud"
              className="overflow-hidden rounded-2xl border border-orange-300/80 bg-gradient-to-r from-orange-50 to-amber-50 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-3.5 text-white">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">
                    <Compass className="h-6 w-6" />
                  </div>
                  <div>
                    <h1 className="text-base sm:text-lg font-extrabold text-white">
                      {folderName}
                    </h1>
                    <p className="text-xs sm:text-sm font-medium text-orange-50">
                      {cfg.playMode === 'team' ? 'Mode Berkelompok' : 'Mode Individu'} ·{' '}
                      {themeStyle.label} · {cfg.boardSize} Petak · Soal Tersisa{' '}
                      {questionQueue.length}/{folder.questions.length}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canQuickConfig && (
                    <button
                      type="button"
                      onClick={() => setQuickEditOpen(true)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-orange-600 shadow-sm hover:bg-orange-50 whitespace-nowrap"
                    >
                      {cfg.playMode === 'team' ? (
                        <Users className="h-4 w-4" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                      Atur Pemain/Peta
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/30 whitespace-nowrap"
                  >
                    <Maximize2 className="h-4 w-4" />
                    Layar Penuh
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !soundOn;
                      setSoundOn(next);
                      onUpdateConfig?.({ ...cfg, soundEnabled: next });
                    }}
                    title={soundOn ? 'Matikan musik latar (suara sentuhan tetap aktif)' : 'Nyalakan musik latar'}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/30 whitespace-nowrap"
                  >
                    {soundOn ? (
                      <Volume2 className="h-4 w-4" />
                    ) : (
                      <VolumeX className="h-4 w-4" />
                    )}
                    {soundOn ? 'Musik Nyala' : 'Musik Mati'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResetGame()}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/30 whitespace-nowrap"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Ulangi
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="min-h-[44px] rounded-xl bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/30 whitespace-nowrap"
                  >
                    {exitLabel}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Main Game Arena */}
          <div
            className={
              isFullscreen
                ? 'flex-1 min-h-0 flex flex-col'
                : 'grid grid-cols-1 gap-4 md:grid-cols-12 lg:gap-5 items-start'
            }
          >
            {/* LEFT / FULLSCREEN CANVAS: Adventure Map with Hopping Pawns */}
            <div
              className={
                isFullscreen
                  ? 'flex-1 min-h-0 flex flex-col'
                  : 'md:col-span-8 space-y-3'
              }
            >
              {!isFullscreen && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-orange-300/80 bg-gradient-to-r from-orange-50/95 via-amber-50/90 to-yellow-100/80 px-4 py-2.5 text-sm font-bold text-slate-800 shadow-sm">
                  <span className="line-clamp-1">{eventBanner}</span>
                  <span className="rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-extrabold text-orange-700 whitespace-nowrap shrink-0 tabular-nums">
                    Petak {activePlayer?.position ?? 0}/{cfg.boardSize}
                  </span>
                </div>
              )}

              <div
                ref={mapContainerRef}
                data-tutorial-id="tutorial-adv-board"
                className={`relative overflow-hidden rounded-2xl border border-slate-200 shadow-sm select-none ${
                  themeStyle.fallbackGradient
                } ${
                  isFullscreen ? 'flex-1 min-h-0 w-full' : 'aspect-[4/3] min-h-[190px] max-h-[68dvh] w-full'
                }`}
              >
                {!mapImgFailed && (
                  <img
                    src={themeStyle.imageSrc}
                    alt={`Peta Petualangan ${themeStyle.label}`}
                    referrerPolicy="no-referrer"
                    onError={() => setMapImgFailed(true)}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  />
                )}

                <div
                  className="pointer-events-none absolute inset-0 bg-slate-900/10"
                  aria-hidden="true"
                />

                {isFullscreen && (
                  <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 max-w-[90%] sm:max-w-lg rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-1.5 text-center text-xs font-semibold text-white shadow-md">
                    {eventBanner}
                  </div>
                )}

                {/* Smooth Winding Adventure Trail SVG */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <path
                    d={pathD}
                    fill="none"
                    stroke={themeStyle.roadBorder}
                    strokeWidth="5.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.72"
                  />
                  <path
                    d={pathD}
                    fill="none"
                    stroke={themeStyle.roadFill}
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.95"
                  />
                  <path
                    d={pathD}
                    fill="none"
                    stroke={themeStyle.roadDash}
                    strokeWidth="1.1"
                    strokeDasharray="1.8 1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>

                {/* Winding Stepping-Stone Tile Nodes */}
                {boardNodes.map((node) => {
                  const isActiveTile = activePlayer?.position === node.index;
                  const normalSize = isCompactBoard
                    ? 'h-5 w-5 sm:h-6 sm:w-6'
                    : isMediumBoard
                      ? 'h-6 w-6 sm:h-7 sm:w-7'
                      : 'h-7 w-7 sm:h-9 sm:w-9';
                  const specialSize = isCompactBoard
                    ? 'h-6 w-6 sm:h-7 sm:w-7'
                    : isMediumBoard
                      ? 'h-7 w-7 sm:h-8 sm:w-8'
                      : 'h-8 w-8 sm:h-10 sm:w-10';

                  let tileClasses = `${normalSize} bg-white/95 border-2 border-orange-500 text-slate-800 shadow-sm`;
                  let content: React.ReactNode = (
                    <span
                      className={`font-extrabold tabular-nums ${
                        isCompactBoard
                          ? 'text-[9px] sm:text-[10px]'
                          : 'text-[11px] sm:text-xs'
                      }`}
                    >
                      {node.index}
                    </span>
                  );

              if (node.kind === 'start') {
                tileClasses =
                  'h-9 w-12 sm:h-10 sm:w-14 bg-emerald-600 border-2 border-white text-white shadow-md';
                content = (
                  <span className="flex items-center gap-0.5 text-[10px] font-extrabold">
                    <Flag className="h-3 w-3" /> MULAI
                  </span>
                );
              } else if (node.kind === 'finish') {
                tileClasses =
                  'h-10 w-14 sm:h-11 sm:w-16 bg-amber-500 border-2 border-white text-white shadow-md';
                content = (
                  <span className="flex items-center gap-0.5 text-[10px] font-extrabold">
                    <Trophy className="h-3.5 w-3.5" /> FINISH
                  </span>
                );
              } else if (node.kind === 'boost') {
                tileClasses = `${specialSize} bg-sky-600 border-2 border-white text-white shadow-md`;
                content = (
                  <span className="flex flex-col items-center leading-none">
                    <Zap className="h-3 w-3" />
                    <span className="text-[9px] font-extrabold">
                      +{node.specialValue || 2}
                    </span>
                  </span>
                );
              } else if (node.kind === 'bonus') {
                tileClasses = `${specialSize} bg-amber-100 border-2 border-amber-500 text-amber-800 shadow-md`;
                content = (
                  <span className="flex flex-col items-center leading-none">
                    <Sparkles className="h-3 w-3" />
                    <span className="text-[9px] font-extrabold">
                      +{node.specialValue || 15}
                    </span>
                  </span>
                );
              } else if (node.kind === 'trap') {
                tileClasses = `${specialSize} bg-rose-600 border-2 border-white text-white shadow-md`;
                content = (
                  <span className="flex flex-col items-center leading-none">
                    <AlertTriangle className="h-3 w-3" />
                    <span className="text-[9px] font-extrabold">
                      -{node.specialValue || 2}
                    </span>
                  </span>
                );
              }

              return (
                <div
                  key={node.index}
                  style={{
                    left: `${node.xPercent}%`,
                    top: `${node.yPercent}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  title={
                    node.kind === 'boost'
                      ? `Petak ${node.index}: Jalan Pintas (+${node.specialValue})`
                      : node.kind === 'bonus'
                        ? `Petak ${node.index}: Bintang Bonus (+${node.specialValue} Poin)`
                        : node.kind === 'trap'
                          ? `Petak ${node.index}: Rintangan (-${node.specialValue})`
                          : `Petak ${node.index}`
                  }
                  className={`absolute z-10 flex items-center justify-center rounded-full transition-colors duration-150 ${tileClasses} ${
                    isActiveTile ? 'ring-2 ring-amber-400 ring-offset-2' : ''
                  }`}
                >
                  {content}
                </div>
              );
            })}

            {/* Board-Game Pawns with Hopping Arc Animation */}
            {participants.map((p) => {
              const node = boardNodes[p.position] ?? boardNodes[0];
              const sameTilePeers = participants.filter(
                (peer) => peer.position === p.position
              );
              const peerIndex = sameTilePeers.findIndex((peer) => peer.id === p.id);
              const offset =
                sameTilePeers.length > 1
                  ? PAWN_SLOT_OFFSETS[peerIndex % PAWN_SLOT_OFFSETS.length]
                  : { dx: 0, dy: 0 };

              const isActive = p.id === activePlayer?.id;
              const isJumping = movingPlayerId === p.id;

              return (
                <div
                  key={p.id}
                  style={{
                    left: `${node.xPercent}%`,
                    top: `${node.yPercent}%`,
                    transform: `translate(calc(-50% + ${offset.dx}px), calc(-82% + ${offset.dy}px))`,
                    transition:
                      'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1), transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                    zIndex: isActive ? 35 : 25 + p.id,
                  }}
                  className="pointer-events-none absolute flex flex-col items-center"
                >
                  {isActive && (
                    <span className="mb-0.5 rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-amber-100 whitespace-nowrap shadow-sm">
                      {p.name}
                    </span>
                  )}

                  <div
                    key={isJumping ? `hop-${hopCount}` : 'idle'}
                    className={isJumping ? 'animate-pawn-hop' : ''}
                  >
                    <BoardPawnSvg
                      colorHex={p.colorHex}
                      darkHex={p.darkHex}
                      initial={p.name.slice(0, 1).toUpperCase()}
                      isActive={isActive}
                    />
                  </div>

                  <div
                    key={isJumping ? `shadow-${hopCount}` : 'shadow-idle'}
                    className={`-mt-1.5 h-2 w-6 rounded-full bg-slate-900/35 ${
                      isJumping ? 'animate-pawn-shadow' : ''
                    }`}
                    aria-hidden="true"
                  />
                </div>
              );
            })}

            {/* ANIMATED 3D DICE OVERLAY */}
            {(phase === 'ROLLING' || phase === 'DICE_RESULT') && (
              <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4">
                <div className="flex w-full max-w-xs flex-col items-center rounded-2xl border border-amber-300 bg-white p-6 text-center shadow-2xl">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-3.5 w-3.5 rounded-full ${activePlayer?.bgClass}`}
                      aria-hidden="true"
                    />
                    <span className="text-sm sm:text-[15px] font-extrabold text-slate-800">
                      Giliran {activePlayer?.name}
                    </span>
                  </div>

                  <div className="my-7 flex h-28 w-28 items-center justify-center">
                    <Dice3DCube
                      value={diceVal}
                      rolling={phase === 'ROLLING'}
                    />
                  </div>

                  {phase === 'ROLLING' ? (
                    <p className="text-base font-extrabold text-emerald-600">
                      Mengocok Dadu...
                    </p>
                  ) : (
                    <div className="animate-dice-pop">
                      <p className="text-2xl font-extrabold text-slate-900">
                        Angka {diceVal}
                      </p>
                      <p className="mt-1 text-sm font-bold text-emerald-600">
                        Pion melangkah {diceVal} petak ke depan
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
                {/* EMBEDDED DRAGGABLE TURN & DICE PANEL INSIDE FULLSCREEN MAP */}
                {isFullscreen && (
                  <div
                    ref={dockCardRef}
                    onPointerDown={handleDockPointerDown}
                    onPointerMove={handleDockPointerMove}
                    onPointerUp={handleDockPointerUp}
                    onPointerCancel={handleDockPointerUp}
                    style={
                      dockPos
                        ? { left: `${dockPos.x}px`, top: `${dockPos.y}px` }
                        : { left: '12px', top: '12px' }
                    }
                    className={`absolute z-30 max-w-[calc(100%-16px)] max-h-[calc(100%-16px)] overflow-y-auto touch-none select-none ${
                      dockCollapsed ? 'w-auto' : 'w-60 sm:w-72'
                    } ${isDraggingDock ? 'cursor-grabbing' : 'cursor-grab'}`}
                  >
                    {renderDiceTurnPanel(true)}
                  </div>
                )}

                {isFullscreen && cfg.enableSpecialTiles && (
                  <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute bottom-4 left-4 z-20 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-1.5 text-xs font-bold text-white shadow-md">
                    <span className="inline-flex items-center gap-1">
                      <Zap className="h-3.5 w-3.5 text-sky-300" /> Jalan Pintas
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Bonus
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-300" /> Rintangan
                    </span>
                  </div>
                )}
              </div>

              {!isFullscreen && cfg.enableSpecialTiles && (
                <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-orange-200/90 bg-gradient-to-r from-orange-50/90 via-amber-50/85 to-yellow-100/75 px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-sky-600" /> Jalan Pintas (+Petak)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-500" /> Bintang Bonus (+Poin)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 text-rose-600" /> Rintangan (-Petak)
                  </span>
                </div>
              )}
            </div>

            {/* RIGHT SIDEBAR (Normal Mode): Dice Roller, Scoreboard & Turn Log */}
            {!isFullscreen && (
              <div data-tutorial-id="tutorial-adv-controls" className="md:col-span-4 space-y-3 lg:space-y-4">
                {renderDiceTurnPanel(false)}

                <div className="rounded-2xl border border-orange-300/80 bg-gradient-to-br from-orange-50/95 via-amber-50/90 to-yellow-100/80 p-4 sm:p-5 shadow-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-orange-200/70">
                    <div className="flex items-center gap-2 text-sm sm:text-[15px] font-extrabold text-slate-800">
                      <Award className="h-4 w-4 text-amber-500" />
                      Klasemen {cfg.playMode === 'team' ? 'Kelompok' : 'Pemain'}
                    </div>
                    {cfg.winCondition === 'highest_score' && (
                      <button
                        type="button"
                        onClick={() => setPhase('VICTORY')}
                        className="min-h-[36px] text-xs font-bold text-orange-600 hover:underline"
                      >
                        Lihat Podium
                      </button>
                    )}
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {participants.map((p, idx) => {
                      const isTurn = idx === turnIdx;
                      return (
                        <div
                          key={p.id}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition-colors duration-150 ${
                            isTurn
                              ? 'border-amber-300 bg-amber-50'
                              : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`h-3.5 w-3.5 shrink-0 rounded-full ${p.bgClass}`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-extrabold text-slate-800 truncate">
                                {p.name}{' '}
                                {p.finished
                                  ? `· Finish #${p.finishOrder}`
                                  : ''}
                              </p>
                              <p className="text-xs font-semibold text-slate-500 tabular-nums">
                                Petak {p.position}/{cfg.boardSize}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs sm:text-sm font-extrabold tabular-nums text-emerald-600 shrink-0">
                            {p.score} pts
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-orange-200/90 bg-gradient-to-r from-orange-50/90 via-amber-50/85 to-yellow-100/75 px-4 py-3 text-sm text-slate-700 shadow-sm flex items-center justify-between">
                  <span className="font-bold">Progres Bank Soal</span>
                  <span className="font-extrabold text-orange-600 tabular-nums">
                    {solvedCount} Benar · {questionQueue.length} Tersisa
                  </span>
                </div>

                {logs.length > 0 && (
                  <div className="rounded-2xl border border-orange-200/90 bg-gradient-to-br from-orange-50/90 via-amber-50/85 to-yellow-100/75 p-4 shadow-sm">
                    <p className="text-sm font-extrabold text-slate-800 mb-2">
                      Jejak Petualangan
                    </p>
                    <ul className="space-y-1.5 text-sm font-medium text-slate-600">
                      {logs.map((entry, idx) => (
                        <li key={idx} className="leading-snug">
                          · {entry}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* QUESTION & FEEDBACK MODAL */}
      {(phase === 'QUESTION' || phase === 'FEEDBACK') && activeQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-4 w-4 rounded-full ${activePlayer?.bgClass}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    Tantangan untuk {activePlayer?.name}
                  </p>
                  <p className="text-xs font-bold text-orange-600 tabular-nums">
                    Hadiah +{activeQuestion.poin || cfg.pointsPerCorrect} Poin
                  </p>
                </div>
              </div>

              {cfg.timerEnabled && phase === 'QUESTION' && (
                <div
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-extrabold tabular-nums ${
                    timeLeft <= 5
                      ? 'border-rose-200 bg-rose-50 text-rose-600'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {timeLeft}s
                </div>
              )}
            </div>

            {cfg.timerEnabled && phase === 'QUESTION' && (
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 border border-slate-200">
                <div
                  className={`h-full transition-colors duration-150 ${
                    timeLeft <= 5 ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(
                        100,
                        (timeLeft / Math.max(1, cfg.timerSeconds)) * 100
                      )
                    )}%`,
                  }}
                />
              </div>
            )}

            {activeQuestion.img && (
              <div className="mt-4 flex justify-center rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <img
                  src={activeQuestion.img}
                  alt="Ilustrasi tantangan"
                  className="max-h-40 rounded-lg object-contain"
                />
              </div>
            )}

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-base font-bold text-slate-800">
              <MathText text={activeQuestion.soal} />
            </div>

            {phase === 'QUESTION' ? (
              activeQuestion.type === 'choice' && activeQuestion.opsi.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  {activeQuestion.opsi.map((opt, idx) => {
                    const letter = String.fromCharCode(65 + idx);
                    return (
                      <button
                        key={`${idx}-${opt}`}
                        type="button"
                        onClick={() => handleSubmitAnswer(opt)}
                        className="flex min-h-[50px] w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left text-sm sm:text-[15px] font-bold text-slate-800 shadow-sm transition-colors duration-150 hover:border-orange-400 hover:bg-orange-50"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-orange-200 bg-orange-50 text-xs font-extrabold text-orange-700">
                          {letter}
                        </span>
                        <span className="flex-1">
                          <MathText text={opt} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmitAnswer(shortInput);
                  }}
                  className="mt-4 space-y-3"
                >
                  <input
                    type="text"
                    autoFocus
                    value={shortInput}
                    onChange={(e) => setShortInput(e.target.value)}
                    placeholder="Ketik jawaban di sini..."
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-center text-base font-extrabold text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full min-h-[48px] rounded-xl bg-emerald-600 px-4 py-2.5 text-sm sm:text-[15px] font-bold text-white shadow-sm hover:bg-emerald-700"
                  >
                    Kirim Jawaban
                  </button>
                </form>
              )
            ) : (
              feedback && (
                <div className="mt-5 space-y-4">
                  <div
                    className={`flex items-start gap-3 rounded-xl border p-4 ${
                      feedback.correct
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-rose-200 bg-rose-50 text-rose-800'
                    }`}
                  >
                    {feedback.correct ? (
                      <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="h-6 w-6 shrink-0 text-rose-600" />
                    )}
                    <div className="text-sm sm:text-[15px] font-bold leading-relaxed">
                      <p>{feedback.message}</p>
                      {!feedback.correct && (
                        <p className="mt-1 text-sm font-medium opacity-90">
                          Soal ini akan muncul kembali di giliran berikutnya sampai berhasil dijawab benar.
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleContinueAfterFeedback}
                    className="w-full min-h-[48px] rounded-xl bg-emerald-600 px-4 py-2.5 text-sm sm:text-[15px] font-bold text-white shadow-sm hover:bg-emerald-700"
                  >
                    Lanjut Giliran Berikutnya
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Quick Player / Mode Adjustment Modal (Teacher only) */}
      {quickEditOpen && onUpdateConfig && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">
              Atur Cepat Mode, Panjang Peta &amp; Peserta
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const next: AdventureConfig = {
                    ...cfg,
                    playMode: 'individual',
                    participantCount: Math.min(4, cfg.participantCount || 2),
                  };
                  onUpdateConfig(next);
                  handleResetGame(next);
                }}
                className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
                  cfg.playMode === 'individual'
                    ? 'border-orange-600 bg-orange-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Individu
              </button>
              <button
                type="button"
                onClick={() => {
                  const next: AdventureConfig = {
                    ...cfg,
                    playMode: 'team',
                    participantCount: Math.max(2, Math.min(6, cfg.participantCount || 4)),
                  };
                  onUpdateConfig(next);
                  handleResetGame(next);
                }}
                className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
                  cfg.playMode === 'team'
                    ? 'border-orange-600 bg-orange-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Berkelompok
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-800">
                <span>Panjang Perjalanan (Petak)</span>
                <span className="text-orange-600 tabular-nums">
                  {cfg.boardSize} Petak
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={60}
                value={cfg.boardSize}
                onChange={(e) => {
                  const nextSize = Math.max(
                    6,
                    Math.min(60, parseInt(e.target.value, 10) || 16)
                  );
                  const next: AdventureConfig = { ...cfg, boardSize: nextSize };
                  onUpdateConfig(next);
                  handleResetGame(next);
                }}
                className="w-full accent-orange-600 cursor-pointer"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-slate-800">
                  Waktu Menjawab Soal
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next: AdventureConfig = {
                      ...cfg,
                      timerEnabled: !cfg.timerEnabled,
                    };
                    onUpdateConfig(next);
                  }}
                  className={`min-h-[38px] rounded-lg border px-3 py-1 text-xs font-bold transition ${
                    cfg.timerEnabled
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {cfg.timerEnabled ? 'Pakai Waktu' : 'Bebas'}
                </button>
              </div>
              {cfg.timerEnabled && (
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="range"
                    min={5}
                    max={180}
                    step={5}
                    value={Math.min(180, cfg.timerSeconds)}
                    onChange={(e) => {
                      const sec = Math.max(
                        5,
                        Math.min(300, parseInt(e.target.value, 10) || 30)
                      );
                      onUpdateConfig({ ...cfg, timerSeconds: sec });
                    }}
                    className="flex-1 accent-orange-600 cursor-pointer"
                  />
                  <span className="text-xs sm:text-sm font-bold text-orange-600 tabular-nums whitespace-nowrap">
                    {cfg.timerSeconds} detik
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              {participants.map((p, idx) => (
                <input
                  key={p.id}
                  type="text"
                  value={cfg.participantNames[idx] ?? p.name}
                  onChange={(e) => {
                    const nextNames = [...cfg.participantNames];
                    nextNames[idx] = e.target.value;
                    const nextCfg = { ...cfg, participantNames: nextNames };
                    onUpdateConfig(nextCfg);
                    setParticipants((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, name: e.target.value || item.name }
                          : item
                      )
                    );
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-800 focus:border-orange-500 focus:outline-none"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setQuickEditOpen(false)}
              className="w-full min-h-[46px] rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-orange-700"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
