import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Disc3,
  Hash,
  History,
  ListChecks,
  Minimize2,
  Plus,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';

interface FloatingSpinWheelProps {
  spinList: string[];
  historyList: string[];
  anchorTop?: boolean;
  onUpdateSpinList: (list: string[]) => void;
  onRecordWinner: (winnerIndex: number, winnerName: string) => void;
  onClearSpinList: () => void;
  onClearHistory: () => void;
}

const SLICE_COLORS = [
  '#0284C7',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#EF4444',
  '#4F46E5',
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArc,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

export const FloatingSpinWheel: React.FC<FloatingSpinWheelProps> = ({
  spinList,
  historyList,
  anchorTop = false,
  onUpdateSpinList,
  onRecordWinner,
  onClearSpinList,
  onClearHistory,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dockSide, setDockSide] = useState<'right' | 'left'>('right');
  const [activeTab, setActiveTab] = useState<'wheel' | 'list' | 'history'>('wheel');
  const [rawText, setRawText] = useState(() => spinList.join('\n'));
  const [quickInput, setQuickInput] = useState('');
  const [rangeCount, setRangeCount] = useState('30');
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winnerBanner, setWinnerBanner] = useState<{
    index: number;
    name: string;
  } | null>(null);
  const [emptyWarn, setEmptyWarn] = useState(false);

  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const currentParsed = rawText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .join('\n');
    const incoming = spinList.join('\n');
    if (currentParsed !== incoming) {
      setRawText(incoming);
    }
  }, [spinList, rawText]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleTextChange = (val: string) => {
    setRawText(val);
    const items = val
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    onUpdateSpinList(items);
  };

  const handleQuickAdd = () => {
    const trimmed = quickInput.trim();
    if (!trimmed) return;
    const nextList = [...spinList, trimmed];
    setRawText(nextList.join('\n'));
    onUpdateSpinList(nextList);
    setQuickInput('');
    setEmptyWarn(false);
  };

  const handleGenerateNumbers = () => {
    const parsed = parseInt(rangeCount, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(1, Math.min(50, parsed));
    const nextList = Array.from({ length: clamped }, (_, i) => String(i + 1));
    setRangeCount(String(clamped));
    setRawText(nextList.join('\n'));
    onUpdateSpinList(nextList);
    setEmptyWarn(false);
    setWinnerBanner(null);
  };

  const handleSpin = () => {
    if (isSpinning) return;
    if (spinList.length === 0) {
      setEmptyWarn(true);
      return;
    }
    setEmptyWarn(false);
    setWinnerBanner(null);
    setIsSpinning(true);

    const delta = Math.floor(Math.random() * 360) + 1800;
    const nextRot = rotation + delta;
    setRotation(nextRot);

    timeoutRef.current = window.setTimeout(() => {
      setIsSpinning(false);
      const step = 360 / spinList.length;
      const normalized = ((360 - (nextRot % 360)) % 360 + 360) % 360;
      const winIdx = Math.min(
        spinList.length - 1,
        Math.floor(normalized / step)
      );
      setWinnerBanner({ index: winIdx, name: spinList[winIdx] });
    }, 3050);
  };

  const count = spinList.length;
  const step = count > 0 ? 360 / count : 360;

  const positionClass = anchorTop
    ? dockSide === 'right'
      ? 'top-[calc(var(--app-header-h,3.5rem)+8px)] right-2.5 sm:right-3'
      : 'top-[calc(var(--app-header-h,3.5rem)+8px)] left-2.5 sm:left-3'
    : dockSide === 'right'
      ? 'bottom-2.5 sm:bottom-3 right-2.5 sm:right-3'
      : 'bottom-2.5 sm:bottom-3 left-2.5 sm:left-3';

  if (!isOpen) {
    return (
      <div className={`fixed ${positionClass} z-40`}>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="Buka Roda Undian Mini"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-lg ring-2 ring-white/80 transition hover:bg-indigo-700"
        >
          <Disc3
            className={`h-4 w-4 text-indigo-100 ${isSpinning ? 'animate-spin' : ''}`}
          />
          <span>Roda Undian</span>
          <span className="rounded-full bg-indigo-800 px-2 py-0.5 text-[11px] font-extrabold tabular-nums">
            {count}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`fixed ${positionClass} z-40 flex w-[min(328px,calc(100vw-20px))] max-h-[min(520px,calc(100dvh-84px))] flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl`}
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 px-3 py-2.5 text-white">
        <div className="flex items-center gap-1.5 min-w-0">
          <Disc3
            className={`h-4 w-4 shrink-0 text-indigo-100 ${
              isSpinning ? 'animate-spin' : ''
            }`}
          />
          <span className="truncate font-display text-xs sm:text-sm font-extrabold">
            Roda Undian Mini
          </span>
          <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums">
            {count}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              setDockSide((prev) => (prev === 'right' ? 'left' : 'right'))
            }
            title={
              dockSide === 'right' ? 'Pindah ke sisi kiri' : 'Pindah ke sisi kanan'
            }
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1 text-white/90 hover:bg-white/20 hover:text-white"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            title="Kecilkan panel"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1 text-white/90 hover:bg-white/20 hover:text-white"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1 border-b border-indigo-100 bg-indigo-50/70 p-1.5 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('wheel')}
          className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg py-1.5 transition-colors duration-150 ${
            activeTab === 'wheel'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-white hover:text-slate-900'
          }`}
        >
          <Disc3 className="h-3.5 w-3.5" />
          Putar
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('list')}
          className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg py-1.5 transition-colors duration-150 ${
            activeTab === 'list'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-white hover:text-slate-900'
          }`}
        >
          <ListChecks className="h-3.5 w-3.5" />
          Daftar ({count})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg py-1.5 transition-colors duration-150 ${
            activeTab === 'history'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-white hover:text-slate-900'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          Hasil ({historyList.length})
        </button>
      </div>

      {/* Body */}
      <div className="overflow-y-auto p-3">
        {activeTab === 'wheel' && (
          <div className="flex flex-col items-center">
            <div className="relative my-2 flex items-center justify-center">
              <div
                className="absolute -top-2.5 left-1/2 z-10 -translate-x-1/2"
                aria-hidden="true"
              >
                <div className="h-0 w-0 border-l-[9px] border-r-[9px] border-t-[18px] border-l-transparent border-r-transparent border-t-indigo-600 drop-shadow-sm" />
              </div>

              <div
                className="h-44 w-44 touch-none rounded-full border-4 border-slate-800 bg-slate-50 shadow-md overflow-hidden"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: 'transform 3s cubic-bezier(0.1, 0, 0.2, 1)',
                }}
              >
                <svg viewBox="0 0 200 200" className="h-full w-full">
                  {count === 0 ? (
                    <circle cx="100" cy="100" r="100" fill="#e2e8f0" />
                  ) : count === 1 ? (
                    <g>
                      <circle cx="100" cy="100" r="100" fill={SLICE_COLORS[0]} />
                      <text
                        x="100"
                        y="55"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="12"
                        fontWeight="700"
                      >
                        {spinList[0].slice(0, 14)}
                      </text>
                    </g>
                  ) : (
                    spinList.map((label, i) => {
                      const startAngle = i * step;
                      const endAngle = (i + 1) * step;
                      const midAngle = startAngle + step / 2;
                      const path = describeSlice(100, 100, 100, startAngle, endAngle);
                      const color = SLICE_COLORS[i % SLICE_COLORS.length];
                      const truncated =
                        label.length > 11 ? `${label.slice(0, 10)}…` : label;

                      return (
                        <g key={`${i}-${label}`}>
                          <path
                            d={path}
                            fill={color}
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                          />
                          <text
                            x="100"
                            y="100"
                            fill="#FFFFFF"
                            fontSize={count > 24 ? '5.2' : count > 10 ? '7.2' : '9.5'}
                            fontWeight="700"
                            textAnchor="end"
                            dominantBaseline="central"
                            transform={`rotate(${midAngle - 90}, 100, 100) translate(86, 0)`}
                          >
                            {truncated}
                          </text>
                        </g>
                      );
                    })
                  )}
                  <circle
                    cx="100"
                    cy="100"
                    r="13"
                    fill="#0f172a"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <circle cx="100" cy="100" r="4.5" fill="#f59e0b" />
                </svg>
              </div>
            </div>

            {emptyWarn && (
              <p className="mb-2 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-center text-xs font-bold text-rose-700">
                Daftar peserta kosong. Tambah nama di tab Daftar dulu.
              </p>
            )}

            {winnerBanner && (
              <div className="mb-2.5 w-full rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                  Hasil Terpilih
                </p>
                <p className="mt-0.5 font-display text-base font-extrabold text-slate-800 break-words">
                  {winnerBanner.name}
                </p>
                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onRecordWinner(winnerBanner.index, winnerBanner.name);
                      setWinnerBanner(null);
                    }}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Catat &amp; Keluarkan
                  </button>
                  <button
                    type="button"
                    onClick={() => setWinnerBanner(null)}
                    title="Tutup tanpa hapus dari roda"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex w-full gap-2">
              <button
                type="button"
                disabled={isSpinning}
                onClick={handleSpin}
                className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <RotateCw
                  className={`h-3.5 w-3.5 ${isSpinning ? 'animate-spin' : ''}`}
                />
                {isSpinning ? 'Memutar...' : 'Putar Roda'}
              </button>
              <button
                type="button"
                disabled={isSpinning || count === 0}
                onClick={() => {
                  setWinnerBanner(null);
                  onClearSpinList();
                }}
                title="Kosongkan daftar nama"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-2.5 text-slate-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'list' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleQuickAdd();
                  }
                }}
                placeholder="Tambah nama lalu Enter..."
                className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleQuickAdd}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-2.5 text-xs font-bold text-white transition hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </button>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-2.5 py-1.5">
              <Hash className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
              <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                Angka 1–
              </span>
              <input
                type="number"
                min={1}
                max={50}
                inputMode="numeric"
                value={rangeCount}
                onChange={(e) => setRangeCount(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleGenerateNumbers();
                  }
                }}
                aria-label="Jumlah angka 1 sampai 50"
                className="w-14 rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-center text-xs font-bold text-slate-800 tabular-nums focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleGenerateNumbers}
                disabled={
                  !rangeCount ||
                  Number.isNaN(parseInt(rangeCount, 10))
                }
                className="ml-auto inline-flex min-h-[34px] shrink-0 items-center rounded-lg bg-indigo-600 px-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-40 whitespace-nowrap"
              >
                Isi
              </button>
            </div>

            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder="Satu nama per baris..."
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-extrabold text-slate-800">
                Riwayat Hasil Undian
              </span>
              {historyList.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex min-h-[32px] items-center gap-1 text-xs font-bold text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              )}
            </div>

            {historyList.length === 0 ? (
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs sm:text-sm text-slate-500">
                Belum ada hasil undian tercatat.
              </p>
            ) : (
              <ol className="max-h-56 space-y-1 overflow-y-auto pl-5 list-decimal text-xs sm:text-sm text-slate-700">
                {historyList.map((item, idx) => (
                  <li key={`${idx}-${item}`} className="font-semibold">
                    {item}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
