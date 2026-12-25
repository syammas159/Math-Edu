import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Gem,
  KeyRound,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TreasureConfig, TreasureFolder } from '../types/ludoEdu';
import { MathText } from './MathText';
import { AlertDialog } from './AppDialogs';
import {
  playChestOpenSound,
  playErrorTone,
  playVictoryFanfare,
  startBackgroundMusic,
  stopBackgroundMusic,
} from '../utils/soundFx';

interface TreasurePlayerProps {
  folderName: string;
  folder: TreasureFolder;
  onUpdateConfig?: (nextCfg: TreasureConfig) => void;
  onExit: () => void;
}

const GEM_PALETTES = [
  { main: '#1D4E89', light: '#EEF4FA', dark: '#163D6B', label: 'Safir Biru' },
  { main: '#1E6F43', light: '#EDF7F1', dark: '#144D2E', label: 'Zamrud Hijau' },
  { main: '#A62626', light: '#FDF1F1', dark: '#7D1B1B', label: 'Rubi Merah' },
  { main: '#C27803', light: '#FEF7E6', dark: '#8A5402', label: 'Topaz Emas' },
  { main: '#1D4E89', light: '#BFD6EC', dark: '#102E52', label: 'Kristal Biru' },
  { main: '#C27803', light: '#FDEFC7', dark: '#784902', label: 'Amber Kuning' },
];

const ClosedChestSvg: React.FC<{ idSuffix: number }> = ({ idSuffix }) => (
  <svg
    key={`closed-chest-${idSuffix}`}
    viewBox="0 0 120 96"
    className="h-24 w-28"
    aria-hidden="true"
  >
    <ellipse cx="60" cy="87" rx="46" ry="6" fill="#D6D3C8" />
    <path
      d="M16 44 C16 20, 32 14, 60 14 C88 14, 104 20, 104 44 Z"
      fill="#B45309"
      stroke="#5C2808"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path d="M19 36 H101" stroke="#5C2808" strokeWidth="1.5" opacity="0.4" />
    <rect
      x="16"
      y="44"
      width="88"
      height="40"
      rx="5"
      fill="#92400E"
      stroke="#5C2808"
      strokeWidth="2.4"
    />
    <line x1="18" y1="58" x2="102" y2="58" stroke="#5C2808" strokeWidth="1.4" opacity="0.4" />
    <line x1="18" y1="71" x2="102" y2="71" stroke="#5C2808" strokeWidth="1.4" opacity="0.4" />
    <path
      d="M27 18 V84 H37 V16 Q32 16 27 18 Z"
      fill="#C27803"
      stroke="#784902"
      strokeWidth="1.5"
    />
    <path
      d="M83 16 V84 H93 V18 Q88 16 83 16 Z"
      fill="#C27803"
      stroke="#784902"
      strokeWidth="1.5"
    />
    <rect
      x="14"
      y="41"
      width="92"
      height="8.5"
      rx="3"
      fill="#C27803"
      stroke="#784902"
      strokeWidth="1.6"
    />
    <rect
      x="50"
      y="37"
      width="20"
      height="22"
      rx="4"
      fill="#FEF7E6"
      stroke="#784902"
      strokeWidth="2"
    />
    <circle cx="60" cy="46.5" r="3.4" fill="#1E242B" />
    <path d="M58.4 48 L57.5 54 H62.5 L61.6 48 Z" fill="#1E242B" />
  </svg>
);

const OpenChestSvg: React.FC<{
  idSuffix: number;
  gem: (typeof GEM_PALETTES)[number];
}> = ({ idSuffix, gem }) => (
  <svg
    key={`open-chest-${idSuffix}`}
    viewBox="0 0 120 98"
    className="h-24 w-28"
    aria-hidden="true"
  >
    <ellipse cx="60" cy="89" rx="46" ry="6" fill="#D6D3C8" />
    <circle cx="60" cy="40" r="34" fill="#FEF7E6" />
    <path
      d="M19 46 L23 18 C25 10, 38 7, 60 7 C82 7, 95 10, 97 18 L101 46 Z"
      fill="#78350F"
      stroke="#5C2808"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M25 45 L28 21 C30 15, 42 13, 60 13 C78 13, 90 15, 92 21 L95 45 Z"
      fill="#1D4E89"
    />
    <path
      d="M19 45 Q60 39 101 45"
      fill="none"
      stroke="#C27803"
      strokeWidth="3.2"
    />
    <ellipse cx="42" cy="45" rx="9" ry="5.5" fill="#C27803" stroke="#784902" strokeWidth="1.2" />
    <ellipse cx="78" cy="45" rx="9" ry="5.5" fill="#C27803" stroke="#784902" strokeWidth="1.2" />
    <ellipse cx="52" cy="42" rx="10" ry="6" fill="#FDEFC7" stroke="#784902" strokeWidth="1.2" />
    <ellipse cx="69" cy="42" rx="10" ry="6" fill="#FDEFC7" stroke="#784902" strokeWidth="1.2" />
    <g transform="translate(60, 31)">
      <polygon
        points="-13,-4 -7,-13 7,-13 13,-4 0,14"
        fill={gem.main}
        stroke={gem.dark}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <polygon points="-7,-13 7,-13 4,-4 -4,-4" fill={gem.light} />
      <polygon points="-13,-4 -4,-4 0,14" fill={gem.dark} opacity="0.25" />
      <polygon points="13,-4 4,-4 0,14" fill={gem.dark} opacity="0.35" />
    </g>
    <rect
      x="16"
      y="48"
      width="88"
      height="38"
      rx="5"
      fill="#92400E"
      stroke="#5C2808"
      strokeWidth="2.4"
    />
    <rect x="27" y="48" width="10" height="38" fill="#C27803" stroke="#784902" strokeWidth="1.4" />
    <rect x="83" y="48" width="10" height="38" fill="#C27803" stroke="#784902" strokeWidth="1.4" />
    <rect x="14" y="46" width="92" height="6.5" rx="2.5" fill="#C27803" stroke="#784902" strokeWidth="1.5" />
    <rect x="52" y="49" width="16" height="13" rx="3" fill="#FEF7E6" stroke="#784902" strokeWidth="1.6" />
    <circle cx="60" cy="55.5" r="2.2" fill="#1E242B" />
  </svg>
);

export const TreasurePlayer: React.FC<TreasurePlayerProps> = ({
  folderName,
  folder,
  onUpdateConfig,
  onExit,
}) => {
  const boxes = folder.boxes;
  const config = folder.config || { mode: '1', soundEnabled: true };
  const mode = config.mode || '1';
  const [soundOn, setSoundOn] = useState(config.soundEnabled !== false);

  useEffect(() => {
    setSoundOn(config.soundEnabled !== false);
  }, [config.soundEnabled]);

  useEffect(() => {
    const owner = 'treasure-player';
    if (soundOn) {
      startBackgroundMusic(owner, 'treasure');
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

  const [opened, setOpened] = useState<boolean[]>(() =>
    Array(boxes.length).fill(false)
  );
  // Mode 1 (popup modal)
  const [modalBoxIdx, setModalBoxIdx] = useState<number | null>(null);
  const [modalInput, setModalInput] = useState('');
  // Mode 2 (inline simultaneous boxes)
  const [inlineActive, setInlineActive] = useState<boolean[]>(() =>
    Array(boxes.length).fill(false)
  );
  const [inlineInputs, setInlineInputs] = useState<string[]>(() =>
    Array(boxes.length).fill('')
  );
  const [inlineErrors, setInlineErrors] = useState<(string | null)[]>(() =>
    Array(boxes.length).fill(null)
  );

  const [alertState, setAlertState] = useState<{
    open: boolean;
    title: string;
    message: string;
    reopenModalIdx?: number | null;
  }>({ open: false, title: '', message: '' });

  const openedCount = opened.filter(Boolean).length;
  const progressPct =
    boxes.length > 0 ? Math.round((openedCount / boxes.length) * 100) : 0;
  const allOpened = boxes.length > 0 && openedCount === boxes.length;

  const handleResetAll = () => {
    setOpened(Array(boxes.length).fill(false));
    setInlineActive(Array(boxes.length).fill(false));
    setInlineInputs(Array(boxes.length).fill(''));
    setInlineErrors(Array(boxes.length).fill(null));
    setModalBoxIdx(null);
    setModalInput('');
  };

  const handleBoxClick = (idx: number) => {
    if (opened[idx]) return;
    if (mode === '1') {
      setModalInput('');
      setModalBoxIdx(idx);
    } else {
      setInlineActive((prev) => prev.map((v, i) => (i === idx ? true : v)));
      setInlineErrors((prev) => prev.map((v, i) => (i === idx ? null : v)));
    }
  };

  const checkMode1Answer = (e: React.FormEvent) => {
    e.preventDefault();
    if (modalBoxIdx === null) return;
    const idx = modalBoxIdx;
    const inputClean = modalInput.trim().toLowerCase();
    const correctClean = (boxes[idx]?.jawaban || '').trim().toLowerCase();

    if (!inputClean) {
      setModalBoxIdx(null);
      setAlertState({
        open: true,
        title: 'Perhatian',
        message: 'Kamu belum mengisi jawaban!',
        reopenModalIdx: idx,
      });
      return;
    }

    setModalBoxIdx(null);
    if (inputClean === correctClean) {
      const nextOpened = opened.map((v, i) => (i === idx ? true : v));
      setOpened(nextOpened);
      if (nextOpened.every(Boolean)) {
        playVictoryFanfare(true);
      } else {
        playChestOpenSound(true);
      }
      setAlertState({
        open: true,
        title: 'Berhasil Terbuka!',
        message: `Peti nomor ${idx + 1} terbuka dan harta karun berhasil ditemukan.`,
      });
    } else {
      playErrorTone(true);
      setAlertState({
        open: true,
        title: 'Belum Tepat',
        message: 'Kunci peti belum cocok. Silakan coba lagi!',
      });
    }
  };

  const checkInlineAnswer = (idx: number, e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const inputClean = (inlineInputs[idx] || '').trim().toLowerCase();
    const correctClean = (boxes[idx]?.jawaban || '').trim().toLowerCase();

    if (!inputClean) {
      setInlineErrors((prev) =>
        prev.map((v, i) => (i === idx ? 'Isi jawaban dulu!' : v))
      );
      return;
    }

    if (inputClean === correctClean) {
      const nextOpened = opened.map((v, i) => (i === idx ? true : v));
      setOpened(nextOpened);
      if (nextOpened.every(Boolean)) {
        playVictoryFanfare(true);
      } else {
        playChestOpenSound(true);
      }
      setInlineActive((prev) => prev.map((v, i) => (i === idx ? false : v)));
      setInlineErrors((prev) => prev.map((v, i) => (i === idx ? null : v)));
    } else {
      playErrorTone(true);
      setInlineErrors((prev) =>
        prev.map((v, i) => (i === idx ? 'Jawaban Salah!' : v))
      );
      window.setTimeout(() => {
        setInlineActive((prev) => prev.map((v, i) => (i === idx ? false : v)));
        setInlineInputs((prev) => prev.map((v, i) => (i === idx ? '' : v)));
        setInlineErrors((prev) => prev.map((v, i) => (i === idx ? null : v)));
      }, 1000);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-3 sm:px-4 pt-3 pb-16 sm:py-6">
      <div className="overflow-hidden rounded-2xl border border-purple-300/80 bg-gradient-to-b from-purple-50/95 via-violet-50/90 to-indigo-100/80 shadow-sm">
        {/* Banner Header */}
        <div
          data-tutorial-id="tutorial-treasure-banner"
          className="bg-gradient-to-r from-purple-500 to-violet-600 px-5 py-4 sm:px-6 sm:py-5 text-white"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">
                <Gem className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-wider text-purple-100">
                  Papan Peti Harta Karun
                </p>
                <h1 className="mt-0.5 text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate">
                  {folderName}
                </h1>
                <p className="mt-0.5 text-sm text-purple-100">
                  {mode === '1'
                    ? 'Ketuk peti untuk menjawab soal dan membuka harta karun.'
                    : 'Ketuk peti untuk membuka kotak jawaban langsung.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="rounded-xl bg-white/15 px-4 py-1.5 text-center border border-white/20">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-purple-100">
                  Terbuka
                </p>
                <p className="text-base font-extrabold tabular-nums text-white">
                  {openedCount} / {boxes.length}
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleSound}
                title={soundOn ? 'Matikan musik latar (suara sentuhan tetap aktif)' : 'Nyalakan musik latar'}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors duration-150 ${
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
                <span className="hidden sm:inline">
                  {soundOn ? 'Musik Nyala' : 'Musik Mati'}
                </span>
              </button>
              {openedCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  title="Tutup kembali semua peti"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-slate-700 shadow-sm hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Ulangi</span>
                </button>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full rounded-full bg-amber-300 transition-colors duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {allOpened && (
            <div className="mb-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 sm:flex-row">
              <div className="flex items-center gap-3 text-center sm:text-left">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                  <Trophy className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-800">
                    Selamat! Semua Peti Terbuka
                  </h2>
                  <p className="text-sm font-semibold text-emerald-700">
                    Seluruh {boxes.length} harta karun berhasil ditemukan.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700"
              >
                <RotateCcw className="h-4 w-4" />
                Main Lagi
              </button>
            </div>
          )}

          {/* Treasure Chest Grid */}
          <div
            data-tutorial-id="tutorial-treasure-grid"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {boxes.map((box, idx) => {
              const isOpen = opened[idx];
              const isInline = mode === '2' && inlineActive[idx] && !isOpen;
              const errMsg = inlineErrors[idx];
              const gem = GEM_PALETTES[idx % GEM_PALETTES.length];

              if (isOpen) {
                return (
                  <div
                    key={idx}
                    className="relative flex min-h-[196px] sm:min-h-[216px] flex-col items-center justify-between overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center shadow-sm"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-0.5 text-xs font-extrabold text-white tabular-nums">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        #{idx + 1}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-slate-700">
                        <Sparkles className="h-3 w-3 text-amber-500" />
                        {gem.label}
                      </span>
                    </div>

                    <div className="my-1 flex items-center justify-center">
                      <OpenChestSvg idSuffix={idx} gem={gem} />
                    </div>

                    <div className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2">
                      <p className="text-xs sm:text-sm font-extrabold text-emerald-700">
                        Harta Karun Ditemukan
                      </p>
                      {box.jawaban && (
                        <p className="mt-0.5 text-xs font-semibold text-slate-500 truncate">
                          Kunci:{' '}
                          <span className="font-bold text-slate-800">
                            <MathText text={box.jawaban} />
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                );
              }

              if (isInline) {
                return (
                  <form
                    key={idx}
                    onSubmit={(e) => checkInlineAnswer(idx, e)}
                    className="relative flex min-h-[196px] sm:min-h-[216px] flex-col justify-between rounded-2xl border border-purple-300 bg-purple-50/70 p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-0.5 text-xs font-extrabold text-white tabular-nums">
                        <KeyRound className="h-3.5 w-3.5" />
                        Peti #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setInlineActive((prev) =>
                            prev.map((v, i) => (i === idx ? false : v))
                          )
                        }
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-white hover:text-violet-600"
                        title="Tutup soal"
                        aria-label="Tutup soal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="my-2 max-h-24 overflow-y-auto rounded-xl border border-purple-200 bg-white p-2.5 text-center text-sm font-bold leading-relaxed text-slate-800">
                      <MathText text={box.soal || 'Pertanyaan belum diatur.'} />
                    </div>

                    <div className="space-y-2">
                      <input
                        type="text"
                        autoFocus
                        value={errMsg || inlineInputs[idx] || ''}
                        onChange={(e) => {
                          const v = e.target.value;
                          setInlineErrors((prev) =>
                            prev.map((err, i) => (i === idx ? null : err))
                          );
                          setInlineInputs((prev) =>
                            prev.map((inp, i) => (i === idx ? v : inp))
                          );
                        }}
                        placeholder="Ketik jawaban..."
                        className={`w-full min-h-[44px] rounded-xl border px-3 py-1.5 text-center text-sm font-bold focus:outline-none ${
                          errMsg
                            ? 'border-rose-400 bg-rose-50 text-rose-700'
                            : 'border-slate-300 bg-white text-slate-800 focus:border-violet-500'
                        }`}
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-1 rounded-xl bg-violet-600 px-2 py-1 text-xs font-extrabold text-white shadow-sm hover:bg-violet-700"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Buka Peti
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setInlineActive((prev) =>
                              prev.map((v, i) => (i === idx ? false : v))
                            )
                          }
                          className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-2 py-1 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  </form>
                );
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleBoxClick(idx)}
                  className="feature-pop group relative flex min-h-[196px] sm:min-h-[216px] flex-col items-center justify-between overflow-hidden rounded-2xl border border-amber-300/80 bg-gradient-to-b from-amber-50 via-orange-50/95 to-yellow-100/85 p-4 text-center shadow-sm hover:border-amber-400 hover:from-amber-100/80"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-0.5 text-xs font-extrabold text-white tabular-nums">
                      Peti #{idx + 1}
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-200 bg-white text-amber-600">
                      <Lock className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="my-1 flex items-center justify-center">
                    <ClosedChestSvg idSuffix={idx} />
                  </div>

                  <span className="inline-flex w-full min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs sm:text-sm font-extrabold text-white shadow-sm transition-colors duration-150 group-hover:bg-amber-600">
                    <KeyRound className="h-4 w-4 shrink-0" />
                    <span>Buka Peti</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onExit}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-extrabold text-slate-700 hover:bg-slate-50"
            >
              Selesai &amp; Kembali ke Daftar
            </button>
          </div>
        </div>
      </div>

      {/* Mode 1 Pop-up Treasure Lock Modal */}
      {modalBoxIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={checkMode1Answer}
            className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="bg-gradient-to-r from-purple-500 to-violet-600 px-5 py-4 text-center text-white">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 text-white">
                <KeyRound className="h-6 w-6" />
              </div>
              <h2 className="mt-2.5 text-lg font-extrabold">
                Peti Nomor {modalBoxIdx + 1}
              </h2>
              <p className="text-sm font-medium text-purple-100">
                Jawab pertanyaan untuk membuka kunci peti
              </p>
            </div>

            <div className="p-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-sm sm:text-base font-bold leading-relaxed text-slate-800">
                <MathText
                  text={
                    boxes[modalBoxIdx]?.soal || 'Pertanyaan belum diatur oleh guru.'
                  }
                />
              </div>
              <input
                type="text"
                autoFocus
                value={modalInput}
                onChange={(e) => setModalInput(e.target.value)}
                placeholder="Ketik jawaban kamu..."
                className="mt-4 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-center text-sm font-bold text-slate-800 focus:border-violet-500 focus:outline-none"
              />
              <div className="mt-4 flex flex-col gap-2.5">
                <button
                  type="submit"
                  className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-extrabold text-white shadow-sm hover:bg-violet-700"
                >
                  <KeyRound className="h-4 w-4" />
                  Buka Peti
                </button>
                <button
                  type="button"
                  onClick={() => setModalBoxIdx(null)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-extrabold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <AlertDialog
        open={alertState.open}
        title={alertState.title}
        message={alertState.message}
        onClose={() => {
          const reopen = alertState.reopenModalIdx;
          setAlertState({ open: false, title: '', message: '' });
          if (reopen !== undefined && reopen !== null) {
            setModalBoxIdx(reopen);
          }
        }}
      />
    </div>
  );
};
