import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { QuizConfig, QuizFolder } from '../types/ludoEdu';
import { MathText } from './MathText';
import {
  playErrorTone,
  playSuccessChime,
  playVictoryFanfare,
  startBackgroundMusic,
  stopBackgroundMusic,
} from '../utils/soundFx';

interface QuizPlayerProps {
  folderName: string;
  folder: QuizFolder;
  onUpdateConfig?: (nextCfg: QuizConfig) => void;
  onExit: () => void;
}

interface MiniAlertState {
  title: string;
  text: string;
  btnText: string;
  action?: 'finish' | 'none';
}

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'] as const;

const OPTION_PALETTES = [
  {
    badge: 'border border-emerald-200 bg-emerald-50 text-emerald-700',
    idle: 'border-slate-200 bg-white text-slate-800 hover:border-emerald-400 hover:bg-emerald-50/70',
  },
  {
    badge: 'border border-sky-200 bg-sky-50 text-sky-700',
    idle: 'border-slate-200 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-50/70',
  },
  {
    badge: 'border border-amber-200 bg-amber-50 text-amber-700',
    idle: 'border-slate-200 bg-white text-slate-800 hover:border-amber-400 hover:bg-amber-50/70',
  },
  {
    badge: 'border border-purple-200 bg-purple-50 text-purple-700',
    idle: 'border-slate-200 bg-white text-slate-800 hover:border-purple-400 hover:bg-purple-50/70',
  },
  {
    badge: 'border border-indigo-200 bg-indigo-50 text-indigo-700',
    idle: 'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/70',
  },
] as const;

function getDurationSeconds(config: QuizConfig): number {
  const mult = config.unit === 'menit' ? 60 : config.unit === 'jam' ? 3600 : 1;
  return Math.max(1, (config.duration || 60) * mult);
}

function formatTimeDisplay(ts: number): string {
  const safe = Math.max(0, ts);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function buildOrder(len: number, shuffle: boolean): number[] {
  const arr = Array.from({ length: len }, (_, i) => i);
  if (shuffle) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }
  return arr;
}

const TrophyIllustration: React.FC<{ passed: boolean }> = ({ passed }) => (
  <svg
    viewBox="0 0 120 96"
    className="mx-auto h-20 w-24"
    aria-hidden="true"
  >
    {passed ? (
      <>
        <circle cx="60" cy="44" r="36" fill="#FEF3C7" />
        <path d="M38 22h44v18c0 14-9 24-22 24s-22-10-22-24V22z" fill="#F59E0B" stroke="#B45309" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M38 28H26c0 10 5 16 12 16" fill="none" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M82 28h12c0 10-5 16-12 16" fill="none" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="53" y="64" width="14" height="12" rx="2" fill="#D97706" />
        <rect x="40" y="74" width="40" height="10" rx="4" fill="#92400E" />
        <path d="M60 30l3.5 7 7.5 1-5.5 5.2 1.3 7.3L60 47l-6.8 3.5 1.3-7.3L49 38l7.5-1z" fill="#FEF3C7" />
      </>
    ) : (
      <>
        <circle cx="60" cy="48" r="36" fill="#E0F2FE" />
        <path d="M60 16l9 18 20 3-14.5 14 3.5 20L60 61.5 42 71l3.5-20L31 37l20-3z" fill="#0284C7" stroke="#0369A1" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="60" cy="46" r="8" fill="#FEF3C7" />
      </>
    )}
  </svg>
);

const HeaderCubeMotif: React.FC = () => (
  <svg
    viewBox="0 0 110 72"
    className="hidden sm:block h-12 w-20 shrink-0"
    aria-hidden="true"
  >
    <polygon points="35,20 65,8 95,20 65,32" fill="#FEF3C7" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
    <polygon points="35,20 65,32 65,62 35,50" fill="#A7F3D0" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
    <polygon points="65,32 95,20 95,50 65,62" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

export const QuizPlayer: React.FC<QuizPlayerProps> = ({
  folderName,
  folder,
  onUpdateConfig,
  onExit,
}) => {
  const config = folder.config;
  const questions = folder.questions;
  const totalSoal = questions.length;
  const isSplit = config.displayMode === 'split';
  const [soundOn, setSoundOn] = useState(config.soundEnabled !== false);
  const [runSeed, setRunSeed] = useState(0);

  useEffect(() => {
    setSoundOn(config.soundEnabled !== false);
  }, [config.soundEnabled]);

  useEffect(() => {
    const owner = 'quiz-player';
    if (soundOn) {
      startBackgroundMusic(owner, 'quiz');
    } else {
      stopBackgroundMusic(owner);
    }
    return () => stopBackgroundMusic(owner);
  }, [soundOn]);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    onUpdateConfig?.({ ...config, soundEnabled: next });
  };

  // Build randomized or sequential question orders + shuffled options per run
  const { questionOrder, shuffledOptions } = useMemo(() => {
    const shuffle = config.shuffleMode === 'yes';
    const o1 = buildOrder(totalSoal, shuffle);
    const o2 = buildOrder(totalSoal, shuffle);

    const buildOpts = (order: number[]) =>
      order.map((qIdx) => {
        const raw = [...(questions[qIdx]?.opsi || [])];
        if (shuffle) {
          for (let i = raw.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [raw[i], raw[j]] = [raw[j], raw[i]];
          }
        }
        return raw;
      });

    return {
      questionOrder: { 1: o1, 2: o2 } as Record<1 | 2, number[]>,
      shuffledOptions: { 1: buildOpts(o1), 2: buildOpts(o2) } as Record<1 | 2, string[][]>,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.shuffleMode, questions, totalSoal, runSeed]);

  const [activeIndex, setActiveIndex] = useState<Record<1 | 2, number>>({ 1: 0, 2: 0 });
  const [userAnswers, setUserAnswers] = useState<Record<1 | 2, (string | null)[]>>(() => ({
    1: Array(totalSoal).fill(null),
    2: Array(totalSoal).fill(null),
  }));
  const [isLocked, setIsLocked] = useState<Record<1 | 2, boolean>>({ 1: false, 2: false });
  const [finished, setFinished] = useState<Record<1 | 2, boolean>>({ 1: false, 2: false });
  const [timeLeft, setTimeLeft] = useState<Record<1 | 2, number>>(() => {
    const init = getDurationSeconds(config);
    return { 1: init, 2: init };
  });
  const [miniAlert, setMiniAlert] = useState<Record<1 | 2, MiniAlertState | null>>({
    1: null,
    2: null,
  });
  const [autoNextCountdown, setAutoNextCountdown] = useState<number | null>(null);

  const handleRestartQuiz = () => {
    const init = getDurationSeconds(config);
    setRunSeed((s) => s + 1);
    setActiveIndex({ 1: 0, 2: 0 });
    setUserAnswers({
      1: Array(totalSoal).fill(null),
      2: Array(totalSoal).fill(null),
    });
    setIsLocked({ 1: false, 2: false });
    setFinished({ 1: false, 2: false });
    setTimeLeft({ 1: init, 2: init });
    setMiniAlert({ 1: null, 2: null });
    setAutoNextCountdown(null);
  };

  // Refs for synchronous access in intervals & keyboard handlers
  const stateRef = useRef({
    activeIndex,
    userAnswers,
    isLocked,
    finished,
  });
  stateRef.current = { activeIndex, userAnswers, isLocked, finished };

  const computePlayerStats = useCallback(
    (p: 1 | 2) => {
      let score = 0;
      let maxScore = 0;
      let correctCount = 0;
      let answeredCount = 0;
      let wrongCount = 0;
      let streak = 0;
      const scoreMode = config.scoreMode || 'general';
      const globalPoin = config.globalPoin || 10;

      for (let step = 0; step < totalSoal; step++) {
        const qIdx = questionOrder[p][step];
        const q = questions[qIdx];
        if (!q) continue;
        const bobot = scoreMode === 'specific' ? q.poin || 10 : globalPoin;
        maxScore += bobot;
        const ans = userAnswers[p][step];
        if (ans !== null) {
          answeredCount += 1;
          if (ans === q.benar) {
            score += bobot;
            correctCount += 1;
            streak += 1;
          } else {
            wrongCount += 1;
            streak = 0;
          }
        }
      }

      return { score, maxScore, correctCount, wrongCount, answeredCount, streak };
    },
    [config.globalPoin, config.scoreMode, questionOrder, questions, totalSoal, userAnswers]
  );

  const advanceNext = useCallback(() => {
    setAutoNextCountdown(null);
    const { activeIndex: curIdx } = stateRef.current;

    if (isSplit) {
      if (curIdx[1] < totalSoal - 1) {
        setActiveIndex({ 1: curIdx[1] + 1, 2: curIdx[2] + 1 });
        setIsLocked({ 1: false, 2: false });
        if (config.timerOn === 'on' && config.mode === '1') {
          const reset = getDurationSeconds(config);
          setTimeLeft({ 1: reset, 2: reset });
        }
      } else {
        playVictoryFanfare(true);
        setFinished({ 1: true, 2: true });
      }
    } else {
      if (curIdx[1] < totalSoal - 1) {
        setActiveIndex((prev) => ({ ...prev, 1: prev[1] + 1 }));
        setIsLocked((prev) => ({ ...prev, 1: false }));
        if (config.timerOn === 'on' && config.mode === '1') {
          const reset = getDurationSeconds(config);
          setTimeLeft((prev) => ({ ...prev, 1: reset }));
        }
      } else {
        playVictoryFanfare(true);
        setFinished((prev) => ({ ...prev, 1: true }));
      }
    }
  }, [config, isSplit, totalSoal]);

  const isTurnComplete = useMemo(() => {
    if (!isSplit) {
      return userAnswers[1][activeIndex[1]] !== null || isLocked[1];
    }
    if (config.duelType === 'rebutan') {
      return (
        userAnswers[1][activeIndex[1]] !== null ||
        userAnswers[2][activeIndex[2]] !== null ||
        (isLocked[1] && isLocked[2])
      );
    }
    return (
      (userAnswers[1][activeIndex[1]] !== null || isLocked[1]) &&
      (userAnswers[2][activeIndex[2]] !== null || isLocked[2])
    );
  }, [activeIndex, config.duelType, isLocked, isSplit, userAnswers]);

  // Auto-next timer effect
  useEffect(() => {
    if (!isTurnComplete || config.navMode !== 'auto') {
      setAutoNextCountdown(null);
      return;
    }
    if (finished[1] && (!isSplit || finished[2])) return;

    let remaining = Math.max(1, config.autoNextTimer || 3);
    setAutoNextCountdown(remaining);

    const id = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(id);
        advanceNext();
      } else {
        setAutoNextCountdown(remaining);
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [
    isTurnComplete,
    config.navMode,
    config.autoNextTimer,
    finished,
    isSplit,
    advanceNext,
  ]);

  // Per-player Timer effect (Mode 1 strict per question, Mode 2 total time)
  useEffect(() => {
    if (config.timerOn !== 'on') return;

    const players: (1 | 2)[] = isSplit ? [1, 2] : [1];
    const intervals: number[] = [];

    players.forEach((p) => {
      if (finished[p]) return;
      if (config.mode === '1' && (isLocked[p] || userAnswers[p][activeIndex[p]] !== null)) {
        return;
      }

      const id = window.setInterval(() => {
        setTimeLeft((prev) => {
          const nextVal = prev[p] - 1;
          if (nextVal <= 0) {
            window.clearInterval(id);
            setIsLocked((lk) => ({ ...lk, [p]: true }));
            if (config.mode === '1') {
              setMiniAlert((ma) => ({
                ...ma,
                [p]: {
                  title: 'Waktu Habis',
                  text: 'Waktu untuk menjawab soal ini habis. Jawaban dikunci.',
                  btnText: 'Lanjut',
                  action: 'none',
                },
              }));
            } else {
              setMiniAlert((ma) => ({
                ...ma,
                [p]: {
                  title: 'Kuis Selesai',
                  text: 'Waktu kuis telah habis. Sistem akan menghitung skor.',
                  btnText: 'Lihat Skor',
                  action: 'finish',
                },
              }));
            }
            return { ...prev, [p]: 0 };
          }
          return { ...prev, [p]: nextVal };
        });
      }, 1000);

      intervals.push(id);
    });

    return () => {
      intervals.forEach((id) => window.clearInterval(id));
    };
  }, [
    config.timerOn,
    config.mode,
    isSplit,
    finished,
    isLocked,
    userAnswers,
    activeIndex,
  ]);

  const handleSelectAnswer = useCallback(
    (p: 1 | 2, optionText: string) => {
      const { isLocked: lk, activeIndex: idx, finished: fin, userAnswers: ua } =
        stateRef.current;
      if (lk[p] || fin[p]) return;
      const step = idx[p];

      setUserAnswers((prev) => {
        const nextArr = [...prev[p]];
        nextArr[step] = optionText;
        return { ...prev, [p]: nextArr };
      });

      const qObj = questions[questionOrder[p][step]];
      if (config.showFeedback === 'yes' && qObj) {
        if (optionText === qObj.benar) {
          playSuccessChime(true);
        } else {
          playErrorTone(true);
        }
      }

      if (isSplit && config.duelType === 'rebutan') {
        const otherP: 1 | 2 = p === 1 ? 2 : 1;
        if (ua[otherP][idx[otherP]] === null) {
          setIsLocked((prev) => ({ ...prev, [otherP]: true }));
          setMiniAlert((prev) => ({
            ...prev,
            [otherP]: {
              title: 'Terkunci',
              text: 'Lawanmu lebih cepat menjawab soal ini!',
              btnText: 'OKE',
              action: 'none',
            },
          }));
        }
      }
    },
    [config.duelType, config.showFeedback, isSplit, questionOrder, questions]
  );

  // Keyboard shortcuts (1-5 for Player 1, 6-0 for Player 2)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      let p: 1 | 2 | null = null;
      let optIdx = -1;
      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        p = 1;
        optIdx = parseInt(e.key, 10) - 1;
      } else if (isSplit && ['6', '7', '8', '9', '0'].includes(e.key)) {
        p = 2;
        optIdx = e.key === '0' ? 4 : parseInt(e.key, 10) - 6;
      }

      if (p !== null && optIdx >= 0) {
        const step = stateRef.current.activeIndex[p];
        const opts = shuffledOptions[p][step];
        if (opts && opts[optIdx] !== undefined) {
          handleSelectAnswer(p, opts[optIdx]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectAnswer, isSplit, shuffledOptions]);

  const navigateNumber = (p: 1 | 2, targetStep: number) => {
    if (config.timerOn === 'on' && config.mode === '1') {
      setMiniAlert((prev) => ({
        ...prev,
        [p]: {
          title: 'Terkunci',
          text: 'Mode Ketat: Kerjakan soal secara berurutan.',
          btnText: 'OKE',
        },
      }));
      return;
    }
    if (isSplit && config.duelType === 'rebutan') {
      setMiniAlert((prev) => ({
        ...prev,
        [p]: {
          title: 'Terkunci',
          text: 'Mode Rebutan: Dilarang melompat nomor soal.',
          btnText: 'OKE',
        },
      }));
      return;
    }
    setActiveIndex((prev) => ({ ...prev, [p]: targetStep }));
    setIsLocked((prev) => ({ ...prev, [p]: false }));
  };

  const renderPlayerCard = (p: 1 | 2) => {
    const isP2 = isSplit && p === 2;
    const stats = computePlayerStats(p);
    const showFb = config.showFeedback === 'yes';

    if (finished[p]) {
      const pct = stats.maxScore > 0 ? Math.round((stats.score / stats.maxScore) * 100) : 0;
      const passed = pct >= 70;
      const praiseText =
        pct >= 90
          ? 'Luar biasa! Kamu sangat menguasai materi ini.'
          : pct >= 70
            ? 'Bagus sekali! Pertahankan semangat belajarmu.'
            : 'Tetap semangat! Coba ulangi untuk skor yang lebih tinggi.';

      return (
        <div
          className={`overflow-hidden rounded-2xl border shadow-sm ${
            passed
              ? 'border-emerald-300/80 bg-gradient-to-b from-emerald-50/95 via-teal-50/90 to-cyan-100/80'
              : 'border-sky-300/80 bg-gradient-to-b from-sky-50/95 via-blue-50/90 to-indigo-100/80'
          }`}
        >
          <div
            className={`px-6 pt-6 pb-5 text-center text-white ${
              passed
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
                : 'bg-gradient-to-r from-sky-500 to-blue-600'
            }`}
          >
            <TrophyIllustration passed={passed} />
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
              {isSplit ? `Hasil Pemain ${p}` : 'Kuis Selesai'}
            </h2>
            <p className="mt-1 text-sm font-medium text-white/90">
              {praiseText}
            </p>
          </div>

          <div className="p-6 text-center">
            <div className="flex items-baseline justify-center gap-1.5">
              <span
                className={`text-5xl sm:text-6xl font-extrabold tabular-nums ${
                  passed ? 'text-emerald-600' : 'text-sky-600'
                }`}
              >
                {stats.score}
              </span>
              <span className="text-xl font-bold text-slate-400 tabular-nums">
                / {stats.maxScore}
              </span>
            </div>

            <div className="mx-auto mt-4 h-3 w-full max-w-sm overflow-hidden rounded-full bg-slate-100 border border-slate-200">
              <div
                className={`h-full rounded-full transition-colors duration-150 ${
                  passed ? 'bg-emerald-500' : 'bg-sky-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="mt-5 grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200 py-3">
              <div>
                <p className="text-xl font-extrabold text-emerald-600 tabular-nums">
                  {stats.correctCount}
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-500">Benar</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-rose-600 tabular-nums">
                  {stats.wrongCount}
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-500">Salah</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-sky-600 tabular-nums">
                  {pct}%
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-500">Akurasi</p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              {(!isSplit || (finished[1] && finished[2])) && (
                <button
                  type="button"
                  onClick={handleRestartQuiz}
                  className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  Main Ulang
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700"
              >
                <Award className="h-4 w-4" />
                Kembali ke Daftar
              </button>
            </div>
          </div>
        </div>
      );
    }

    const step = activeIndex[p];
    const qIdx = questionOrder[p][step];
    const q = questions[qIdx];
    const options = shuffledOptions[p][step] || [];
    const selected = userAnswers[p][step];
    const isAnswered = selected !== null;
    const isCorrect = isAnswered && selected === q.benar;
    const bobotDisplay =
      config.scoreMode === 'specific' ? q.poin || 10 : config.globalPoin || 10;
    const isLast = step >= totalSoal - 1;
    const isUrgentTime =
      config.timerOn === 'on' && timeLeft[p] <= 5 && timeLeft[p] > 0 && !isLocked[p] && !isAnswered;
    const useTwoColOptions = !isSplit && options.length >= 4;

    return (
      <div
        className={`relative overflow-hidden rounded-2xl border shadow-sm ${
          isP2
            ? 'border-orange-300/80 bg-gradient-to-b from-orange-50/95 via-amber-50/90 to-yellow-100/75'
            : 'border-emerald-300/80 bg-gradient-to-b from-emerald-50/95 via-teal-50/90 to-cyan-100/75'
        }`}
      >
        {/* Mini Alert Overlay inside player panel */}
        {miniAlert[p] && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/65 p-4">
            <div className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xl">
              <h3 className="text-lg font-extrabold text-slate-800">
                {miniAlert[p]?.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">{miniAlert[p]?.text}</p>
              <button
                type="button"
                onClick={() => {
                  const action = miniAlert[p]?.action;
                  setMiniAlert((prev) => ({ ...prev, [p]: null }));
                  if (action === 'finish') {
                    playVictoryFanfare(true);
                    setFinished((prev) => ({ ...prev, [p]: true }));
                  }
                }}
                className="mt-4 w-full min-h-[44px] rounded-xl bg-emerald-600 px-4 py-2 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700"
              >
                {miniAlert[p]?.btnText}
              </button>
            </div>
          </div>
        )}

        {/* Strict 5s Countdown Overlay */}
        {isUrgentTime && config.mode === '1' && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <span className="text-8xl font-extrabold text-rose-500/20 tabular-nums">
              {timeLeft[p]}
            </span>
          </div>
        )}

        {/* Segmented Progress Track */}
        <div
          className={`flex gap-1.5 px-4 pt-3 pb-2.5 border-b border-slate-200 ${
            isP2 ? 'bg-orange-50' : 'bg-emerald-50/70'
          }`}
        >
          {questions.map((_, idx) => {
            const ans = userAnswers[p][idx];
            const isCurrent = idx === step;
            let segColor = 'bg-slate-200';
            if (isCurrent) {
              segColor = isP2 ? 'bg-orange-500' : 'bg-emerald-600';
            } else if (ans !== null) {
              if (showFb) {
                const targetQ = questions[questionOrder[p][idx]];
                segColor = ans === targetQ?.benar ? 'bg-emerald-500' : 'bg-rose-500';
              } else {
                segColor = 'bg-sky-500';
              }
            }
            return (
              <div
                key={idx}
                className={`h-2 flex-1 rounded-full transition-colors duration-150 ${segColor}`}
              />
            );
          })}
        </div>

        <div className="p-4 sm:p-6">
          {/* Player Metrics Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-2.5 text-sm text-slate-500">
              {isSplit && (
                <>
                  <span
                    className={`font-extrabold ${
                      isP2 ? 'text-orange-600' : 'text-emerald-600'
                    }`}
                  >
                    Pemain {p}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                </>
              )}
              <span className="font-extrabold text-slate-800 tabular-nums">
                Soal {step + 1}/{totalSoal}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-xs sm:text-sm font-semibold text-slate-500 tabular-nums">
                Bobot {bobotDisplay} poin
              </span>
              {config.timerOn === 'on' && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span
                    className={`inline-flex items-center gap-1 font-extrabold tabular-nums ${
                      isUrgentTime ? 'text-rose-600' : 'text-slate-800'
                    }`}
                  >
                    <Clock className={`h-4 w-4 ${isUrgentTime ? 'text-rose-600' : 'text-amber-500'}`} />
                    {formatTimeDisplay(timeLeft[p])}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3 text-sm font-bold tabular-nums">
              {showFb && (
                <>
                  <span className="font-extrabold text-emerald-700">
                    Skor {stats.score}
                  </span>
                  {stats.streak >= 2 && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1 font-extrabold text-orange-600">
                        <Flame className="h-4 w-4" />
                        {stats.streak} beruntun
                      </span>
                    </>
                  )}
                </>
              )}
              {!showFb && isAnswered && (
                <span className="inline-flex items-center gap-1 font-bold text-slate-500">
                  <Lock className="h-3.5 w-3.5" />
                  Terjawab
                </span>
              )}
            </div>
          </div>

          {/* Question Navigator Numbers */}
          <div data-tutorial-id={p === 1 ? 'tutorial-quiz-nav' : undefined} className="mt-3 flex flex-wrap gap-2">
            {questions.map((_, idx) => {
              const isActive = idx === step;
              const ans = userAnswers[p][idx];
              let btnStyle =
                'border-slate-200 bg-slate-50 text-slate-600 hover:bg-emerald-50 hover:border-emerald-300';
              if (isActive) {
                btnStyle = isP2
                  ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                  : 'border-emerald-600 bg-emerald-600 text-white shadow-sm';
              } else if (ans !== null) {
                if (showFb) {
                  const targetQ = questions[questionOrder[p][idx]];
                  if (ans === targetQ?.benar) {
                    btnStyle = 'border-emerald-300 bg-emerald-50 text-emerald-700';
                  } else {
                    btnStyle = 'border-rose-300 bg-rose-50 text-rose-700';
                  }
                } else {
                  btnStyle = 'border-sky-300 bg-sky-50 text-sky-700';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => navigateNumber(p, idx)}
                  className={`min-h-[44px] min-w-[44px] rounded-xl border px-2 text-xs sm:text-sm font-extrabold tabular-nums transition-colors duration-150 ${btnStyle}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Question Prompt Stage */}
          <div
            data-tutorial-id={p === 1 ? 'tutorial-quiz-stage' : undefined}
            className={`mt-4 rounded-2xl border p-4 sm:p-5 bg-white/85 ${
              isP2 ? 'border-orange-200/90' : 'border-emerald-200/90'
            }`}
          >
            {q.img && (
              <div className="mb-4 flex max-h-52 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
                <img
                  src={q.img}
                  alt={`Ilustrasi soal ${step + 1}`}
                  referrerPolicy="no-referrer"
                  className="max-h-48 object-contain"
                />
              </div>
            )}

            <p
              className={`text-xs sm:text-sm font-extrabold ${
                isP2 ? 'text-orange-600' : 'text-emerald-700'
              }`}
            >
              Pertanyaan {step + 1}
            </p>
            <div className="mt-1.5 text-left text-base sm:text-lg font-extrabold leading-relaxed text-slate-800">
              <MathText text={q.soal || '...'} />
            </div>
          </div>

          {/* Interactive Feedback Strip after answering */}
          {isAnswered && showFb && (
            <div
              className={`mt-3.5 flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-extrabold ${
                isCorrect
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span>
                    Benar! +{bobotDisplay} poin
                    {stats.streak >= 2 ? ` · ${stats.streak} jawaban benar beruntun.` : '.'}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                  <span>Belum tepat. Jawaban benar ditandai warna hijau di bawah.</span>
                </>
              )}
            </div>
          )}

          {/* Options Grid */}
          <div
            className={`mt-3.5 sm:mt-4 grid gap-2.5 sm:gap-3 ${
              useTwoColOptions ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            } ${isLocked[p] ? 'pointer-events-none opacity-60' : ''}`}
          >
            {options.map((optText, idx) => {
              const isChosen = selected === optText;
              const isCorrectOption = optText === q.benar;
              const shortcutKey =
                p === 1 ? String(idx + 1) : idx === 4 ? '0' : String(idx + 6);
              const palette = OPTION_PALETTES[idx % OPTION_PALETTES.length];
              const isOddLast = useTwoColOptions && options.length === 5 && idx === 4;

              let optClass: string = palette.idle;
              let badgeClass: string = palette.badge;
              let stateTag: React.ReactNode = null;

              if (showFb && isAnswered) {
                if (isCorrectOption) {
                  optClass =
                    'border-emerald-500 bg-emerald-50 text-slate-900 font-extrabold';
                  badgeClass = 'border border-emerald-600 bg-emerald-600 text-white';
                  stateTag = (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Benar
                    </span>
                  );
                } else if (isChosen && !isCorrectOption) {
                  optClass =
                    'border-rose-500 bg-rose-50 text-slate-900 font-extrabold';
                  badgeClass = 'border border-rose-600 bg-rose-600 text-white';
                  stateTag = (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-rose-700">
                      <XCircle className="h-4 w-4" />
                      Salah
                    </span>
                  );
                } else {
                  optClass =
                    'border-slate-200 bg-slate-50 text-slate-500 opacity-75';
                  badgeClass = 'border border-slate-200 bg-slate-200 text-slate-500';
                }
              } else if (isChosen) {
                optClass =
                  'border-sky-500 bg-sky-50 text-slate-900 font-extrabold';
                badgeClass = 'border border-sky-600 bg-sky-600 text-white';
                stateTag = (
                  <span className="shrink-0 text-xs font-extrabold text-sky-700">
                    Dipilih
                  </span>
                );
              }

              return (
                <button
                  key={`${step}-${idx}`}
                  type="button"
                  disabled={isLocked[p]}
                  onClick={() => handleSelectAnswer(p, optText)}
                  className={`feature-pop-sm flex min-h-[50px] sm:min-h-[56px] w-full items-center gap-2.5 sm:gap-3 rounded-xl border px-3 sm:px-4 py-2.5 sm:py-3 text-left text-sm sm:text-[15px] font-bold shadow-sm ${optClass} ${
                    isOddLast ? 'sm:col-span-2' : ''
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs sm:text-sm font-extrabold ${badgeClass}`}
                  >
                    {OPTION_LABELS[idx] ?? idx + 1}
                  </span>
                  <span className="min-w-0 flex-1 break-words">
                    <MathText text={optText} />
                  </span>
                  {stateTag ?? (
                    <kbd className="hidden sm:inline-flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-bold text-slate-500 tabular-nums">
                      {shortcutKey}
                    </kbd>
                  )}
                </button>
              );
            })}
          </div>

          {/* Bottom Next / Finish Action */}
          {isTurnComplete && (
            <div className="mt-5 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={advanceNext}
                className={`inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm sm:text-base font-extrabold text-white shadow-sm ${
                  isLast
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : isP2
                      ? 'bg-orange-500 hover:bg-orange-600'
                      : 'bg-sky-600 hover:bg-sky-700'
                }`}
              >
                <span>
                  {autoNextCountdown !== null
                    ? `Lanjut Otomatis (${autoNextCountdown})`
                    : isLast
                      ? 'Selesai & Lihat Skor'
                      : 'Soal Berikutnya'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`mx-auto w-full px-3 sm:px-4 pt-3 pb-16 sm:py-5 ${
        isSplit ? 'max-w-7xl' : 'max-w-3xl'
      }`}
    >
      {/* Quiz Stage Header */}
      <div
        data-tutorial-id="tutorial-quiz-header"
        className="mb-3 sm:mb-4 flex items-center justify-between gap-2.5 sm:gap-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-2.5 sm:px-5 sm:py-3.5 text-white shadow-md"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <HeaderCubeMotif />
          <div className="min-w-0">
            <h1 className="truncate text-lg sm:text-xl font-extrabold tracking-tight text-white">
              {folderName}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-white/90">
              <span className="inline-flex items-center gap-1">
                {isSplit && <Zap className="h-3.5 w-3.5 text-amber-300" />}
                {isSplit
                  ? config.duelType === 'rebutan'
                    ? 'Duel Cepat (Rebutan)'
                    : 'Duel 2 Pemain'
                  : 'Kuis Mandiri'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalSoal} Soal</span>
              {config.timerOn === 'on' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {config.mode === '1' ? 'Timer per Soal' : 'Timer Total'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleSound}
          title={soundOn ? 'Matikan musik latar (suara sentuhan tetap aktif)' : 'Nyalakan musik latar'}
          className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors duration-150 ${
            soundOn
              ? 'bg-white/20 text-white hover:bg-white/30'
              : 'bg-white text-slate-700 hover:bg-slate-50 shadow-sm'
          }`}
        >
          {soundOn ? (
            <Volume2 className="h-4 w-4 text-amber-200" />
          ) : (
            <VolumeX className="h-4 w-4 text-slate-500" />
          )}
          <span className="hidden sm:inline">{soundOn ? 'Musik Nyala' : 'Musik Mati'}</span>
        </button>
      </div>

      {isSplit ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 items-start">
          {renderPlayerCard(1)}
          {renderPlayerCard(2)}
        </div>
      ) : (
        renderPlayerCard(1)
      )}
    </div>
  );
};
