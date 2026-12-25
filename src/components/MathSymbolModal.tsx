import React from 'react';
import { X } from 'lucide-react';
import { MathText } from './MathText';

interface MathSymbolModalProps {
  open: boolean;
  onInsert: (snippet: string) => void;
  onClose: () => void;
}

const SYMBOLS = [
  { label: 'Pecahan', preview: '$\\frac{a}{b}$', code: '\\frac{a}{b}' },
  { label: 'Sepertiga', preview: '$\\frac{1}{3}$', code: '\\frac{1}{3}' },
  { label: 'Setengah', preview: '$\\frac{1}{2}$', code: '\\frac{1}{2}' },
  { label: 'Pangkat 2', preview: '$s^{2}$', code: 's^{2}' },
  { label: 'Pangkat 3', preview: '$s^{3}$', code: 's^{3}' },
  { label: 'Akar', preview: '$\\sqrt{x}$', code: '\\sqrt{angka}' },
  { label: 'Derajat', preview: '$90^{\\circ}$', code: '^{\\circ}' },
  { label: 'Pi', preview: '$\\pi$', code: '\\pi' },
  { label: 'Kali', preview: '$\\times$', code: '\\times' },
  { label: 'Bagi', preview: '$\\div$', code: '\\div' },
  { label: 'Plus Minus', preview: '$\\pm$', code: '\\pm' },
  { label: 'Tidak Sama', preview: '$\\neq$', code: '\\neq' },
  { label: 'Kurang Dari =', preview: '$\\le$', code: '\\le' },
  { label: 'Lebih Dari =', preview: '$\\ge$', code: '\\ge' },
  { label: 'Luas Alas', preview: '$L_{\\text{alas}}$', code: 'L_{\\text{alas}}' },
  { label: 'cm Persegi', preview: '$\\text{cm}^2$', code: '\\text{ cm}^2' },
  { label: 'cm Kubik', preview: '$\\text{cm}^3$', code: '\\text{ cm}^3' },
  { label: 'Segitiga', preview: '$\\triangle ABC$', code: '\\triangle ' },
];

export const MathSymbolModal: React.FC<MathSymbolModalProps> = ({
  open,
  onInsert,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Pilih Simbol Matematika</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik simbol untuk menyisipkan sintaks LaTeX ke posisi kursor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid max-h-72 grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
          {SYMBOLS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onInsert(item.code)}
              className="flex min-h-[56px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-center hover:border-sky-300 hover:bg-sky-50"
            >
              <span className="text-base text-slate-900">
                <MathText text={item.preview} />
              </span>
              <span className="mt-0.5 text-xs font-semibold text-slate-500">
                {item.label}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          Tutup
        </button>
      </div>
    </div>
  );
};
