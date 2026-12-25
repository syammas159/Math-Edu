import React, { useEffect, useRef, useState } from 'react';
import { Hash, HelpCircle, History, Plus, RotateCw, Trash2 } from 'lucide-react';
import { AlertDialog, ConfirmDialog } from './AppDialogs';

interface SpinWheelViewProps {
  canEdit?: boolean;
  spinList: string[];
  historyList: string[];
  onUpdateSpinList: (list: string[]) => void;
  onRecordWinner: (winnerIndex: number, winnerName: string) => void;
  onClearSpinList: () => void;
  onClearHistory: () => void;
  onStartTutorial?: () => void;
}

const SLICE_COLORS = [
  '#0284C7', // Sky
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#EF4444', // Red
  '#4F46E5', // Indigo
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

export const SpinWheelView: React.FC<SpinWheelViewProps> = ({
  canEdit = true,
  spinList,
  historyList,
  onUpdateSpinList,
  onRecordWinner,
  onClearSpinList,
  onClearHistory,
  onStartTutorial,
}) => {
  const [rawText, setRawText] = useState(() => spinList.join('\n'));
  const [quickInput, setQuickInput] = useState('');
  const [rangeCount, setRangeCount] = useState('30');
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winnerPopup, setWinnerPopup] = useState<{
    index: number;
    name: string;
  } | null>(null);
  const [emptyAlert, setEmptyAlert] = useState(false);
  const [confirmClearList, setConfirmClearList] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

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
  };

  const handleGenerateNumbers = () => {
    const parsed = parseInt(rangeCount, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(1, Math.min(50, parsed));
    const nextList = Array.from({ length: clamped }, (_, i) => String(i + 1));
    setRangeCount(String(clamped));
    setRawText(nextList.join('\n'));
    onUpdateSpinList(nextList);
  };

  const handleSpin = () => {
    if (isSpinning) return;
    if (spinList.length === 0) {
      setEmptyAlert(true);
      return;
    }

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
      setWinnerPopup({ index: winIdx, name: spinList[winIdx] });
    }, 3100);
  };

  const count = spinList.length;
  const step = count > 0 ? 360 / count : 360;

  return (
    <div className="mx-auto w-full max-w-4xl px-3 sm:px-4 py-4 sm:py-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 lg:gap-6 items-start">
        {/* Wheel Stage */}
        <div
          data-tutorial-id="tutorial-spin-wheel"
          className="sm:col-span-6 lg:col-span-7 flex flex-col items-center overflow-hidden rounded-2xl border border-indigo-300/80 bg-gradient-to-b from-indigo-50/95 via-blue-50/90 to-sky-100/80 shadow-sm"
        >
          <div className="w-full border-b border-indigo-100 bg-gradient-to-r from-blue-500 to-indigo-600 px-3.5 py-3 sm:px-5 sm:py-4 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 text-white">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">
                <RotateCw className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-base sm:text-xl font-extrabold text-white truncate">
                  Roda Undian
                </h1>
                <p className="mt-0.5 text-xs sm:text-sm text-indigo-100 leading-snug">
                  Putar roda untuk memilih kelompok, siswa, atau soal secara acak.
                </p>
              </div>
            </div>

            {onStartTutorial && (
              <button
                type="button"
                data-tutorial-id="tutorial-feature-btn"
                onClick={onStartTutorial}
                className="feature-pop-sm inline-flex min-h-[40px] sm:min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-900 shadow-sm hover:bg-amber-100 whitespace-nowrap"
              >
                <HelpCircle className="h-4 w-4 text-amber-600" />
                <span>Tutorial</span>
              </button>
            )}
          </div>

          <div className="flex w-full flex-col items-center p-4 sm:p-6">
            <div className="relative my-3 sm:my-5 flex items-center justify-center">
              <div
                className="absolute -top-2.5 sm:-top-3 left-1/2 z-10 -translate-x-1/2"
                aria-hidden="true"
              >
                <div className="h-0 w-0 border-l-[10px] border-r-[10px] border-t-[20px] sm:border-l-[12px] sm:border-r-[12px] sm:border-t-[24px] border-l-transparent border-r-transparent border-t-indigo-600 drop-shadow-sm" />
              </div>

              <div
                className="h-[min(14rem,56vmin)] w-[min(14rem,56vmin)] sm:h-[min(15rem,52vmin)] sm:w-[min(15rem,52vmin)] md:h-64 md:w-64 lg:h-72 lg:w-72 touch-none rounded-full border-4 border-slate-800 shadow-lg overflow-hidden bg-slate-50"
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
                        fontSize="11"
                        fontWeight="700"
                      >
                        {spinList[0].slice(0, 16)}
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
                        label.length > 14 ? `${label.slice(0, 13)}…` : label;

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
                            transform={`rotate(${midAngle - 90}, 100, 100) translate(88, 0)`}
                          >
                            {truncated}
                          </text>
                        </g>
                      );
                    })
                  )}
                  {Array.from({ length: 12 }).map((_, idx) => {
                    const pt = polarToCartesian(100, 100, 96, idx * 30);
                    return (
                      <circle
                        key={idx}
                        cx={pt.x}
                        cy={pt.y}
                        r="2"
                        fill="#FFFFFF"
                        opacity="0.9"
                      />
                    );
                  })}
                  <circle
                    cx="100"
                    cy="100"
                    r="14"
                    fill="#0f172a"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <circle cx="100" cy="100" r="5" fill="#f59e0b" />
                </svg>
              </div>
            </div>

            <div className="flex w-full max-w-xs gap-2.5">
              <button
                type="button"
                disabled={isSpinning}
                onClick={handleSpin}
                className="feature-pop-sm inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <RotateCw className={`h-4 w-4 ${isSpinning ? 'animate-spin' : ''}`} />
                {isSpinning ? 'Memutar...' : 'Putar Roda'}
              </button>
              {canEdit && (
                <button
                  type="button"
                  disabled={isSpinning || spinList.length === 0}
                  onClick={() => setConfirmClearList(true)}
                  className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  Kosongkan
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Name Input & History Panel */}
        <div className="sm:col-span-6 lg:col-span-5 space-y-4">
          {canEdit ? (
            <div
              data-tutorial-id="tutorial-spin-input"
              className="rounded-2xl border border-indigo-200/90 bg-gradient-to-br from-indigo-50/90 via-blue-50/80 to-sky-100/75 p-4 sm:p-5 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <label className="text-sm sm:text-base font-extrabold text-slate-800">
                  Daftar Nama / Peserta
                </label>
                <span className="text-xs sm:text-sm font-extrabold text-indigo-600 tabular-nums">
                  {spinList.length} item
                </span>
              </div>

              <div className="flex items-center gap-2">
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
                  placeholder="Ketik nama lalu tekan Enter..."
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleQuickAdd}
                  className="feature-pop-sm inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  Tambah
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 px-3 py-2">
                <Hash className="h-4 w-4 shrink-0 text-indigo-600" />
                <span className="text-sm font-bold text-slate-700 whitespace-nowrap">
                  Isi angka 1–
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
                  className="min-h-[38px] w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center text-sm font-bold text-slate-800 tabular-nums focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleGenerateNumbers}
                  disabled={
                    !rangeCount ||
                    Number.isNaN(parseInt(rangeCount, 10))
                  }
                  className="feature-pop-sm ml-auto inline-flex min-h-[38px] shrink-0 items-center rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-40 whitespace-nowrap"
                >
                  Terapkan
                </button>
              </div>

              <textarea
                rows={6}
                value={rawText}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="Atau ketik satu nama per baris (tekan Enter untuk baris baru)..."
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-indigo-200/90 bg-gradient-to-br from-indigo-50/90 via-blue-50/80 to-sky-100/75 p-5 shadow-sm">
              <div className="flex items-center justify-between pb-3 border-b border-indigo-200/70">
                <span className="text-sm sm:text-base font-extrabold text-slate-800">
                  Peserta Tersisa di Roda
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-indigo-600 tabular-nums">
                  {spinList.length} peserta
                </span>
              </div>
              {spinList.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  Semua peserta sudah terpilih.
                </p>
              ) : (
                <ul className="mt-3 max-h-40 space-y-1.5 overflow-y-auto text-sm text-slate-700">
                  {spinList.map((name, idx) => (
                    <li key={`${idx}-${name}`} className="flex items-center gap-2 font-medium">
                      <span className="text-xs font-bold text-slate-400 tabular-nums">
                        {idx + 1}.
                      </span>
                      <span>{name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div
            data-tutorial-id="tutorial-spin-history"
            className="rounded-2xl border border-indigo-200/90 bg-gradient-to-br from-indigo-50/90 via-blue-50/80 to-sky-100/75 p-5 shadow-sm"
          >
            <div className="flex items-center justify-between pb-3 border-b border-indigo-200/70">
              <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-slate-800">
                <History className="h-4 w-4 text-indigo-600" />
                Riwayat Hasil
              </div>
              {canEdit && historyList.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearHistory(true)}
                  className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Riwayat
                </button>
              )}
            </div>

            {historyList.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Belum ada hasil undian yang tercatat.
              </p>
            ) : (
              <ol className="mt-3 max-h-48 space-y-1.5 overflow-y-auto pl-5 list-decimal text-sm text-slate-700">
                {historyList.map((item, idx) => (
                  <li key={`${idx}-${item}`} className="font-semibold">
                    {item}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>

      <AlertDialog
        open={winnerPopup !== null}
        title="Hasil Terpilih"
        winnerHighlight={winnerPopup?.name}
        message="Nama ini akan dipindahkan ke Riwayat Hasil."
        buttonText="Lanjut"
        onClose={() => {
          if (winnerPopup) {
            onRecordWinner(winnerPopup.index, winnerPopup.name);
            setWinnerPopup(null);
          }
        }}
      />

      <AlertDialog
        open={emptyAlert}
        title="Perhatian"
        message="Daftar nama tidak boleh kosong!"
        onClose={() => setEmptyAlert(false)}
      />

      <ConfirmDialog
        open={confirmClearList}
        title="Kosongkan Daftar?"
        message="Yakin ingin menghapus semua nama di roda undian?"
        confirmLabel="Kosongkan"
        onConfirm={() => {
          onClearSpinList();
          setConfirmClearList(false);
        }}
        onCancel={() => setConfirmClearList(false)}
      />

      <ConfirmDialog
        open={confirmClearHistory}
        title="Hapus Riwayat?"
        message="Yakin ingin menghapus semua riwayat hasil undian?"
        confirmLabel="Hapus Riwayat"
        onConfirm={() => {
          onClearHistory();
          setConfirmClearHistory(false);
        }}
        onCancel={() => setConfirmClearHistory(false)}
      />
    </div>
  );
};
