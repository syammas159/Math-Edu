import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Compass,
  ImagePlus,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  Shuffle,
  Sparkles,
  Trash2,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  AdventureConfig,
  AdventureFolder,
  AdventureQuestion,
  AdventureTheme,
  buildDefaultSpecialTiles,
  createEmptyAdventureQuestion,
  DEFAULT_ADVENTURE_CONFIG,
  SpecialTileRule,
  SpecialTileType,
} from '../types/ludoEdu';
import { compressImageFile } from '../utils/imageCompress';
import { MathText } from './MathText';
import { MathSymbolModal } from './MathSymbolModal';
import { ConfirmDialog } from './AppDialogs';
import {
  computeInsertedMathText,
  EquationToolbar,
  FormattedMathContent,
} from './EquationEditorKit';

interface AdventureSetupProps {
  folderName: string;
  folder: AdventureFolder;
  spinList: string[];
  tutorialTab?: 'settings' | 'tiles' | 'questions' | null;
  onUpdateFolder: (updated: AdventureFolder) => void;
  onDone: () => void;
  onTestPlay: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'] as const;

const THEME_OPTIONS: {
  id: AdventureTheme;
  label: string;
  desc: string;
  swatch: string;
}[] = [
  {
    id: 'pulau',
    label: 'Pulau Tropis',
    desc: 'Laut biru & jalur pasir',
    swatch: 'bg-sky-600',
  },
  {
    id: 'hutan',
    label: 'Hutan Rimba',
    desc: 'Kanopi hijau & jembatan kayu',
    swatch: 'bg-emerald-600',
  },
  {
    id: 'angkasa',
    label: 'Luar Angkasa',
    desc: 'Orbit bintang & antariksa',
    swatch: 'bg-slate-800',
  },
  {
    id: 'kerajaan',
    label: 'Kastil Kerajaan',
    desc: 'Padang cerah & benteng kota',
    swatch: 'bg-amber-600',
  },
];

export const AdventureSetup: React.FC<AdventureSetupProps> = ({
  folderName,
  folder,
  spinList,
  tutorialTab = null,
  onUpdateFolder,
  onDone,
  onTestPlay,
}) => {
  const [tab, setTab] = useState<'settings' | 'tiles' | 'questions'>('settings');

  useEffect(() => {
    if (tutorialTab) {
      setTab(tutorialTab);
    }
  }, [tutorialTab]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedTileIdx, setSelectedTileIdx] = useState(3);
  const [symbolModalOpen, setSymbolModalOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [activeTarget, setActiveTarget] = useState<'soal' | number>('soal');

  const questionInputRef = useRef<HTMLTextAreaElement | null>(null);
  const optionRefs = useRef<(HTMLInputElement | null)[]>([]);
  const lastFocusedRef = useRef<'soal' | number>('soal');
  const cursorMapRef = useRef<Record<string, { start: number; end: number }>>({});

  const cfg: AdventureConfig = { ...DEFAULT_ADVENTURE_CONFIG, ...folder.config };
  const activeSpecialTiles: SpecialTileRule[] = Array.isArray(cfg.specialTiles)
    ? cfg.specialTiles.filter((r) => r.tileIndex >= 1 && r.tileIndex < cfg.boardSize)
    : buildDefaultSpecialTiles(cfg.boardSize);

  const questions =
    folder.questions.length > 0
      ? folder.questions
      : [createEmptyAdventureQuestion()];
  const safeIdx = Math.min(activeIdx, questions.length - 1);
  const currentQ = questions[safeIdx];

  const optionSlots: string[] = Array.from(
    { length: 5 },
    (_, i) => currentQ.opsi[i] ?? ''
  );
  const foundCorrectIdx = currentQ.opsi.indexOf(currentQ.benar);
  const correctIdx = foundCorrectIdx >= 0 ? foundCorrectIdx : 0;

  const updateConfig = (patch: Partial<AdventureConfig>) => {
    onUpdateFolder({
      ...folder,
      config: { ...cfg, ...patch },
    });
  };

  const handleBoardSizeChange = (rawSize: number) => {
    const nextSize = Math.max(6, Math.min(60, Math.round(rawSize || 16)));
    const kept = activeSpecialTiles.filter(
      (r) => r.tileIndex >= 1 && r.tileIndex < nextSize
    );
    updateConfig({
      boardSize: nextSize,
      specialTiles:
        kept.length > 0 ? kept : buildDefaultSpecialTiles(nextSize),
    });
    if (selectedTileIdx >= nextSize) {
      setSelectedTileIdx(Math.max(1, nextSize - 1));
    }
  };

  const setTileRule = (
    tileIndex: number,
    type: SpecialTileType | 'normal',
    value?: number
  ) => {
    const others = activeSpecialTiles.filter((r) => r.tileIndex !== tileIndex);
    if (type === 'normal') {
      updateConfig({ specialTiles: others });
      return;
    }
    const defaultVal = type === 'bonus' ? 15 : 2;
    const rule: SpecialTileRule = {
      tileIndex,
      type,
      value: Math.max(1, value ?? defaultVal),
    };
    updateConfig({
      enableSpecialTiles: true,
      specialTiles: [...others, rule].sort((a, b) => a.tileIndex - b.tileIndex),
    });
  };

  const handleRandomizeSpecialTiles = () => {
    const indices = Array.from({ length: cfg.boardSize - 1 }, (_, i) => i + 1);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const count = Math.max(3, Math.floor(cfg.boardSize / 3));
    const types: SpecialTileType[] = ['boost', 'bonus', 'trap'];
    const generated: SpecialTileRule[] = indices
      .slice(0, count)
      .map((tileIndex, idx) => {
        const type = types[idx % types.length];
        return {
          tileIndex,
          type,
          value: type === 'bonus' ? 15 : 2,
        };
      })
      .sort((a, b) => a.tileIndex - b.tileIndex);

    updateConfig({ enableSpecialTiles: true, specialTiles: generated });
  };

  const handlePlayModeChange = (nextMode: 'individual' | 'team') => {
    const maxCount = nextMode === 'individual' ? 4 : 6;
    const minCount = nextMode === 'individual' ? 1 : 2;
    const defaultCount = nextMode === 'individual' ? 2 : 4;
    const clampedCount = Math.max(
      minCount,
      Math.min(maxCount, cfg.participantCount || defaultCount)
    );
    const defaultNames =
      nextMode === 'individual'
        ? ['Pemain 1', 'Pemain 2', 'Pemain 3', 'Pemain 4']
        : [
            'Kelompok Merah',
            'Kelompok Biru',
            'Kelompok Hijau',
            'Kelompok Kuning',
            'Kelompok Ungu',
            'Kelompok Oranye',
          ];

    updateConfig({
      playMode: nextMode,
      participantCount: clampedCount,
      participantNames: defaultNames,
    });
  };

  const handleParticipantNameChange = (idx: number, val: string) => {
    const nextNames = [...cfg.participantNames];
    while (nextNames.length < 6) {
      nextNames.push(
        cfg.playMode === 'individual'
          ? `Pemain ${nextNames.length + 1}`
          : `Kelompok ${nextNames.length + 1}`
      );
    }
    nextNames[idx] = val;
    updateConfig({ participantNames: nextNames });
  };

  const handleImportFromSpin = () => {
    if (spinList.length === 0) return;
    const maxCount = cfg.playMode === 'individual' ? 4 : 6;
    const sliced = spinList.slice(0, maxCount);
    const nextNames = [...cfg.participantNames];
    sliced.forEach((name, idx) => {
      nextNames[idx] = name;
    });
    updateConfig({
      participantCount: Math.max(
        cfg.playMode === 'individual' ? 1 : 2,
        sliced.length
      ),
      participantNames: nextNames,
    });
  };

  const updateCurrentQuestion = (patch: Partial<AdventureQuestion>) => {
    const nextQuestions = questions.map((q, idx) =>
      idx === safeIdx ? { ...q, ...patch } : q
    );
    onUpdateFolder({ ...folder, questions: nextQuestions });
  };

  const handleOptionTextChange = (optIndex: number, newVal: string) => {
    const nextSlots = [...optionSlots];
    nextSlots[optIndex] = newVal;
    const cleaned = nextSlots.map((v) => v.trim()).filter((v) => v !== '');
    const nextBenar =
      optIndex === correctIdx
        ? newVal.trim()
        : (nextSlots[correctIdx] || '').trim();
    updateCurrentQuestion({
      opsi: cleaned,
      benar: nextBenar,
    });
  };

  const handleSelectCorrect = (optIndex: number) => {
    const chosenText = (optionSlots[optIndex] || '').trim();
    updateCurrentQuestion({ benar: chosenText });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = await compressImageFile(file);
    updateCurrentQuestion({ img: result.dataUrl });
  };

  const getActiveInputEl = (): HTMLTextAreaElement | HTMLInputElement | null => {
    if (lastFocusedRef.current === 'soal') return questionInputRef.current;
    return optionRefs.current[lastFocusedRef.current] ?? questionInputRef.current;
  };

  const saveCursorForTarget = (
    target: 'soal' | number,
    el: HTMLTextAreaElement | HTMLInputElement | null
  ) => {
    if (!el) return;
    cursorMapRef.current[String(target)] = {
      start: el.selectionStart ?? el.value.length,
      end: el.selectionEnd ?? el.value.length,
    };
  };

  const setFocusTarget = (
    target: 'soal' | number,
    el: HTMLTextAreaElement | HTMLInputElement | null
  ) => {
    lastFocusedRef.current = target;
    setActiveTarget(target);
    saveCursorForTarget(target, el);
  };

  const insertEquationSnippet = (snippet: string, wrapDollar = false) => {
    const target = lastFocusedRef.current;
    const el = getActiveInputEl();
    const currentVal =
      target === 'soal' ? currentQ.soal : optionSlots[target] ?? '';

    const saved = cursorMapRef.current[String(target)];
    const start =
      el && document.activeElement === el
        ? el.selectionStart ?? currentVal.length
        : saved?.start ?? currentVal.length;
    const end =
      el && document.activeElement === el
        ? el.selectionEnd ?? currentVal.length
        : saved?.end ?? currentVal.length;

    const { nextVal, nextCursorPos } = computeInsertedMathText(
      currentVal,
      start,
      end,
      snippet,
      wrapDollar
    );

    if (target === 'soal') {
      updateCurrentQuestion({ soal: nextVal });
    } else {
      handleOptionTextChange(target, nextVal);
    }

    cursorMapRef.current[String(target)] = {
      start: nextCursorPos,
      end: nextCursorPos,
    };
    setSymbolModalOpen(false);
    setTimeout(() => {
      const refEl = getActiveInputEl();
      if (refEl) {
        refEl.focus();
        refEl.setSelectionRange(nextCursorPos, nextCursorPos);
      }
    }, 20);
  };

  const activeTargetLabel =
    activeTarget === 'soal' || currentQ.type !== 'choice'
      ? 'Pertanyaan'
      : `Opsi ${OPTION_LABELS[activeTarget] ?? 'A'}`;

  const handleAddQuestion = () => {
    const nextQuestions = [...questions, createEmptyAdventureQuestion()];
    onUpdateFolder({ ...folder, questions: nextQuestions });
    setActiveIdx(nextQuestions.length - 1);
  };

  const handleDeleteQuestion = () => {
    if (questions.length <= 1) return;
    const nextQuestions = questions.filter((_, idx) => idx !== safeIdx);
    onUpdateFolder({ ...folder, questions: nextQuestions });
    setActiveIdx(Math.max(0, safeIdx - 1));
    setConfirmDeleteOpen(false);
  };

  const countChoices =
    cfg.playMode === 'individual' ? [1, 2, 3, 4] : [2, 3, 4, 5, 6];

  const safeSelectedTile = Math.min(
    Math.max(1, selectedTileIdx),
    cfg.boardSize - 1
  );
  const selectedRule = activeSpecialTiles.find(
    (r) => r.tileIndex === safeSelectedTile
  );

  return (
    <div className="mx-auto w-full max-w-4xl px-3 sm:px-4 py-4 sm:py-6 space-y-5">
      {/* Studio Header */}
      <div className="rounded-2xl border border-orange-300/80 bg-gradient-to-br from-orange-50/95 via-amber-50/90 to-yellow-100/80 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-orange-600">
              Studio Peta Petualangan
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 truncate">
              {folderName}
            </h1>
            <p className="mt-1 text-sm text-slate-500 tabular-nums">
              {questions.length} Soal · {cfg.boardSize} Petak ·{' '}
              {cfg.playMode === 'team'
                ? `${cfg.participantCount} Kelompok`
                : `${cfg.participantCount} Individu`}
            </p>
          </div>

          <div
            data-tutorial-id="tutorial-adv-actions"
            className="flex flex-wrap items-center gap-2.5"
          >
            <button
              type="button"
              onClick={onTestPlay}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-amber-600 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              Uji Coba Peta
            </button>
            <button
              type="button"
              onClick={onDone}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-orange-700 whitespace-nowrap"
            >
              Simpan &amp; Selesai
            </button>
          </div>
        </div>

        {/* Responsive Tab Bar */}
        <div
          data-tutorial-id="tutorial-adv-tabs"
          className="mt-5 grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 sm:grid-cols-3"
        >
          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`flex min-h-[44px] min-w-0 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm font-bold transition-colors duration-150 ${
              tab === 'settings'
                ? 'border-orange-200 bg-white text-orange-600 shadow-sm'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings2 className="h-4 w-4 shrink-0" />
            <span className="truncate">Aturan &amp; Pemain</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('tiles')}
            className={`flex min-h-[44px] min-w-0 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm font-bold transition-colors duration-150 ${
              tab === 'tiles'
                ? 'border-orange-200 bg-white text-orange-600 shadow-sm'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="truncate">
              Jalan Pintas &amp; Petak ({activeSpecialTiles.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('questions')}
            className={`flex min-h-[44px] min-w-0 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm font-bold transition-colors duration-150 ${
              tab === 'questions'
                ? 'border-orange-200 bg-white text-orange-600 shadow-sm'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="h-4 w-4 shrink-0" />
            <span className="truncate">Bank Soal ({questions.length})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: PENGATURAN GAME & INDIVIDU/KELOMPOK */}
      {tab === 'settings' && (
        <div
          data-tutorial-id="tutorial-adv-settings"
          className="grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
          {/* Mode Individu vs Berkelompok */}
          <div className="lg:col-span-6 rounded-2xl border border-orange-200/90 bg-gradient-to-br from-orange-50/90 via-amber-50/85 to-yellow-100/75 p-5 sm:p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-800">
                1. Pengaturan Pemain (Individu / Berkelompok)
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Tentukan apakah siswa bermain sendiri atau berlomba dalam kelompok.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handlePlayModeChange('individual')}
                className={`flex min-h-[44px] flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition ${
                  cfg.playMode === 'individual'
                    ? 'border-orange-500 bg-orange-50/70 text-slate-900 ring-1 ring-orange-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-orange-300'
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-white">
                  <User className="h-5 w-5" />
                </div>
                <span className="text-sm font-extrabold text-slate-900">Mode Individu</span>
                <span className="text-xs sm:text-sm text-slate-500">
                  1–4 pemain (solo atau giliran)
                </span>
              </button>

              <button
                type="button"
                onClick={() => handlePlayModeChange('team')}
                className={`flex min-h-[44px] flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition ${
                  cfg.playMode === 'team'
                    ? 'border-amber-500 bg-amber-50/70 text-slate-900 ring-1 ring-amber-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300'
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white">
                  <Users className="h-5 w-5" />
                </div>
                <span className="text-sm font-extrabold text-slate-900">Mode Berkelompok</span>
                <span className="text-xs sm:text-sm text-slate-500">
                  2–6 kelompok berlomba
                </span>
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-slate-700">
                  Jumlah {cfg.playMode === 'individual' ? 'Pemain' : 'Kelompok'}
                </label>
                {spinList.length > 0 && (
                  <button
                    type="button"
                    onClick={handleImportFromSpin}
                    className="min-h-[36px] text-xs font-bold text-orange-600 hover:underline"
                  >
                    Ambil dari Roda Undian
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {countChoices.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => updateConfig({ participantCount: n })}
                    className={`min-h-[44px] flex-1 min-w-[48px] rounded-xl border text-xs sm:text-sm font-bold tabular-nums transition ${
                      cfg.participantCount === n
                        ? 'border-orange-600 bg-orange-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {n} {cfg.playMode === 'individual' && n === 1 ? '(Solo)' : ''}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-700">
                Nama {cfg.playMode === 'individual' ? 'Pemain' : 'Kelompok'}
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {Array.from({ length: cfg.participantCount }).map((_, idx) => {
                  const defaultLabel =
                    cfg.playMode === 'individual'
                      ? `Pemain ${idx + 1}`
                      : `Kelompok ${idx + 1}`;
                  const dotColors = [
                    'bg-rose-500',
                    'bg-sky-600',
                    'bg-emerald-500',
                    'bg-amber-500',
                    'bg-violet-600',
                    'bg-orange-500',
                  ];
                  return (
                    <div key={idx} className="flex items-center gap-2">
                      <span
                        className={`h-4 w-4 shrink-0 rounded-full ${dotColors[idx % dotColors.length]}`}
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={cfg.participantNames[idx] ?? defaultLabel}
                        onChange={(e) =>
                          handleParticipantNameChange(idx, e.target.value)
                        }
                        placeholder={defaultLabel}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-800 focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pengaturan Peta & Aturan Permainan */}
          <div className="lg:col-span-6 rounded-2xl border border-orange-200/90 bg-gradient-to-br from-orange-50/90 via-amber-50/85 to-yellow-100/75 p-5 sm:p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-800">
                2. Pengaturan Peta &amp; Aturan Game
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Atur tema peta, panjang rute, cara melangkah, timer, dan poin.
              </p>
            </div>

            {/* Tema Peta */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Tema Peta Petualangan
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {THEME_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateConfig({ theme: t.id })}
                    className={`flex min-h-[44px] items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                      cfg.theme === t.id
                        ? 'border-orange-500 bg-orange-50/70 ring-1 ring-orange-200'
                        : 'border-slate-200 bg-white hover:border-orange-300'
                    }`}
                  >
                    <div
                      className={`h-9 w-9 shrink-0 rounded-lg ${t.swatch}`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-800 truncate">
                        {t.label}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{t.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Panjang Perjalanan (Jumlah Petak) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-sm font-bold text-slate-800">
                    Panjang Perjalanan (Jumlah Petak)
                  </label>
                  <p className="text-xs text-slate-500">
                    Atur bebas dari 6 hingga 60 petak sesuai durasi pelajaran.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleBoardSizeChange(cfg.boardSize - 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm font-extrabold text-slate-700 hover:bg-slate-100"
                    aria-label="Kurangi jumlah petak"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={6}
                    max={60}
                    value={cfg.boardSize}
                    onChange={(e) => {
                      const parsed = parseInt(e.target.value, 10);
                      if (!Number.isNaN(parsed)) {
                        handleBoardSizeChange(parsed);
                      }
                    }}
                    className="h-11 w-16 rounded-xl border border-slate-300 bg-white px-2 text-center text-sm font-extrabold tabular-nums text-orange-600 focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleBoardSizeChange(cfg.boardSize + 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm font-extrabold text-slate-700 hover:bg-slate-100"
                    aria-label="Tambah jumlah petak"
                  >
                    +
                  </button>
                </div>
              </div>

              <input
                type="range"
                min={6}
                max={60}
                step={1}
                value={cfg.boardSize}
                onChange={(e) =>
                  handleBoardSizeChange(parseInt(e.target.value, 10) || 16)
                }
                aria-label="Geser panjang perjalanan peta"
                className="w-full accent-orange-600 cursor-pointer"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-500">
                  {cfg.boardSize <= 12
                    ? 'Rute Singkat (Cepat)'
                    : cfg.boardSize <= 22
                      ? 'Rute Standar'
                      : cfg.boardSize <= 35
                        ? 'Rute Menengah Panjang'
                        : 'Ekspedisi Panjang'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[10, 16, 24, 36, 50].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleBoardSizeChange(preset)}
                      className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-bold tabular-nums transition ${
                        cfg.boardSize === preset
                          ? 'border-orange-600 bg-orange-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cara Bergerak di Peta */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Cara Bergerak di Peta
              </label>
              <select
                value={cfg.moveMethod}
                onChange={(e) =>
                  updateConfig({
                    moveMethod: e.target.value as 'dice' | 'sequential',
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-orange-500 focus:outline-none"
              >
                <option value="dice">Lempar Dadu (1–6 Langkah)</option>
                <option value="sequential">Maju 1 Petak per Jawaban Benar</option>
              </select>
            </div>

            {/* Aturan Salah & Syarat Menang */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Aturan Jawaban Salah
                </label>
                <select
                  value={cfg.wrongPenalty}
                  onChange={(e) =>
                    updateConfig({
                      wrongPenalty: e.target.value as
                        | 'stay'
                        | 'back1'
                        | 'minus_points',
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-orange-500 focus:outline-none"
                >
                  <option value="stay">Tetap di Tempat (0 Poin)</option>
                  <option value="back1">Mundur 1 Petak</option>
                  <option value="minus_points">Kurang 5 Poin</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Penentu Pemenang (Setelah Semua Finish)
                </label>
                <select
                  value={cfg.winCondition}
                  onChange={(e) =>
                    updateConfig({
                      winCondition: e.target.value as
                        | 'first_finish'
                        | 'highest_score',
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-orange-500 focus:outline-none"
                >
                  <option value="first_finish">Urutan Sampai Finish (Tunggu Semua)</option>
                  <option value="highest_score">Skor Tertinggi (Tunggu Semua)</option>
                </select>
              </div>
            </div>

            {/* Waktu Menjawab Soal & Poin Standar */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-sm font-bold text-slate-800">
                    Pengaturan Waktu Menjawab Soal
                  </label>
                  <p className="text-xs text-slate-500">
                    Beri batas waktu per soal atau biarkan bebas tanpa batas.
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => updateConfig({ timerEnabled: false })}
                    className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors duration-150 ${
                      !cfg.timerEnabled
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Bebas
                  </button>
                  <button
                    type="button"
                    onClick={() => updateConfig({ timerEnabled: true })}
                    className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors duration-150 ${
                      cfg.timerEnabled
                        ? 'bg-orange-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Pakai Waktu
                  </button>
                </div>
              </div>

              {cfg.timerEnabled && (
                <div className="space-y-2.5 border-t border-slate-200 pt-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold text-slate-700">
                      Batas Waktu per Soal:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateConfig({
                            timerSeconds: Math.max(5, cfg.timerSeconds - 5),
                          })
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100"
                        aria-label="Kurangi 5 detik"
                      >
                        -5
                      </button>
                      <input
                        type="number"
                        min={5}
                        max={300}
                        value={cfg.timerSeconds}
                        onChange={(e) => {
                          const parsed = parseInt(e.target.value, 10);
                          if (!Number.isNaN(parsed)) {
                            updateConfig({
                              timerSeconds: Math.max(5, Math.min(300, parsed)),
                            });
                          }
                        }}
                        className="h-10 w-16 rounded-xl border border-slate-300 bg-white px-2 text-center text-sm font-extrabold tabular-nums text-orange-600 focus:border-orange-500 focus:outline-none"
                      />
                      <span className="text-xs sm:text-sm font-semibold text-slate-500">
                        detik
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateConfig({
                            timerSeconds: Math.min(300, cfg.timerSeconds + 5),
                          })
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100"
                        aria-label="Tambah 5 detik"
                      >
                        +5
                      </button>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={5}
                    max={180}
                    step={5}
                    value={Math.min(180, cfg.timerSeconds)}
                    onChange={(e) =>
                      updateConfig({
                        timerSeconds: Math.max(
                          5,
                          parseInt(e.target.value, 10) || 30
                        ),
                      })
                    }
                    className="w-full accent-orange-600 cursor-pointer"
                  />

                  <div className="flex flex-wrap gap-1.5">
                    {[15, 30, 45, 60, 90, 120].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => updateConfig({ timerSeconds: sec })}
                        className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-bold tabular-nums transition ${
                          cfg.timerSeconds === sec
                            ? 'border-orange-600 bg-orange-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {sec}d
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-2.5">
                <label className="text-sm font-bold text-slate-700">
                  Poin Standar Jawaban Benar
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={cfg.pointsPerCorrect}
                  onChange={(e) =>
                    updateConfig({
                      pointsPerCorrect: Math.max(
                        1,
                        parseInt(e.target.value, 10) || 10
                      ),
                    })
                  }
                  className="w-24 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-center text-sm font-extrabold tabular-nums text-slate-800 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  updateConfig({ enableSpecialTiles: !cfg.enableSpecialTiles })
                }
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  cfg.enableSpecialTiles
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Petak Spesial: {cfg.enableSpecialTiles ? 'Aktif' : 'Mati'}
              </button>

              <button
                type="button"
                onClick={() =>
                  updateConfig({ shuffleQuestions: !cfg.shuffleQuestions })
                }
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  cfg.shuffleQuestions
                    ? 'border-sky-300 bg-sky-50 text-sky-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Acak Soal: {cfg.shuffleQuestions ? 'Ya' : 'Tidak'}
              </button>

              <button
                type="button"
                onClick={() => updateConfig({ soundEnabled: !cfg.soundEnabled })}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  cfg.soundEnabled
                    ? 'border-amber-300 bg-amber-50 text-amber-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cfg.soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                Musik: {cfg.soundEnabled ? 'Nyala' : 'Mati'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EDITOR PETAK SPESIAL (JALAN PINTAS, BONUS & RINTANGAN) */}
      {tab === 'tiles' && (
        <div
          data-tutorial-id="tutorial-adv-tiles"
          className="grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 rounded-2xl border border-orange-200/90 bg-gradient-to-br from-orange-50/90 via-amber-50/85 to-yellow-100/75 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800">
                  Pilih Nomor Petak di Peta
                </h2>
                <p className="text-sm text-slate-500">
                  Ketuk nomor petak untuk mengatur Jalan Pintas, Bintang Bonus, atau Rintangan.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRandomizeSpecialTiles}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Acak
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateConfig({
                      enableSpecialTiles: true,
                      specialTiles: buildDefaultSpecialTiles(cfg.boardSize),
                    })
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Default
                </button>
              </div>
            </div>

            {!cfg.enableSpecialTiles && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800">
                <span>Petak spesial saat ini sedang dimatikan.</span>
                <button
                  type="button"
                  onClick={() => updateConfig({ enableSpecialTiles: true })}
                  className="min-h-[38px] rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600 whitespace-nowrap"
                >
                  Aktifkan
                </button>
              </div>
            )}

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {Array.from({ length: cfg.boardSize - 1 }, (_, i) => i + 1).map(
                (tileNum) => {
                  const rule = activeSpecialTiles.find(
                    (r) => r.tileIndex === tileNum
                  );
                  const isSelected = safeSelectedTile === tileNum;

                  let badgeClass =
                    'border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-300';
                  let subLabel = 'Biasa';

                  if (rule?.type === 'boost') {
                    badgeClass =
                      'border-sky-300 bg-sky-50 text-sky-700 hover:border-sky-500';
                    subLabel = `+${rule.value} Pintas`;
                  } else if (rule?.type === 'bonus') {
                    badgeClass =
                      'border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-500';
                    subLabel = `+${rule.value} Poin`;
                  } else if (rule?.type === 'trap') {
                    badgeClass =
                      'border-rose-300 bg-rose-50 text-rose-700 hover:border-rose-500';
                    subLabel = `-${rule.value} Mundur`;
                  }

                  return (
                    <button
                      key={tileNum}
                      type="button"
                      onClick={() => setSelectedTileIdx(tileNum)}
                      className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border p-1.5 text-center transition-colors duration-150 ${badgeClass} ${
                        isSelected ? 'ring-2 ring-orange-500 ring-offset-1' : ''
                      }`}
                    >
                      <span className="text-xs font-extrabold tabular-nums">
                        #{tileNum}
                      </span>
                      <span className="text-[11px] font-bold leading-tight">
                        {subLabel}
                      </span>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* Right: Selected Tile Rule Editor */}
          <div className="lg:col-span-5 rounded-2xl border border-orange-200/90 bg-gradient-to-br from-orange-50/90 via-amber-50/85 to-yellow-100/75 p-5 sm:p-6 shadow-sm space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-amber-600">
                Pengaturan Petak Terpilih
              </p>
              <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                Petak #{safeSelectedTile}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTileRule(safeSelectedTile, 'normal')}
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  !selectedRule
                    ? 'border-slate-800 bg-slate-800 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Petak Biasa
              </button>

              <button
                type="button"
                onClick={() =>
                  setTileRule(
                    safeSelectedTile,
                    'boost',
                    selectedRule?.type === 'boost' ? selectedRule.value : 2
                  )
                }
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  selectedRule?.type === 'boost'
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
                }`}
              >
                <Zap className="h-4 w-4" />
                Jalan Pintas
              </button>

              <button
                type="button"
                onClick={() =>
                  setTileRule(
                    safeSelectedTile,
                    'bonus',
                    selectedRule?.type === 'bonus' ? selectedRule.value : 15
                  )
                }
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  selectedRule?.type === 'bonus'
                    ? 'border-amber-500 bg-amber-500 text-white'
                    : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                Bintang Bonus
              </button>

              <button
                type="button"
                onClick={() =>
                  setTileRule(
                    safeSelectedTile,
                    'trap',
                    selectedRule?.type === 'trap' ? selectedRule.value : 2
                  )
                }
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  selectedRule?.type === 'trap'
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                <AlertTriangle className="h-4 w-4" />
                Rintangan
              </button>
            </div>

            {selectedRule && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <label className="block text-sm font-bold text-slate-800">
                  {selectedRule.type === 'boost'
                    ? 'Jumlah Langkah Maju (Jalan Pintas)'
                    : selectedRule.type === 'bonus'
                      ? 'Jumlah Poin Tambahan (Bintang Bonus)'
                      : 'Jumlah Langkah Mundur (Rintangan)'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedRule.type === 'bonus' ? 100 : 6}
                  value={selectedRule.value}
                  onChange={(e) =>
                    setTileRule(
                      safeSelectedTile,
                      selectedRule.type,
                      Math.max(1, parseInt(e.target.value, 10) || 1)
                    )
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-extrabold tabular-nums text-slate-800 focus:border-orange-500 focus:outline-none"
                />
              </div>
            )}

            <div className="border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-slate-800">
                  Daftar Petak Spesial Aktif ({activeSpecialTiles.length})
                </span>
                {activeSpecialTiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => updateConfig({ specialTiles: [] })}
                    className="min-h-[36px] text-xs font-bold text-rose-600 hover:underline"
                  >
                    Kosongkan
                  </button>
                )}
              </div>
              {activeSpecialTiles.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Belum ada petak jalan pintas, bonus, atau rintangan.
                </p>
              ) : (
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                  {activeSpecialTiles.map((r) => (
                    <div
                      key={r.tileIndex}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs sm:text-sm"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedTileIdx(r.tileIndex)}
                        className="font-bold text-slate-800 hover:underline text-left min-h-[36px]"
                      >
                        Petak #{r.tileIndex} ·{' '}
                        {r.type === 'boost'
                          ? `Jalan Pintas (+${r.value})`
                          : r.type === 'bonus'
                            ? `Bonus (+${r.value} Poin)`
                            : `Rintangan (-${r.value})`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTileRule(r.tileIndex, 'normal')}
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center text-slate-400 hover:text-rose-600"
                        aria-label={`Hapus aturan petak ${r.tileIndex}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BANK SOAL PETUALANGAN */}
      {tab === 'questions' && (
        <div
          data-tutorial-id="tutorial-adv-questions"
          className="rounded-2xl border border-orange-200/90 bg-gradient-to-br from-orange-50/90 via-amber-50/85 to-yellow-100/75 p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-800">
                Editor Soal Petualangan #{safeIdx + 1}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
                Soal {safeIdx + 1} dari {questions.length}
              </p>
            </div>
            {questions.length > 1 && (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Soal
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {questions.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`min-h-[44px] min-w-[44px] rounded-xl border px-2 text-sm font-bold tabular-nums transition ${
                  idx === safeIdx
                    ? 'border-orange-600 bg-orange-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {idx + 1}
              </button>
            ))}
            <button
              type="button"
              onClick={handleAddQuestion}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3.5 text-xs sm:text-sm font-bold text-orange-700 hover:bg-orange-100"
            >
              <Plus className="h-4 w-4" />
              Tambah Soal
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Tipe Pertanyaan
              </label>
              <select
                value={currentQ.type}
                onChange={(e) =>
                  updateCurrentQuestion({
                    type: e.target.value as 'choice' | 'short',
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-orange-500 focus:outline-none"
              >
                <option value="choice">Pilihan Ganda (A–E)</option>
                <option value="short">Isian Singkat</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Poin Khusus Soal Ini
              </label>
              <input
                type="number"
                min={1}
                value={currentQ.poin ?? cfg.pointsPerCorrect}
                onChange={(e) =>
                  updateCurrentQuestion({
                    poin: Math.max(1, parseInt(e.target.value, 10) || 10),
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold tabular-nums text-slate-800 focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4">
            {currentQ.img ? (
              <div className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <img
                  src={currentQ.img}
                  alt={`Ilustrasi soal ${safeIdx + 1}`}
                  className="max-h-full max-w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => updateCurrentQuestion({ img: null })}
                  className="absolute right-2 top-2 inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 shadow-sm hover:bg-rose-100"
                  title="Hapus gambar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex h-24 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 transition-colors duration-150 hover:border-orange-400 hover:bg-orange-50 hover:text-orange-600">
                <ImagePlus className="h-5 w-5" />
                <span className="text-sm font-bold">
                  Unggah gambar soal (opsional)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </label>
            )}
          </div>

          <div className="mt-5">
            <EquationToolbar
              activeTargetLabel={activeTargetLabel}
              onOpenSymbolModal={() => setSymbolModalOpen(true)}
              onInsertSnippet={insertEquationSnippet}
            />
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="flex flex-col">
              <label className="mb-1 text-sm font-bold text-slate-600">
                Editor Teks &amp; LaTeX (Pertanyaan)
              </label>
              <textarea
                ref={questionInputRef}
                value={currentQ.soal}
                onFocus={(e) => setFocusTarget('soal', e.currentTarget)}
                onClick={(e) => saveCursorForTarget('soal', e.currentTarget)}
                onKeyUp={(e) => saveCursorForTarget('soal', e.currentTarget)}
                onBlur={(e) => saveCursorForTarget('soal', e.currentTarget)}
                onChange={(e) => {
                  updateCurrentQuestion({ soal: e.target.value });
                  saveCursorForTarget('soal', e.currentTarget);
                }}
                placeholder="Tuliskan pertanyaan petualangan di sini... Contoh: Luas alas limas adalah $L_{\text{alas}} = 36\text{ cm}^2$"
                className="min-h-[120px] flex-1 resize-y rounded-xl border border-slate-300 bg-white p-3 text-sm leading-relaxed text-slate-800 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-col">
              <span className="mb-1 text-sm font-bold text-slate-600">
                Hasil Equation Otomatis
              </span>
              <div className="min-h-[120px] flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
                <FormattedMathContent text={currentQ.soal} />
              </div>
            </div>
          </div>

          {currentQ.type === 'choice' ? (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="mb-3 text-sm font-bold text-slate-800">
                Isi Pilihan Jawaban &amp; Tandai Jawaban Benar (Mendukung Equation)
              </p>
              <div className="space-y-2.5">
                {OPTION_LABELS.map((label, i) => {
                  const isSelected = i === correctIdx;
                  const optValue = optionSlots[i];
                  return (
                    <div
                      key={label}
                      onClick={() => handleSelectCorrect(i)}
                      className={`cursor-pointer rounded-xl border px-3 py-2.5 transition-colors duration-150 ${
                        isSelected
                          ? 'border-emerald-400 bg-emerald-50/70'
                          : 'border-slate-200 bg-white hover:border-orange-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name={`advCorrect-${safeIdx}`}
                          checked={isSelected}
                          onChange={() => handleSelectCorrect(i)}
                          onClick={(e) => e.stopPropagation()}
                          className="h-5 w-5 accent-emerald-600 cursor-pointer shrink-0"
                        />
                        <span
                          className={`w-6 text-sm font-extrabold shrink-0 ${
                            isSelected ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {label}.
                        </span>
                        <input
                          ref={(el) => {
                            optionRefs.current[i] = el;
                          }}
                          type="text"
                          value={optValue}
                          onFocus={(e) => setFocusTarget(i, e.currentTarget)}
                          onClick={(e) => {
                            e.stopPropagation();
                            saveCursorForTarget(i, e.currentTarget);
                          }}
                          onKeyUp={(e) => saveCursorForTarget(i, e.currentTarget)}
                          onBlur={(e) => saveCursorForTarget(i, e.currentTarget)}
                          onChange={(e) => {
                            handleOptionTextChange(i, e.target.value);
                            saveCursorForTarget(i, e.currentTarget);
                          }}
                          placeholder={`Tulis opsi ${label}... Contoh: $216\\text{ cm}^3$`}
                          className="w-full min-h-[38px] border-0 border-b border-slate-300 bg-transparent py-1 text-sm text-slate-800 focus:border-orange-500 focus:outline-none"
                        />
                      </div>
                      {optValue.trim() !== '' && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2 ml-9 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800"
                        >
                          <span className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-orange-600">
                            Equation:
                          </span>
                          <div className="min-w-0 overflow-x-auto">
                            <MathText text={optValue} />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Kunci Jawaban (Isian Singkat)
              </label>
              <input
                type="text"
                value={currentQ.benar}
                onChange={(e) => updateCurrentQuestion({ benar: e.target.value })}
                placeholder="Contoh: 80"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-orange-500 focus:outline-none"
              />
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={safeIdx === 0}
                onClick={() => setActiveIdx((prev) => Math.max(0, prev - 1))}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" />
                Prev
              </button>
              <button
                type="button"
                disabled={safeIdx >= questions.length - 1}
                onClick={() =>
                  setActiveIdx((prev) => Math.min(questions.length - 1, prev + 1))
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-bold text-orange-700 hover:bg-orange-100 disabled:opacity-40"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={onDone}
              className="min-h-[44px] rounded-xl bg-orange-600 px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-orange-700"
            >
              Simpan &amp; Selesai
            </button>
          </div>
        </div>
      )}

      <MathSymbolModal
        open={symbolModalOpen}
        onInsert={(code) => insertEquationSnippet(code, false)}
        onClose={() => setSymbolModalOpen(false)}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Hapus Soal Ini?"
        message={`Soal nomor ${safeIdx + 1} akan dihapus dari peta ${folderName}.`}
        confirmLabel="Hapus Soal"
        onConfirm={handleDeleteQuestion}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
};
