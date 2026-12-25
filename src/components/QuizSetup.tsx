import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { createEmptyQuestion, Question, QuizFolder } from '../types/ludoEdu';
import { MathText } from './MathText';
import { MathSymbolModal } from './MathSymbolModal';
import { ConfirmDialog } from './AppDialogs';
import {
  computeInsertedMathText,
  EquationToolbar,
  FormattedMathContent,
} from './EquationEditorKit';
import { compressImageFile } from '../utils/imageCompress';

interface QuizSetupProps {
  folderName: string;
  folder: QuizFolder;
  onUpdateFolder: (updated: QuizFolder) => void;
  onDone: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'] as const;

export const QuizSetup: React.FC<QuizSetupProps> = ({
  folderName,
  folder,
  onUpdateFolder,
  onDone,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [symbolModalOpen, setSymbolModalOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [activeTarget, setActiveTarget] = useState<'soal' | number>('soal');

  const questionInputRef = useRef<HTMLTextAreaElement | null>(null);
  const lastFocusedRef = useRef<'soal' | number>('soal');
  const optionRefs = useRef<(HTMLInputElement | null)[]>([]);
  const cursorMapRef = useRef<Record<string, { start: number; end: number }>>({});

  const questions = folder.questions.length > 0 ? folder.questions : [createEmptyQuestion()];
  const safeIdx = Math.min(activeIdx, questions.length - 1);
  const currentQ = questions[safeIdx];

  // Build 5-slot array for A-E editing
  const optionSlots: string[] = Array.from({ length: 5 }, (_, i) => currentQ.opsi[i] ?? '');
  const foundCorrectIdx = currentQ.opsi.indexOf(currentQ.benar);
  const correctIdx = foundCorrectIdx >= 0 ? foundCorrectIdx : 0;

  const updateCurrentQuestion = (patch: Partial<Question>) => {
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

  const handleAddQuestion = () => {
    const nextQuestions = [...questions, createEmptyQuestion()];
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
    const start = el && document.activeElement === el
      ? el.selectionStart ?? currentVal.length
      : saved?.start ?? currentVal.length;
    const end = el && document.activeElement === el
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
    activeTarget === 'soal'
      ? 'Pertanyaan'
      : `Opsi ${OPTION_LABELS[activeTarget] ?? 'A'}`;

  return (
    <div className="mx-auto w-full max-w-4xl px-3 sm:px-4 py-4 sm:py-6">
      <div className="rounded-2xl border border-emerald-300/80 bg-gradient-to-br from-emerald-50/95 via-teal-50/90 to-cyan-100/75 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-800">
              Editor Soal: {folderName}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
              Soal {safeIdx + 1} dari {questions.length}
            </p>
          </div>
          {questions.length > 1 && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-extrabold text-rose-600 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Soal
            </button>
          )}
        </div>

        {/* Number Navigator */}
        <div
          data-tutorial-id="tutorial-quiz-nav"
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          {questions.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`min-h-[44px] min-w-[44px] rounded-xl border px-2.5 text-sm font-extrabold tabular-nums transition-colors duration-150 ${
                idx === safeIdx
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'
              }`}
            >
              {idx + 1}
            </button>
          ))}
          <button
            type="button"
            onClick={handleAddQuestion}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700"
            title="Tambah Soal Baru"
          >
            <Plus className="h-4 w-4" />
            Tambah Soal
          </button>
        </div>

        {/* Image Upload & Equation Tools */}
        <div data-tutorial-id="tutorial-quiz-tools">
          {/* Image Upload Area */}
          <div className="mt-5">
          {currentQ.img ? (
            <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              <img
                src={currentQ.img}
                alt={`Ilustrasi soal ${safeIdx + 1}`}
                className="max-h-full max-w-full object-contain"
              />
              <button
                type="button"
                onClick={() => updateCurrentQuestion({ img: null })}
                className="absolute right-2.5 top-2.5 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-rose-600 p-1.5 text-white shadow-sm hover:bg-rose-700"
                title="Hapus gambar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex min-h-[96px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-slate-500 transition-colors duration-150 hover:border-emerald-400 hover:bg-emerald-50/60 hover:text-emerald-700">
              <ImagePlus className="h-5 w-5" />
              <span className="text-sm font-bold">
                Klik untuk unggah gambar soal (opsional)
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

        {/* Specific Score Weight */}
        {folder.config.scoreMode === 'specific' && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
            <label className="block text-sm font-bold text-slate-800 mb-1.5">
              Bobot Nilai Soal Ini
            </label>
            <input
              type="number"
              min={0}
              value={currentQ.poin ?? 10}
              onChange={(e) =>
                updateCurrentQuestion({ poin: parseInt(e.target.value, 10) || 0 })
              }
              placeholder="Contoh: 15"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold tabular-nums text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}

        {/* Toolbar Equation ala Materi */}
        <div className="mt-5">
          <EquationToolbar
            activeTargetLabel={activeTargetLabel}
            onOpenSymbolModal={() => setSymbolModalOpen(true)}
            onInsertSnippet={insertEquationSnippet}
          />
        </div>
        </div>

        {/* Editor Pertanyaan + Hasil Equation Otomatis */}
        <div
          data-tutorial-id="tutorial-quiz-editor"
          className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2"
        >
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
              placeholder="Tuliskan pertanyaan di sini... Contoh: Hitung volume kubus dengan $s = 6\text{ cm}$!"
              className="min-h-[120px] flex-1 resize-y rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm leading-relaxed text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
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

        {/* Options A-E with Live Equation Preview */}
        <div
          data-tutorial-id="tutorial-quiz-options"
          className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4"
        >
          <p className="mb-3 text-sm font-bold text-slate-800">
            Isi Pilihan Jawaban &amp; Pilih Kunci Jawaban yang Benar (Mendukung Equation)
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
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 bg-white hover:border-emerald-300'
                  }`}
                >
                  <div className="flex min-h-[38px] items-center gap-2.5">
                    <input
                      type="radio"
                      name={`correctOpt-${safeIdx}`}
                      checked={isSelected}
                      onChange={() => handleSelectCorrect(i)}
                      onClick={(e) => e.stopPropagation()}
                      className="h-5 w-5 accent-emerald-600 cursor-pointer shrink-0"
                      aria-label={`Tandai opsi ${label} sebagai jawaban benar`}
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
                      className="w-full border-0 border-b border-slate-300 bg-transparent py-1 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  {optValue.trim() !== '' && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-2 ml-9 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800"
                    >
                      <span className="shrink-0 text-[11px] font-extrabold uppercase tracking-wide text-sky-600">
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

        {/* Navigation & Save */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-200 pt-4">
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => setActiveIdx((prev) => Math.max(0, prev - 1))}
              className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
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
              className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-40"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            data-tutorial-id="tutorial-quiz-save"
            onClick={onDone}
            className="min-h-[44px] rounded-xl bg-emerald-600 px-6 py-2 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700"
          >
            Simpan Soal
          </button>
        </div>
      </div>

      <MathSymbolModal
        open={symbolModalOpen}
        onInsert={(code) => insertEquationSnippet(code, false)}
        onClose={() => setSymbolModalOpen(false)}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Hapus Soal Ini?"
        message={`Soal nomor ${safeIdx + 1} akan dihapus dari folder ${folderName}.`}
        confirmLabel="Hapus Soal"
        onConfirm={handleDeleteQuestion}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
};
