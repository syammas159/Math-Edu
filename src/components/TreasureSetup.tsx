import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Sigma,
  Trash2,
} from 'lucide-react';
import { TreasureBoxItem, TreasureFolder } from '../types/ludoEdu';
import { MathText } from './MathText';
import { MathSymbolModal } from './MathSymbolModal';
import { ConfirmDialog } from './AppDialogs';

interface TreasureSetupProps {
  folderName: string;
  folder: TreasureFolder;
  onUpdateFolder: (updated: TreasureFolder) => void;
  onDone: () => void;
}

export const TreasureSetup: React.FC<TreasureSetupProps> = ({
  folderName,
  folder,
  onUpdateFolder,
  onDone,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [symbolOpen, setSymbolOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const soalInputRef = useRef<HTMLInputElement | null>(null);

  const boxes =
    folder.boxes.length > 0 ? folder.boxes : [{ soal: '', jawaban: '' }];
  const safeIdx = Math.min(activeIdx, boxes.length - 1);
  const currentBox = boxes[safeIdx];

  const updateCurrentBox = (patch: Partial<TreasureBoxItem>) => {
    const nextBoxes = boxes.map((b, idx) =>
      idx === safeIdx ? { ...b, ...patch } : b
    );
    onUpdateFolder({ ...folder, boxes: nextBoxes });
  };

  const handleAddBox = () => {
    const nextBoxes = [...boxes, { soal: '', jawaban: '' }];
    onUpdateFolder({ ...folder, boxes: nextBoxes });
    setActiveIdx(nextBoxes.length - 1);
  };

  const handleDeleteBox = () => {
    if (boxes.length <= 1) return;
    const nextBoxes = boxes.filter((_, idx) => idx !== safeIdx);
    onUpdateFolder({ ...folder, boxes: nextBoxes });
    setActiveIdx(Math.max(0, safeIdx - 1));
    setConfirmDeleteOpen(false);
  };

  const insertAtCursor = (snippet: string) => {
    const el = soalInputRef.current;
    const val = currentBox.soal;
    const start = el?.selectionStart ?? val.length;
    const end = el?.selectionEnd ?? val.length;
    updateCurrentBox({
      soal: val.slice(0, start) + snippet + val.slice(end),
    });
    setSymbolOpen(false);
    setTimeout(() => el?.focus(), 30);
  };

  const wrapWithDollar = () => {
    const el = soalInputRef.current;
    const val = currentBox.soal;
    const start = el?.selectionStart ?? val.length;
    const end = el?.selectionEnd ?? val.length;
    const nextVal =
      start === end
        ? val.slice(0, start) + '$$' + val.slice(end)
        : val.slice(0, start) + '$' + val.slice(start, end) + '$' + val.slice(end);
    updateCurrentBox({ soal: nextVal });
    setTimeout(() => {
      if (el) {
        el.focus();
        if (start === end) el.setSelectionRange(start + 1, start + 1);
      }
    }, 20);
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-3 sm:px-4 py-4 sm:py-6">
      <div className="rounded-2xl border border-purple-300/80 bg-gradient-to-br from-purple-50/95 via-violet-50/90 to-indigo-100/75 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-800">
              Edit Peti Harta Karun: {folderName}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500 tabular-nums">
              Peti Nomor {safeIdx + 1} dari {boxes.length}
            </p>
          </div>
          {boxes.length > 1 && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-extrabold text-rose-600 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Peti
            </button>
          )}
        </div>

        {/* Box Number Tabs */}
        <div
          data-tutorial-id="tutorial-treasure-nav"
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          {boxes.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`min-h-[44px] min-w-[44px] rounded-xl border px-2.5 text-sm font-extrabold tabular-nums transition-colors duration-150 ${
                idx === safeIdx
                  ? 'border-violet-600 bg-violet-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:bg-purple-50'
              }`}
            >
              {idx + 1}
            </button>
          ))}
          <button
            type="button"
            onClick={handleAddBox}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-violet-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Peti
          </button>
        </div>

        {/* Math Helper Toolbar */}
        <div
          data-tutorial-id="tutorial-treasure-tools"
          className="mt-5 flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={wrapWithDollar}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Bungkus ($)
          </button>
          <button
            type="button"
            onClick={() => setSymbolOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-violet-700"
          >
            <Sigma className="h-4 w-4" />
            Simbol Matematika
          </button>
        </div>

        {/* Question & Answer Fields */}
        <div data-tutorial-id="tutorial-treasure-fields">
        {/* Question Input */}
        <div className="mt-4">
          <label className="block text-sm font-bold text-slate-700 mb-1.5">
            Pertanyaan Peti #{safeIdx + 1}
          </label>
          <input
            ref={soalInputRef}
            type="text"
            value={currentBox.soal}
            onChange={(e) => updateCurrentBox({ soal: e.target.value })}
            placeholder="Tuliskan pertanyaan untuk membuka peti..."
            className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-violet-500 focus:outline-none"
          />
        </div>

        {currentBox.soal.trim() !== '' && (
          <div className="mt-2.5 flex min-h-[48px] items-center justify-center rounded-xl border border-purple-200 bg-purple-50/70 px-4 py-2.5 text-center text-sm text-slate-800">
            <MathText text={currentBox.soal} />
          </div>
        )}

        {/* Answer Input */}
        <div className="mt-4">
          <label className="block text-sm font-bold text-slate-700 mb-1.5">
            Jawaban Benar (Isian Singkat)
          </label>
          <input
            type="text"
            value={currentBox.jawaban}
            onChange={(e) => updateCurrentBox({ jawaban: e.target.value })}
            placeholder="Contoh: 125"
            className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-violet-500 focus:outline-none"
          />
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
              disabled={safeIdx >= boxes.length - 1}
              onClick={() =>
                setActiveIdx((prev) => Math.min(boxes.length - 1, prev + 1))
              }
              className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2 text-sm font-bold text-violet-700 hover:bg-purple-100 disabled:opacity-40"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            data-tutorial-id="tutorial-treasure-save"
            onClick={onDone}
            className="min-h-[44px] rounded-xl bg-violet-600 px-6 py-2 text-sm font-extrabold text-white shadow-sm hover:bg-violet-700"
          >
            Simpan Soal
          </button>
        </div>
      </div>

      <MathSymbolModal
        open={symbolOpen}
        onInsert={insertAtCursor}
        onClose={() => setSymbolOpen(false)}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Hapus Peti Ini?"
        message={`Peti nomor ${safeIdx + 1} akan dihapus dari set ${folderName}.`}
        confirmLabel="Hapus Peti"
        onConfirm={handleDeleteBox}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
};
