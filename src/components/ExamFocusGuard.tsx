import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  KeyRound,
  Lock,
  Maximize,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { playSoundTone } from '../utils/soundFx';

interface ExamFocusGuardProps {
  active: boolean;
  folderName: string;
  expectedPassword: string;
  isTeacherPreview?: boolean;
  onExitExam: () => void;
  onReturnToTeacher?: () => void;
}

type ViolationReason =
  | 'visibility'
  | 'blur'
  | 'fullscreen'
  | 'floating-window'
  | 'shortcut';

interface KeyboardLockNavigator extends Navigator {
  keyboard?: {
    lock?: (keyCodes?: string[]) => Promise<void>;
    unlock?: () => void;
  };
}

function playWarningTone() {
  playSoundTone(true, 620, 0.16, 'triangle', 0.45);
  window.setTimeout(() => playSoundTone(true, 380, 0.22, 'triangle', 0.45), 140);
}

function reasonText(reason: ViolationReason | null): string {
  switch (reason) {
    case 'visibility':
      return 'Anda meninggalkan layar kuis. Tetap berada di halaman ini sampai kuis selesai.';
    case 'blur':
      return 'Fokus layar kuis terganggu oleh aplikasi atau jendela lain.';
    case 'floating-window':
      return 'Ukuran layar berubah menjadi lebih kecil. Kembalikan ke tampilan layar penuh untuk melanjutkan.';
    case 'fullscreen':
      return 'Mode layar penuh ditutup sebelum kuis selesai.';
    case 'shortcut':
      return 'Pintasan keyboard yang tidak diizinkan terdeteksi.';
    default:
      return 'Fokus layar kuis terganggu.';
  }
}

export const ExamFocusGuard: React.FC<ExamFocusGuardProps> = ({
  active,
  folderName,
  expectedPassword,
  isTeacherPreview = false,
  onExitExam,
  onReturnToTeacher,
}) => {
  const [sessionEntered, setSessionEntered] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [violationCount, setViolationCount] = useState(0);
  const [lockedReason, setLockedReason] = useState<ViolationReason | null>(null);
  const [windowTooSmall, setWindowTooSmall] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [showPinHintModal, setShowPinHintModal] = useState(false);

  const wasFullscreenRef = useRef(false);
  const guardEnteredFullscreenRef = useRef(false);
  const keyboardLockedByGuardRef = useRef(false);
  const prevActiveRef = useRef(false);
  const baselineRef = useRef<{ w: number; h: number } | null>(null);
  const lastTriggerAtRef = useRef(0);
  const blurTimerRef = useRef<number | null>(null);

  const tryEnterFullscreenAndKeyboardLock = useCallback(async () => {
    try {
      if (
        document.fullscreenEnabled &&
        !document.fullscreenElement &&
        document.documentElement.requestFullscreen
      ) {
        await document.documentElement.requestFullscreen({
          navigationUI: 'hide',
        } as FullscreenOptions);
        if (document.fullscreenElement === document.documentElement) {
          guardEnteredFullscreenRef.current = true;
        }
      }
    } catch {
      // WebView or iOS might disallow programmatic fullscreen; focus guard still enforces locks
    }

    try {
      const nav = navigator as KeyboardLockNavigator;
      if (nav.keyboard?.lock) {
        await nav.keyboard.lock([
          'Escape',
          'Tab',
          'MetaLeft',
          'MetaRight',
          'AltLeft',
          'AltRight',
          'F11',
          'F12',
        ]);
        keyboardLockedByGuardRef.current = true;
      }
    } catch {
      // Keyboard Lock API optional
    }

    setIsFullscreen(Boolean(document.fullscreenElement));
    wasFullscreenRef.current = Boolean(document.fullscreenElement);
  }, []);

  const exitFullscreenQuietly = useCallback(() => {
    if (keyboardLockedByGuardRef.current) {
      try {
        const nav = navigator as KeyboardLockNavigator;
        nav.keyboard?.unlock?.();
      } catch {
        // ignore
      }
      keyboardLockedByGuardRef.current = false;
    }
    if (guardEnteredFullscreenRef.current) {
      guardEnteredFullscreenRef.current = false;
      try {
        if (
          document.fullscreenElement === document.documentElement &&
          document.exitFullscreen
        ) {
          void document.exitFullscreen().catch(() => {});
        }
      } catch {
        // ignore
      }
    }
  }, []);

  // Reset guard state only on real transitions (never exit pre-existing App fullscreen when folderName changes while inactive)
  useEffect(() => {
    const wasActive = prevActiveRef.current;
    prevActiveRef.current = active;

    if (!active) {
      setSessionEntered(false);
      setViolationCount(0);
      setLockedReason(null);
      setWindowTooSmall(false);
      setPinOpen(false);
      setPinInput('');
      setPinError('');
      wasFullscreenRef.current = false;
      baselineRef.current = null;
      if (wasActive) {
        exitFullscreenQuietly();
      }
      return;
    }

    // Attempt capturing baseline dimensions
    baselineRef.current = {
      w: Math.max(window.innerWidth, window.screen?.availWidth ? Math.min(window.innerWidth, window.screen.availWidth) : window.innerWidth),
      h: Math.max(window.innerHeight, window.screen?.availHeight ? Math.min(window.innerHeight, window.screen.availHeight) : window.innerHeight),
    };
  }, [active, folderName, exitFullscreenQuietly]);

  useEffect(() => {
    return () => {
      exitFullscreenQuietly();
    };
  }, [exitFullscreenQuietly]);

  const registerViolation = useCallback(
    (reason: ViolationReason) => {
      if (!active || !sessionEntered) return;
      const now = Date.now();
      if (now - lastTriggerAtRef.current < 450) {
        setLockedReason((prev) => prev ?? reason);
        return;
      }
      lastTriggerAtRef.current = now;
      setViolationCount((c) => c + 1);
      setLockedReason(reason);
      playWarningTone();
    },
    [active, sessionEntered]
  );

  // Enforce CSS body lock (no text select, no pull-to-refresh) + interaction & focus listeners
  useEffect(() => {
    if (!active || !sessionEntered) return;

    const prevUserSelect = document.body.style.userSelect;
    const prevWebkitUserSelect = (
      document.body.style as CSSStyleDeclaration & { webkitUserSelect?: string }
    ).webkitUserSelect;
    const prevOverscroll = document.documentElement.style.overscrollBehavior;

    document.body.style.userSelect = 'none';
    (
      document.body.style as CSSStyleDeclaration & { webkitUserSelect?: string }
    ).webkitUserSelect = 'none';
    document.documentElement.style.overscrollBehavior = 'none';

    const checkFloatingOrSplitWindow = () => {
      const sw = window.screen?.availWidth || window.innerWidth;
      const sh = window.screen?.availHeight || window.innerHeight;
      const iw = window.innerWidth;
      const ih = window.innerHeight;

      // Update baseline when window grows (e.g. rotated or maximized)
      if (!baselineRef.current || iw >= baselineRef.current.w * 0.96 && ih >= baselineRef.current.h * 0.96) {
        baselineRef.current = { w: iw, h: ih };
      }

      const ratioW = sw > 0 ? iw / sw : 1;
      const ratioH = sh > 0 ? ih / sh : 1;
      const baseRatioW = baselineRef.current.w > 0 ? iw / baselineRef.current.w : 1;
      const baseRatioH = baselineRef.current.h > 0 ? ih / baselineRef.current.h : 1;

      // Detect Android split screen or floating window (sharp shrink, avoiding false-positives when soft keyboard opens while typing)
      const activeTag = document.activeElement?.tagName;
      const isTypingInInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
      const widthIntact = iw >= baselineRef.current.w * 0.92;

      const shrunkWidth = ratioW < 0.72 || baseRatioW < 0.72;
      const shrunkHeight =
        !(isTypingInInput && widthIntact) && (ratioH < 0.66 || baseRatioH < 0.66);

      const shrunk = shrunkWidth || shrunkHeight;
      setWindowTooSmall(shrunk);
      if (shrunk) {
        registerViolation('floating-window');
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        registerViolation('visibility');
      }
    };

    const handleWindowBlur = () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      blurTimerRef.current = window.setTimeout(() => {
        if (!document.hasFocus() || document.hidden) {
          registerViolation('blur');
        }
      }, 120);
    };

    const handlePageHide = () => {
      registerViolation('visibility');
    };

    const handleFullscreenChange = () => {
      const currentFs = Boolean(document.fullscreenElement);
      setIsFullscreen(currentFs);
      if (wasFullscreenRef.current && !currentFs) {
        registerViolation('fullscreen');
      }
      wasFullscreenRef.current = currentFs;
    };

    const handleResize = () => {
      checkFloatingOrSplitWindow();
    };

    const handleContextMenu = (e: Event) => {
      e.preventDefault();
    };

    const handleClipboard = (e: Event) => {
      e.preventDefault();
    };

    const handleBeforePrint = (e: Event) => {
      e.preventDefault();
      registerViolation('shortcut');
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      const key = e.key.toLowerCase();
      if (e.key === 'F12' || e.key === 'F11' || e.key === 'F5') {
        e.preventDefault();
        registerViolation('shortcut');
        return;
      }

      if (
        (e.ctrlKey || e.metaKey) &&
        ['c', 'v', 'x', 'u', 's', 'p', 'r', 't', 'w', 'n', 'i', 'j', 'k'].includes(
          key
        )
      ) {
        // Allow standard typing/backspace in short answer input, block copy/paste/devtools/tab shortcuts
        if (isEditable && ['a'].includes(key)) return;
        e.preventDefault();
        if (['t', 'w', 'n', 'p', 'u', 'i', 'j'].includes(key)) {
          registerViolation('shortcut');
        }
      }

      if (e.altKey && (key === 'tab' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        registerViolation('shortcut');
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('resize', handleResize);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleClipboard);
    document.addEventListener('cut', handleClipboard);
    document.addEventListener('paste', handleClipboard);
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      document.body.style.userSelect = prevUserSelect;
      (
        document.body.style as CSSStyleDeclaration & { webkitUserSelect?: string }
      ).webkitUserSelect = prevWebkitUserSelect ?? '';
      document.documentElement.style.overscrollBehavior = prevOverscroll;

      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleClipboard);
      document.removeEventListener('cut', handleClipboard);
      document.removeEventListener('paste', handleClipboard);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [active, sessionEntered, registerViolation]);

  if (!active) return null;

  const handleStartLockedExam = async () => {
    await tryEnterFullscreenAndKeyboardLock();
    baselineRef.current = {
      w: window.innerWidth,
      h: window.innerHeight,
    };
    setSessionEntered(true);
  };

  const handleResumeExam = async () => {
    await tryEnterFullscreenAndKeyboardLock();
    const sw = window.screen?.availWidth || window.innerWidth;
    const sh = window.screen?.availHeight || window.innerHeight;
    if (window.innerWidth < sw * 0.72 || window.innerHeight < sh * 0.65) {
      setWindowTooSmall(true);
      setLockedReason('floating-window');
      return;
    }
    setWindowTooSmall(false);
    setLockedReason(null);
  };

  const handleVerifyTeacherPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === expectedPassword) {
      setPinError('');
      setPinOpen(false);
      setPinInput('');
      setViolationCount(0);
      setLockedReason(null);
      void handleResumeExam();
    } else {
      setPinError('Sandi guru salah.');
    }
  };

  // Pre-exam Focus Gate (captures user gesture for true fullscreen + keyboard lock)
  if (!sessionEntered) {
    return (
      <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/75 p-4">
        <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-center font-display text-xl font-extrabold text-slate-900">
            Mode Fokus Kuis
          </h2>
          <p className="mt-1 text-center text-sm font-bold text-emerald-600">
            Paket: {folderName}
          </p>

          <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">
            <p className="font-extrabold text-slate-900">Aturan Kuis:</p>
            <ul className="list-disc space-y-1.5 pl-4">
              <li>Kuis berjalan dalam mode layar penuh.</li>
              <li>Fitur salin, tempel, dan klik kanan dinonaktifkan sementara.</li>
              <li>
                Berpindah aplikasi atau membuka jendela lain akan mengunci layar kuis dan dicatat sebagai pelanggaran.
              </li>
            </ul>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void handleStartLockedExam()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              <ShieldCheck className="h-4 w-4" />
              Mulai Kuis
            </button>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onExitExam}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Kembali
              </button>
              {isTeacherPreview && onReturnToTeacher && (
                <button
                  type="button"
                  onClick={onReturnToTeacher}
                  className="flex-1 min-h-[44px] rounded-xl bg-amber-400 px-3 py-2 text-sm font-extrabold text-slate-900 shadow-sm hover:bg-amber-500"
                >
                  Kembali ke Guru
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Require Teacher PIN if violations >= 3
  const requirePinUnlock = !isTeacherPreview && violationCount >= 3;

  return (
    <>
      {/* Persistent Top Guard Strip */}
      <div className="sticky top-[var(--app-header-h,3rem)] z-30 flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-1.5 text-white">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
          <Lock className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          <span>Mode Fokus Aktif</span>
          <span
            className={`rounded-lg px-2 py-0.5 text-xs font-extrabold tabular-nums ${
              violationCount > 0
                ? 'bg-rose-600 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            Pelanggaran: {violationCount}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!isFullscreen && (
            <button
              type="button"
              onClick={() => void tryEnterFullscreenAndKeyboardLock()}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-amber-400 px-2.5 py-1 text-xs font-extrabold text-slate-900 hover:bg-amber-300"
            >
              <Maximize className="h-3.5 w-3.5" />
              Layar Penuh
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPinHintModal(true)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/20"
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Kunci Perangkat</span>
            <span className="sm:hidden">Info</span>
          </button>
        </div>
      </div>

      {/* Violation Lock Overlay */}
      {lockedReason !== null && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/85 p-4">
          <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-rose-200 bg-white p-6 shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-center font-display text-xl font-extrabold text-rose-600">
              Kuis Dikunci Sementara
            </h2>
            <p className="mt-1 text-center text-sm font-bold text-slate-500">
              Pelanggaran ke-{violationCount}
            </p>

            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm leading-relaxed text-rose-700">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <p>{reasonText(lockedReason)}</p>
              </div>
              {windowTooSmall && (
                <p className="mt-2 font-bold text-rose-700">
                  Tutup jendela lain terlebih dahulu agar tampilan kembali layar penuh.
                </p>
              )}
            </div>

            {requirePinUnlock || pinOpen ? (
              <form onSubmit={handleVerifyTeacherPin} className="mt-4 space-y-2.5">
                <p className="text-sm font-bold text-slate-900">
                  {requirePinUnlock
                    ? 'Pelanggaran mencapai batas. Masukkan sandi guru untuk melanjutkan kuis:'
                    : 'Masukkan sandi guru:'}
                </p>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-slate-500 shrink-0" />
                  <input
                    type="password"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Sandi guru..."
                    className="min-w-0 min-h-[44px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                {pinError && (
                  <p className="text-sm font-bold text-rose-600">{pinError}</p>
                )}
                <div className="flex gap-2.5">
                  <button
                    type="submit"
                    className="flex-1 min-h-[44px] rounded-xl bg-sky-600 px-3 py-2 text-sm font-bold text-white shadow-sm hover:bg-sky-700"
                  >
                    Buka Kunci
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exitFullscreenQuietly();
                      onExitExam();
                    }}
                    className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Keluar Kuis
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleResumeExam()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-sky-700"
                >
                  <Maximize className="h-4 w-4" />
                  Kembali ke Kuis
                </button>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      exitFullscreenQuietly();
                      onExitExam();
                    }}
                    className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Keluar Kuis
                  </button>
                  <button
                    type="button"
                    onClick={() => setPinOpen(true)}
                    className="flex-1 min-h-[44px] rounded-xl bg-amber-400 px-3 py-2 text-sm font-extrabold text-slate-900 shadow-sm hover:bg-amber-500"
                  >
                    Sandi Guru
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Device Screen Pinning Guide Modal */}
      {showPinHintModal && (
        <div className="fixed inset-0 z-[96] flex items-center justify-center bg-slate-900/65 p-4">
          <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <h3 className="font-display text-base font-extrabold text-slate-900">
              Kunci Layar di Perangkat
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Agar siswa tetap berada di halaman kuis selama pengerjaan, aktifkan fitur{' '}
              <strong className="text-slate-900">Sematkan Aplikasi</strong> pada pengaturan perangkat:
            </p>
            <ol className="mt-2.5 list-decimal space-y-1.5 pl-4 text-sm leading-relaxed text-slate-600">
              <li>
                Buka <strong>Setelan</strong> &rarr; <strong>Keamanan</strong> &rarr; aktifkan{' '}
                <strong>Sematkan Aplikasi</strong>.
              </li>
              <li>
                Buka daftar aplikasi terbaru, lalu pilih ikon <strong>Sematkan</strong> pada{' '}
                <strong>Math Edu</strong>.
              </li>
              <li>
                Layar akan tetap terkunci di kuis sampai kunci perangkat dibuka kembali.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowPinHintModal(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-sky-700"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
