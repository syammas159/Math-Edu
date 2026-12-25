import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Box,
  Compass,
  Disc3,
  Gem,
  GraduationCap,
  Lightbulb,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BlockyCharacterSvg } from './GeometryTransitionOverlay';

export interface TutorialBulletItem {
  label: string;
  detail: string;
}

export interface TutorialFeatureOverviewItem {
  key: 'materials' | 'quiz' | 'adventure' | 'treasure' | 'spin' | '3d';
  name: string;
  roleDesc: string;
}

export interface TutorialChoiceButton {
  label: string;
  tone?: 'emerald' | 'orange' | 'sky';
  onClick: () => void;
}

export interface TeacherTutorialOverlayProps {
  open: boolean;
  stepNumber: number;
  totalSteps: number;
  targetId: string | null;
  allowSpotlightInteraction?: boolean;
  allowModalPassthrough?: boolean;
  isTeacherAvatar?: boolean;
  celebrationBanner?: boolean;
  kicker: string;
  title: string;
  description: string;
  bullets?: TutorialBulletItem[];
  featureOverview?: TutorialFeatureOverviewItem[];
  nextLabel?: string;
  choiceButtons?: TutorialChoiceButton[];
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  canPrev?: boolean;
  onPrev?: () => void;
  onNext: () => void;
  onClose: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleTarget(targetId: string | null): HTMLElement | null {
  if (!targetId || typeof document === 'undefined') return null;
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-tutorial-id="${targetId}"]`)
  );
  for (const el of nodes) {
    const r = el.getBoundingClientRect();
    if (r.width > 4 && r.height > 4) return el;
  }
  return null;
}

const FEATURE_ICON_MAP: Record<
  TutorialFeatureOverviewItem['key'],
  { icon: React.ReactNode; cardCls: string; iconCls: string }
> = {
  materials: {
    icon: <BookOpen className="h-4 w-4" />,
    cardCls: 'border-sky-200 bg-sky-50/90',
    iconCls: 'bg-sky-600 text-white',
  },
  quiz: {
    icon: <GraduationCap className="h-4 w-4" />,
    cardCls: 'border-emerald-200 bg-emerald-50/90',
    iconCls: 'bg-emerald-600 text-white',
  },
  adventure: {
    icon: <Compass className="h-4 w-4" />,
    cardCls: 'border-orange-200 bg-orange-50/90',
    iconCls: 'bg-orange-600 text-white',
  },
  treasure: {
    icon: <Gem className="h-4 w-4" />,
    cardCls: 'border-purple-200 bg-purple-50/90',
    iconCls: 'bg-violet-600 text-white',
  },
  spin: {
    icon: <Disc3 className="h-4 w-4" />,
    cardCls: 'border-indigo-200 bg-indigo-50/90',
    iconCls: 'bg-indigo-600 text-white',
  },
  '3d': {
    icon: <Box className="h-4 w-4" />,
    cardCls: 'border-amber-200 bg-amber-50/90',
    iconCls: 'bg-amber-500 text-white',
  },
};

export const TeacherTutorialOverlay: React.FC<TeacherTutorialOverlayProps> = ({
  open,
  stepNumber,
  totalSteps,
  targetId,
  allowSpotlightInteraction = false,
  allowModalPassthrough = false,
  isTeacherAvatar = true,
  celebrationBanner = false,
  kicker,
  title,
  description,
  bullets,
  featureOverview,
  nextLabel = 'Lanjutkan',
  choiceButtons,
  secondaryAction,
  canPrev = false,
  onPrev,
  onNext,
  onClose,
}) => {
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [vp, setVp] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  useEffect(() => {
    if (!open) {
      setRect(null);
      return;
    }

    let rafId: number | null = null;
    let settleTimer: number | null = null;
    let retryTimer: number | null = null;
    let ro: ResizeObserver | null = null;

    const measure = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setVp({ w, h });

      const el = findVisibleTarget(targetId);
      if (!el) {
        setRect(null);
        return;
      }

      const raw = el.getBoundingClientRect();
      const pad = 8;
      const left = Math.max(4, raw.left - pad);
      const top = Math.max(4, raw.top - pad);
      const right = Math.min(w - 4, raw.right + pad);
      const bottom = Math.min(h - 4, raw.bottom + pad);
      setRect({
        left,
        top,
        width: Math.max(24, right - left),
        height: Math.max(24, bottom - top),
      });
    };

    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measure();
      });
    };

    const scrollTargetIntoComfortableView = (targetEl: HTMLElement) => {
      try {
        const r = targetEl.getBoundingClientRect();
        const headerOffset = 64;
        const marginBottom = 24;
        const alreadyVisible =
          r.top >= headerOffset && r.bottom <= window.innerHeight - marginBottom;
        if (!alreadyVisible) {
          targetEl.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
            inline: 'nearest',
          });
        }
      } catch {
        // Ignore on unsupported environments
      }
    };

    const el = findVisibleTarget(targetId);
    if (el) {
      scrollTargetIntoComfortableView(el);
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(scheduleMeasure);
        ro.observe(el);
      }
    } else if (targetId) {
      // Retry shortly after modal / tab switches mount into the DOM
      retryTimer = window.setTimeout(() => {
        const delayed = findVisibleTarget(targetId);
        if (delayed) {
          scrollTargetIntoComfortableView(delayed);
        }
        measure();
      }, 90);
    }

    measure();
    settleTimer = window.setTimeout(measure, 340);

    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('orientationchange', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, true);
    window.visualViewport?.addEventListener('resize', scheduleMeasure);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      ro?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('orientationchange', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure, true);
      window.visualViewport?.removeEventListener('resize', scheduleMeasure);
    };
  }, [open, targetId, stepNumber]);

  if (!open) return null;

  const isCenteredOverview = Boolean(
    !targetId && ((featureOverview && featureOverview.length > 0) || celebrationBanner)
  );

  const isShortViewport = vp.h <= 520;
  const headerElHeight =
    typeof document !== 'undefined'
      ? Math.round(document.querySelector('.app-header')?.getBoundingClientRect().height ?? 52)
      : 52;

  // Determine free space above (below sticky header) vs below the spotlighted element so the bubble avoids covering it
  let dockPosition: 'top' | 'bottom' | 'center' = 'bottom';
  if (isCenteredOverview) {
    dockPosition = 'center';
  } else if (rect) {
    const spaceTop = Math.max(0, rect.top - headerElHeight - 8);
    const spaceBottom = Math.max(0, vp.h - (rect.top + rect.height) - 8);
    if (allowModalPassthrough) {
      dockPosition = spaceBottom >= 150 || spaceBottom >= spaceTop ? 'bottom' : 'top';
    } else {
      dockPosition = spaceTop > spaceBottom + 28 ? 'top' : 'bottom';
    }
  }

  const pointerCls = allowModalPassthrough ? 'pointer-events-none' : 'pointer-events-auto';

  return (
    <div
      className="fixed inset-0 z-[55] pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-label={`Tutorial Guru: ${title}`}
    >
      {/* Dimmed Backdrop (cut cleanly into 4 panes around target spotlight when present) */}
      {rect && !allowModalPassthrough ? (
        <>
          {/* Top dim pane */}
          <div
            className={`fixed left-0 top-0 right-0 bg-slate-950/60 transition-all duration-200 ${pointerCls}`}
            style={{ height: `${Math.max(0, rect.top)}px` }}
          />
          {/* Bottom dim pane */}
          <div
            className={`fixed left-0 right-0 bottom-0 bg-slate-950/60 transition-all duration-200 ${pointerCls}`}
            style={{
              top: `${Math.min(vp.h, rect.top + rect.height)}px`,
            }}
          />
          {/* Left dim pane */}
          <div
            className={`fixed left-0 bg-slate-950/60 transition-all duration-200 ${pointerCls}`}
            style={{
              top: `${rect.top}px`,
              height: `${rect.height}px`,
              width: `${Math.max(0, rect.left)}px`,
            }}
          />
          {/* Right dim pane */}
          <div
            className={`fixed right-0 bg-slate-950/60 transition-all duration-200 ${pointerCls}`}
            style={{
              top: `${rect.top}px`,
              height: `${rect.height}px`,
              left: `${Math.min(vp.w, rect.left + rect.width)}px`,
            }}
          />

          {/* Optional shield over the highlighted target when explaining without editing */}
          {!allowSpotlightInteraction && (
            <div
              className="fixed pointer-events-auto cursor-default"
              style={{
                left: `${rect.left}px`,
                top: `${rect.top}px`,
                width: `${rect.width}px`,
                height: `${rect.height}px`,
              }}
            />
          )}

          {/* Animated Spotlight Border Ring */}
          <div
            className="geo-tut-spotlight-ring fixed pointer-events-none rounded-2xl border-2 border-amber-300 transition-all duration-200"
            style={{
              left: `${rect.left}px`,
              top: `${rect.top}px`,
              width: `${rect.width}px`,
              height: `${rect.height}px`,
            }}
          />
        </>
      ) : (
        <div
          className={`fixed inset-0 bg-slate-950/62 transition-opacity duration-200 ${
            allowModalPassthrough ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        />
      )}

      {/* Roblox Character + Speech Bubble */}
      <div
        className={`fixed inset-x-0 z-[75] flex justify-center px-2.5 sm:px-4 pointer-events-none ${
          dockPosition === 'center'
            ? 'inset-y-0 items-center py-3'
            : dockPosition === 'top'
              ? 'top-[calc(var(--app-header-h,3.5rem)+0.5rem)] items-start'
              : 'bottom-2 sm:bottom-4 items-end'
        }`}
      >
        <div
          className={`pointer-events-auto flex w-full items-end gap-2 sm:gap-3 ${
            isCenteredOverview ? 'max-w-3xl' : 'max-w-xl'
          }`}
        >
          {/* Karakter Roblox Panduan */}
          <div className="geo-tut-bob relative hidden sm:flex shrink-0 flex-col items-center select-none">
            <div className="absolute -bottom-1 h-2.5 w-14 rounded-full bg-slate-950/35" />
            <BlockyCharacterSvg
              isTeacher={isTeacherAvatar}
              animMode="idle"
              className={`overflow-visible drop-shadow-2xl ${
                isShortViewport ? 'h-20 w-16' : 'h-24 w-20 sm:h-32 sm:w-24'
              }`}
            />
          </div>

          {/* Speech Bubble */}
          <div
            className={`relative flex-1 min-w-0 rounded-2xl border-2 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[min(calc(100dvh-var(--app-header-h,3.5rem)-1rem),590px)] ${
              isTeacherAvatar ? 'border-orange-300' : 'border-emerald-300'
            }`}
          >
            {/* Bubble tail pointing toward Roblox character on >= sm */}
            <div
              aria-hidden="true"
              className={`hidden sm:block absolute -left-2.5 bottom-7 h-4 w-4 rotate-45 border-b-2 border-l-2 bg-white ${
                isTeacherAvatar ? 'border-orange-300' : 'border-emerald-300'
              }`}
            />

            {/* Header Strip */}
            <div
              className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 text-white shrink-0 ${
                celebrationBanner
                  ? 'border-amber-200 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500'
                  : isTeacherAvatar
                    ? 'border-orange-100 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500'
                    : 'border-emerald-100 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {/* Mobile mini Roblox avatar shown when side character is hidden on narrow phones */}
                <div className="flex sm:hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 overflow-hidden">
                  <BlockyCharacterSvg
                    isTeacher={isTeacherAvatar}
                    animMode="idle"
                    className="h-8 w-7 overflow-visible"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-100 truncate">
                    {kicker}
                  </p>
                  <p className="font-mono text-xs font-bold text-white/95 tabular-nums">
                    {celebrationBanner
                      ? 'Seluruh Panduan Tuntas'
                      : `Langkah ${stepNumber} / ${totalSteps}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                title="Tutup Tutorial"
                aria-label="Tutup Tutorial"
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white hover:bg-white/25 shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto px-4 py-3 sm:px-5 sm:py-4 space-y-2.5">
              {celebrationBanner && (
                <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 px-3.5 py-2 text-amber-900">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-900 shadow-sm">
                    <Award className="h-5 w-5" />
                  </div>
                  <p className="text-xs sm:text-sm font-extrabold">
                    Selamat! Semua 6 fitur utama Math Edu telah berhasil kamu pelajari.
                  </p>
                </div>
              )}

              <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                {title}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-700">
                {description}
              </p>

              {bullets && bullets.length > 0 && (
                <ul className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs sm:text-sm">
                  {bullets.map((b, idx) => (
                    <li key={idx} className="leading-snug text-slate-700">
                      <span className="font-extrabold text-slate-900">
                        {b.label}:{' '}
                      </span>
                      <span>{b.detail}</span>
                    </li>
                  ))}
                </ul>
              )}

              {featureOverview && featureOverview.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 pt-1">
                  {featureOverview.map((feat) => {
                    const meta = FEATURE_ICON_MAP[feat.key];
                    return (
                      <div
                        key={feat.key}
                        className={`flex items-start gap-2.5 rounded-xl border p-2.5 ${meta.cardCls}`}
                      >
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-sm ${meta.iconCls}`}
                        >
                          {meta.icon}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 leading-tight">
                            {feat.name}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                            {feat.roleDesc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/90 px-3.5 py-2.5 sm:px-5 shrink-0">
              <div className="flex items-center gap-2">
                {canPrev && onPrev && (
                  <button
                    type="button"
                    onClick={onPrev}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Sebelumnya</span>
                  </button>
                )}
                {secondaryAction && (
                  <button
                    type="button"
                    onClick={secondaryAction.onClick}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 hover:bg-amber-100 whitespace-nowrap"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>{secondaryAction.label}</span>
                  </button>
                )}
              </div>

              {choiceButtons && choiceButtons.length > 0 ? (
                <div className="ml-auto flex flex-wrap items-center gap-2">
                  {choiceButtons.map((btn, idx) => {
                    const cls =
                      btn.tone === 'emerald'
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : btn.tone === 'orange'
                          ? 'bg-orange-600 text-white hover:bg-orange-700'
                          : 'bg-sky-600 text-white hover:bg-sky-700';
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={btn.onClick}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-extrabold shadow-sm whitespace-nowrap ${cls}`}
                      >
                        {btn.tone === 'emerald' ? (
                          <GraduationCap className="h-4 w-4" />
                        ) : btn.tone === 'orange' ? (
                          <ShieldCheck className="h-4 w-4" />
                        ) : null}
                        <span>{btn.label}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onNext}
                  className={`ml-auto inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-sm whitespace-nowrap ${
                    isTeacherAvatar
                      ? 'bg-orange-600 hover:bg-orange-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  <span>{nextLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
