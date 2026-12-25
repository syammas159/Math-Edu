import React from 'react';
import { FunctionSquare, Sigma } from 'lucide-react';
import { MathText } from './MathText';

export const QUICK_EQUATIONS = [
  { label: 'Pecahan', code: '\\frac{a}{b}' },
  { label: 'Pangkat', code: '^{2}' },
  { label: 'Akar', code: '\\sqrt{x}' },
  { label: 'cm²', code: '\\text{ cm}^2' },
  { label: 'cm³', code: '\\text{ cm}^3' },
  { label: 'Vol Kubus', code: '$$V = s^3$$' },
  { label: 'Luas Kubus', code: '$$L = 6 \\times s^2$$' },
  { label: 'Luas Balok', code: '$$L = 2(pl + pt + lt)$$' },
  { label: 'Vol Limas', code: '$$V = \\frac{1}{3} \\times L_{\\text{alas}} \\times t$$' },
] as const;

export function computeInsertedMathText(
  text: string,
  start: number,
  end: number,
  snippet: string,
  wrapDollar = false
): { nextVal: string; nextCursorPos: number } {
  const safeStart = Math.max(0, Math.min(start, text.length));
  const safeEnd = Math.max(safeStart, Math.min(end, text.length));
  const selected = text.slice(safeStart, safeEnd);

  let inserted = snippet;
  if (wrapDollar) {
    inserted = selected ? `${snippet}${selected}${snippet}` : `${snippet}x^2${snippet}`;
  } else if (!snippet.startsWith('$')) {
    const before = text.slice(0, safeStart);
    const openDollars = (before.match(/\$/g) || []).length;
    const inMath = openDollars % 2 === 1;
    inserted = inMath ? snippet : `$${snippet}$`;
  }

  const nextVal = `${text.slice(0, safeStart)}${inserted}${text.slice(safeEnd)}`;
  return {
    nextVal,
    nextCursorPos: safeStart + inserted.length,
  };
}

export const FormattedMathContent: React.FC<{
  text: string;
  emptyPlaceholder?: string;
}> = ({ text, emptyPlaceholder = 'Hasil equation otomatis akan tampil di sini...' }) => {
  if (!text.trim()) {
    return <p className="text-sm text-slate-400">{emptyPlaceholder}</p>;
  }

  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-800">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={i} className="h-1" />;
        }
        const isFormulaOnly =
          trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4;
        if (isFormulaOnly) {
          return (
            <div
              key={i}
              className="my-1.5 overflow-x-auto rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-center text-slate-900"
            >
              <MathText text={trimmed} />
            </div>
          );
        }
        return (
          <p key={i} className="break-words">
            <MathText text={line} />
          </p>
        );
      })}
    </div>
  );
};

interface EquationToolbarProps {
  activeTargetLabel: string;
  onOpenSymbolModal: () => void;
  onInsertSnippet: (snippet: string, wrapDollar?: boolean) => void;
}

export const EquationToolbar: React.FC<EquationToolbarProps> = ({
  activeTargetLabel,
  onOpenSymbolModal,
  onInsertSnippet,
}) => {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <FunctionSquare className="h-4 w-4 text-sky-600" />
          <span className="text-sm font-extrabold text-slate-900">
            Penulisan &amp; Equation Matematika
          </span>
        </div>
        <span className="text-xs font-semibold text-slate-500">
          Target sisip · <strong className="text-sky-600">{activeTargetLabel}</strong>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onOpenSymbolModal}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-sky-700"
        >
          <Sigma className="h-3.5 w-3.5" />
          Simbol LaTeX
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onInsertSnippet('$', true)}
          className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-sky-300 hover:text-sky-700"
        >
          Sebaris ($...$)
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onInsertSnippet('$$', true)}
          className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-sky-300 hover:text-sky-700"
        >
          Blok ($$...$$)
        </button>
        <span className="mx-0.5 text-slate-300" aria-hidden="true">
          |
        </span>
        {QUICK_EQUATIONS.map((eq) => (
          <button
            key={eq.label}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsertSnippet(eq.code, false)}
            className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-sky-300 hover:text-sky-700"
          >
            {eq.label}
          </button>
        ))}
      </div>
    </div>
  );
};
