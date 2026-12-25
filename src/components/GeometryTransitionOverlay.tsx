import React from 'react';
import {
  BookOpen,
  Box,
  Compass,
  Disc3,
  Gem,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';

export type TransitionAccent =
  | 'student'
  | 'teacher'
  | 'materials'
  | 'quiz'
  | 'adventure'
  | 'treasure'
  | 'spin'
  | '3d';

export type TransitionVariant = 'shutter' | 'split-gate';

export interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ModeTransitionData {
  id: number;
  title: string;
  subtitle: string;
  accent: TransitionAccent;
  roleVariant: 'student' | 'teacher';
  durationMs: 2000 | 3000;
  variant: TransitionVariant;
  targetRect?: TargetRect | null;
}

interface AccentPalette {
  shutterBg: string;
  leftGateBg: string;
  rightGateBg: string;
  barBg: string;
  badgeBg: string;
  badgeBorder: string;
  ringColor: string;
  icon: React.ReactNode;
}

const ACCENT_PALETTES: Record<TransitionAccent, AccentPalette> = {
  student: {
    shutterBg: 'from-emerald-600 via-teal-600 to-cyan-600',
    leftGateBg: 'from-emerald-600 via-teal-600 to-cyan-600',
    rightGateBg: 'from-cyan-600 via-teal-600 to-emerald-600',
    barBg: 'from-amber-400 to-orange-500',
    badgeBg: 'bg-white/18',
    badgeBorder: 'border-white/35',
    ringColor: 'border-emerald-400',
    icon: <GraduationCap className="h-6 w-6 text-white" />,
  },
  teacher: {
    shutterBg: 'from-orange-500 via-orange-600 to-rose-500',
    leftGateBg: 'from-orange-500 via-orange-600 to-rose-500',
    rightGateBg: 'from-rose-500 via-orange-600 to-amber-500',
    barBg: 'from-sky-400 to-blue-600',
    badgeBg: 'bg-white/18',
    badgeBorder: 'border-white/35',
    ringColor: 'border-orange-400',
    icon: <ShieldCheck className="h-6 w-6 text-white" />,
  },
  materials: {
    shutterBg: 'from-sky-600 via-blue-600 to-indigo-600',
    leftGateBg: 'from-sky-500 via-blue-600 to-indigo-600',
    rightGateBg: 'from-indigo-600 via-blue-600 to-cyan-500',
    barBg: 'from-amber-400 to-orange-500',
    badgeBg: 'bg-white/18',
    badgeBorder: 'border-white/35',
    ringColor: 'border-sky-400',
    icon: <BookOpen className="h-6 w-6 text-white" />,
  },
  quiz: {
    shutterBg: 'from-emerald-600 via-teal-600 to-sky-600',
    leftGateBg: 'from-emerald-500 via-teal-600 to-cyan-600',
    rightGateBg: 'from-cyan-600 via-teal-600 to-emerald-500',
    barBg: 'from-amber-400 to-orange-500',
    badgeBg: 'bg-white/18',
    badgeBorder: 'border-white/35',
    ringColor: 'border-emerald-400',
    icon: <GraduationCap className="h-6 w-6 text-white" />,
  },
  adventure: {
    shutterBg: 'from-orange-500 via-amber-500 to-yellow-600',
    leftGateBg: 'from-orange-500 via-amber-500 to-yellow-500',
    rightGateBg: 'from-yellow-500 via-amber-500 to-orange-600',
    barBg: 'from-emerald-500 to-teal-600',
    badgeBg: 'bg-white/18',
    badgeBorder: 'border-white/35',
    ringColor: 'border-orange-400',
    icon: <Compass className="h-6 w-6 text-white" />,
  },
  treasure: {
    shutterBg: 'from-purple-600 via-violet-600 to-indigo-600',
    leftGateBg: 'from-purple-600 via-violet-600 to-indigo-600',
    rightGateBg: 'from-indigo-600 via-violet-600 to-purple-500',
    barBg: 'from-amber-400 to-orange-500',
    badgeBg: 'bg-white/18',
    badgeBorder: 'border-white/35',
    ringColor: 'border-purple-400',
    icon: <Gem className="h-6 w-6 text-white" />,
  },
  spin: {
    shutterBg: 'from-indigo-600 via-blue-600 to-cyan-600',
    leftGateBg: 'from-indigo-600 via-blue-600 to-sky-500',
    rightGateBg: 'from-sky-500 via-blue-600 to-indigo-600',
    barBg: 'from-amber-400 to-orange-500',
    badgeBg: 'bg-white/18',
    badgeBorder: 'border-white/35',
    ringColor: 'border-indigo-400',
    icon: <Disc3 className="h-6 w-6 text-white" />,
  },
  '3d': {
    shutterBg: 'from-amber-500 via-orange-500 to-sky-600',
    leftGateBg: 'from-amber-500 via-orange-500 to-rose-500',
    rightGateBg: 'from-sky-500 via-blue-600 to-amber-500',
    barBg: 'from-sky-500 to-indigo-600',
    badgeBg: 'bg-white/18',
    badgeBorder: 'border-white/35',
    ringColor: 'border-amber-400',
    icon: <Box className="h-6 w-6 text-white" />,
  },
};

export const BlockyCharacterSvg: React.FC<{
  isTeacher: boolean;
  animMode: 'shutter' | 'press' | 'idle';
  className?: string;
}> = ({
  isTeacher,
  animMode,
  className = 'h-28 w-24 sm:h-36 sm:w-28 overflow-visible drop-shadow-xl',
}) => {
  const legLClass =
    animMode === 'shutter'
      ? 'geo-trans-leg-l'
      : animMode === 'press'
        ? 'geo-feat-leg-l'
        : '';
  const legRClass =
    animMode === 'shutter'
      ? 'geo-trans-leg-r'
      : animMode === 'press'
        ? 'geo-feat-leg-r'
        : '';
  const armLClass =
    animMode === 'shutter'
      ? 'geo-trans-arm-l'
      : animMode === 'press'
        ? 'geo-feat-arm-l'
        : 'geo-tut-arm-wave';
  const armRClass =
    animMode === 'shutter'
      ? 'geo-trans-arm-r'
      : animMode === 'press'
        ? 'geo-feat-arm-r'
        : '';

  return (
    <svg
      viewBox="0 0 120 148"
      className={className}
      aria-hidden="true"
    >
      {/* Back / Right Leg */}
      <g className={legRClass}>
        <rect
          x="62"
          y="94"
          width="20"
          height="40"
          rx="4"
          fill="#1E3A8A"
          stroke="#0F172A"
          strokeWidth="3"
        />
        <rect
          x="60"
          y="124"
          width="24"
          height="12"
          rx="4"
          fill="#F8FAFC"
          stroke="#0F172A"
          strokeWidth="3"
        />
      </g>

      {/* Front / Left Leg */}
      <g className={legLClass}>
        <rect
          x="38"
          y="94"
          width="20"
          height="40"
          rx="4"
          fill="#1D4ED8"
          stroke="#0F172A"
          strokeWidth="3"
        />
        <rect
          x="36"
          y="124"
          width="24"
          height="12"
          rx="4"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="3"
        />
      </g>

      {/* Back / Right Arm */}
      <g className={armRClass}>
        <rect
          x="84"
          y="48"
          width="16"
          height="42"
          rx="5"
          fill="#FCD39D"
          stroke="#0F172A"
          strokeWidth="3"
        />
        <rect
          x="84"
          y="48"
          width="16"
          height="16"
          rx="4"
          fill={isTeacher ? '#EA580C' : '#059669'}
          stroke="#0F172A"
          strokeWidth="3"
        />
      </g>

      {/* Blocky Torso */}
      <rect
        x="36"
        y="46"
        width="48"
        height="50"
        rx="6"
        fill={isTeacher ? '#F97316' : '#10B981'}
        stroke="#0F172A"
        strokeWidth="3"
      />
      {/* Isometric Cube Emblem on Shirt */}
      <polygon
        points="60,55 72,62 60,69 48,62"
        fill="#FDE68A"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon
        points="48,62 60,69 60,82 48,75"
        fill="#38BDF8"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon
        points="72,62 60,69 60,82 72,75"
        fill="#0284C7"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Front / Left Arm */}
      <g className={armLClass}>
        <rect
          x="20"
          y="48"
          width="16"
          height="42"
          rx="5"
          fill="#FCD39D"
          stroke="#0F172A"
          strokeWidth="3"
        />
        <rect
          x="20"
          y="48"
          width="16"
          height="16"
          rx="4"
          fill={isTeacher ? '#EA580C' : '#059669'}
          stroke="#0F172A"
          strokeWidth="3"
        />
      </g>

      {/* Rounded-Cube Head */}
      <g>
        <rect
          x="35"
          y="8"
          width="50"
          height="38"
          rx="10"
          fill="#FCD39D"
          stroke="#0F172A"
          strokeWidth="3"
        />
        <path
          d="M35 20 C35 10, 44 6, 60 6 C76 6, 85 10, 85 20 Z"
          fill={isTeacher ? '#9A3412' : '#0F766E'}
          stroke="#0F172A"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect
          x="56"
          y="15"
          width="34"
          height="6"
          rx="3"
          fill={isTeacher ? '#FBBF24' : '#38BDF8'}
          stroke="#0F172A"
          strokeWidth="2.5"
        />
        <circle cx="51" cy="28" r="3.4" fill="#0F172A" />
        <circle cx="71" cy="28" r="3.4" fill="#0F172A" />
        <circle cx="52" cy="27" r="1.1" fill="#FFFFFF" />
        <circle cx="72" cy="27" r="1.1" fill="#FFFFFF" />

        {isTeacher && (
          <g stroke="#0F172A" strokeWidth="2" fill="none">
            <rect x="44" y="23" width="14" height="10" rx="2.5" />
            <rect x="64" y="23" width="14" height="10" rx="2.5" />
            <line x1="58" y1="28" x2="64" y2="28" />
          </g>
        )}

        <path
          d="M52 36 Q61 42 70 36"
          fill="none"
          stroke="#0F172A"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

interface GeometryTransitionOverlayProps {
  transition: ModeTransitionData | null;
  onSkip: () => void;
}

export const GeometryTransitionOverlay: React.FC<GeometryTransitionOverlayProps> = ({
  transition,
  onSkip,
}) => {
  if (!transition) return null;

  const palette = ACCENT_PALETTES[transition.accent] || ACCENT_PALETTES.student;
  const isTeacher = transition.roleVariant === 'teacher';
  const durationClass =
    transition.durationMs === 3000 ? 'geo-trans-dur-3s' : 'geo-trans-dur-2s';

  // SPLIT-GATE VARIANT: Untuk membuka Fitur & Folder (2 detik)
  if (transition.variant === 'split-gate') {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

    const cardRect: TargetRect =
      transition.targetRect &&
      transition.targetRect.width > 16 &&
      transition.targetRect.height > 16
        ? transition.targetRect
        : {
            left: Math.round(vw / 2 - 140),
            top: Math.round(vh / 2 - 56),
            width: 280,
            height: 112,
          };

    const rawStandX = cardRect.left + cardRect.width * 0.28 - 18;
    const standX = Math.max(70, Math.min(vw - 84, rawStandX));
    const rawStandY = cardRect.top + cardRect.height * 0.56;
    const standY = Math.max(92, Math.min(vh - 82, rawStandY));

    return (
      <div
        key={transition.id}
        onClick={onSkip}
        role="status"
        aria-live="polite"
        aria-label={`Membuka ${transition.title}`}
        className={`${durationClass} fixed inset-0 z-[90] cursor-pointer select-none overflow-hidden`}
      >
        {/* Subtle dim backdrop behind target card & gates */}
        <div className="geo-trans-backdrop absolute inset-0 bg-slate-900/25" />

        {/* Highlight & Press Feedback Ring right on the pressed feature/folder card */}
        <div
          className="pointer-events-none fixed z-10 flex items-center justify-center"
          style={{
            left: `${cardRect.left}px`,
            top: `${cardRect.top}px`,
            width: `${cardRect.width}px`,
            height: `${cardRect.height}px`,
          }}
        >
          <div
            className={`geo-feat-card-press h-full w-full rounded-2xl border-4 ${palette.ringColor} bg-white/15 shadow-lg`}
          />
          <div
            className={`geo-feat-ripple absolute inset-0 rounded-2xl border-4 ${palette.ringColor}`}
          />
        </div>

        {/* Blocky Character walking right up to the pressed feature/folder and pressing it */}
        <div
          className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${standX}px`,
            top: `${standY}px`,
          }}
        >
          <div className="geo-feat-walker relative flex flex-col items-center">
            <div className="absolute -bottom-1.5 h-3 w-16 rounded-full bg-slate-950/30" />
            <BlockyCharacterSvg isTeacher={isTeacher} animMode="press" />
          </div>
        </div>

        {/* Left & Right Bangun Ruang Sisi Datar Split Gates */}
        <div className="pointer-events-none absolute inset-0 z-30 flex">
          {/* Left Gate Panel (Kubus & Prisma) */}
          <div
            className={`geo-gate-left relative h-full w-1/2 overflow-hidden border-r-4 border-amber-300 bg-gradient-to-br ${palette.leftGateBg} shadow-2xl`}
          >
            <div
              className="absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            />
            <div className="relative flex h-full w-full flex-col items-center justify-center p-4 gap-5">
              {/* Isometric Kubus */}
              <svg viewBox="0 0 80 80" className="h-16 w-16 sm:h-24 sm:w-24 opacity-90 drop-shadow-lg" aria-hidden="true">
                <polygon points="40,10 70,25 40,40 10,25" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
                <polygon points="10,25 40,40 40,70 10,55" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
                <polygon points="70,25 40,40 40,70 70,55" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
              </svg>
              {/* Prisma Segitiga */}
              <svg viewBox="0 0 80 76" className="h-14 w-14 sm:h-20 sm:w-20 opacity-85 drop-shadow-lg" aria-hidden="true">
                <polygon points="24,12 60,20 38,38" fill="#FDE68A" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
                <polygon points="24,12 38,38 32,64 12,50" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
                <polygon points="60,20 38,38 32,64 68,48" fill="#D97706" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
              </svg>
            </div>
            {/* Geometric Center Seam Trim */}
            <div className="absolute inset-y-0 right-0 w-3 bg-gradient-to-b from-amber-300 via-yellow-200 to-amber-400 opacity-90" />
          </div>

          {/* Right Gate Panel (Balok & Limas) */}
          <div
            className={`geo-gate-right relative h-full w-1/2 overflow-hidden border-l-4 border-amber-300 bg-gradient-to-bl ${palette.rightGateBg} shadow-2xl`}
          >
            <div
              className="absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            />
            <div className="relative flex h-full w-full flex-col items-center justify-center p-4 gap-5">
              {/* Isometric Balok */}
              <svg viewBox="0 0 92 76" className="h-16 w-20 sm:h-24 sm:w-28 opacity-90 drop-shadow-lg" aria-hidden="true">
                <polygon points="46,14 84,26 46,42 8,26" fill="#A7F3D0" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
                <polygon points="8,26 46,42 46,66 8,50" fill="#34D399" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
                <polygon points="84,26 46,42 46,66 84,50" fill="#059669" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
              </svg>
              {/* Limas Segiempat */}
              <svg viewBox="0 0 80 80" className="h-14 w-14 sm:h-20 sm:w-20 opacity-85 drop-shadow-lg" aria-hidden="true">
                <polygon points="40,10 10,56 42,70" fill="#DDD6FE" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
                <polygon points="40,10 42,70 70,50" fill="#8B5CF6" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
                <line x1="40" y1="10" x2="40" y2="52" stroke="#FFFFFF" strokeWidth="1.8" strokeDasharray="3 3" strokeOpacity="0.85" />
              </svg>
            </div>
            {/* Geometric Center Seam Trim */}
            <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-b from-amber-300 via-yellow-200 to-amber-400 opacity-90" />
          </div>
        </div>

        {/* Center Feature / Folder Badge shown as Gates Meet */}
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center p-4">
          <div className="geo-gate-badge flex max-w-sm items-center gap-3 rounded-2xl border-2 border-white/60 bg-slate-900/55 px-5 py-3.5 text-white shadow-2xl">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
              {palette.icon}
            </div>
            <div className="min-w-0 text-left">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-200 truncate">
                {transition.subtitle}
              </p>
              <h2 className="font-display text-base sm:text-xl font-extrabold leading-tight text-white truncate">
                {transition.title}
              </h2>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // SHUTTER VARIANT: Untuk membuka Mode Guru & Mode Siswa (3 detik)
  return (
    <div
      key={transition.id}
      onClick={onSkip}
      role="status"
      aria-live="polite"
      aria-label={`Membuka ${transition.title}`}
      className={`${durationClass} fixed inset-0 z-[90] cursor-pointer select-none overflow-hidden`}
    >
      <div className="geo-trans-backdrop absolute inset-0 bg-slate-900/35" />

      <div
        className={`geo-trans-shutter absolute inset-0 flex flex-col justify-between bg-gradient-to-br ${palette.shutterBg} shadow-2xl`}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />

        <div className="relative z-10 flex items-center justify-between border-b border-white/25 bg-slate-950/18 px-4 py-2.5 sm:px-8">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-white/90">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-300" />
            <span>Math Edu · Gerbang Bangun Ruang</span>
          </div>
          <span className="rounded-lg border border-white/25 bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-white/90">
            Ketuk untuk lewati
          </span>
        </div>

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 text-center">
          <div className="mb-4 flex items-center justify-center gap-3 sm:gap-5">
            <svg viewBox="0 0 64 64" className="h-11 w-11 sm:h-14 sm:w-14 drop-shadow-md" aria-hidden="true">
              <polygon points="32,8 56,20 32,32 8,20" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
              <polygon points="8,20 32,32 32,56 8,44" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
              <polygon points="56,20 32,32 32,56 56,44" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
            </svg>
            <svg viewBox="0 0 76 64" className="h-11 w-13 sm:h-14 sm:w-16 drop-shadow-md" aria-hidden="true">
              <polygon points="36,12 68,22 36,34 6,22" fill="#A7F3D0" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
              <polygon points="6,22 36,34 36,54 6,42" fill="#34D399" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
              <polygon points="68,22 36,34 36,54 68,42" fill="#059669" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
            </svg>
            <svg viewBox="0 0 68 64" className="h-11 w-12 sm:h-14 sm:w-15 drop-shadow-md" aria-hidden="true">
              <polygon points="20,12 52,18 32,32" fill="#FDE68A" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
              <polygon points="20,12 32,32 28,54 10,44" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
              <polygon points="52,18 32,32 28,54 58,42" fill="#D97706" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
            </svg>
            <svg viewBox="0 0 64 64" className="h-11 w-11 sm:h-14 sm:w-14 drop-shadow-md" aria-hidden="true">
              <polygon points="32,8 8,44 34,56" fill="#DDD6FE" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
              <polygon points="32,8 34,56 56,40" fill="#8B5CF6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
              <line x1="32" y1="8" x2="32" y2="42" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="3 3" strokeOpacity="0.85" />
            </svg>
          </div>

          <div
            className={`inline-flex items-center gap-3 rounded-2xl border ${palette.badgeBorder} ${palette.badgeBg} px-5 py-3.5 text-white shadow-lg`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
              {palette.icon}
            </div>
            <div className="text-left">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/85">
                {transition.subtitle}
              </p>
              <h2 className="font-display text-lg sm:text-2xl font-extrabold leading-tight text-white">
                {transition.title}
              </h2>
            </div>
          </div>

          <p className="mt-3 text-xs sm:text-sm font-bold text-white/85">
            Kubus · Balok · Prisma · Limas
          </p>
        </div>

        <div className="relative z-20">
          <div
            className={`h-4 sm:h-5 w-full border-t-2 border-white/50 bg-gradient-to-r ${palette.barBg} shadow-md`}
          >
            <div
              className="h-full w-full opacity-35"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(-45deg, #0F172A 0, #0F172A 10px, transparent 10px, transparent 20px)',
              }}
            />
          </div>

          <div className="pointer-events-none absolute left-1/2 top-full -translate-x-1/2 flex flex-col items-center">
            <div className="h-4 w-1.5 rounded-b bg-amber-300 shadow" />
            <svg viewBox="0 0 36 36" className="h-8 w-8 drop-shadow-md" aria-hidden="true">
              <polygon points="18,2 33,10 18,18 3,10" fill="#FDE68A" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
              <polygon points="3,10 18,18 18,34 3,26" fill="#F59E0B" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
              <polygon points="33,10 18,18 18,34 33,26" fill="#D97706" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-[10%] sm:bottom-[12%] z-30 flex justify-center">
        <div className="geo-trans-walker relative flex flex-col items-center">
          <div className="absolute -bottom-2 h-3.5 w-20 rounded-full bg-slate-950/30" />
          <BlockyCharacterSvg isTeacher={isTeacher} animMode="shutter" />
        </div>
      </div>
    </div>
  );
};
