import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Box,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  FunctionSquare,
  ImagePlus,
  Maximize2,
  Plus,
  Sigma,
  Trash2,
  X,
} from 'lucide-react';
import {
  createEmptyMaterial,
  MaterialItem,
  ShapeType,
} from '../types/ludoEdu';
import { MathText } from './MathText';
import { MathSymbolModal } from './MathSymbolModal';
import { compressImageFile } from '../utils/imageCompress';

interface MaterialsHubProps {
  folderName?: string;
  canEdit: boolean;
  materials: MaterialItem[];
  initialEditMode?: boolean;
  initialTopicId?: string;
  onUpdateMaterials: (next: MaterialItem[]) => void;
  onOpen3D?: (shape: ShapeType, topicId?: string) => void;
}

const QUICK_EQUATIONS = [
  { label: 'Pecahan', code: '\\frac{a}{b}' },
  { label: 'Pangkat', code: '^{2}' },
  { label: 'Akar', code: '\\sqrt{x}' },
  { label: 'cm²', code: '\\text{ cm}^2' },
  { label: 'cm³', code: '\\text{ cm}^3' },
  { label: 'Vol Kubus', code: '$$V = s^3$$' },
  { label: 'Luas Kubus', code: '$$L = 6 \\times s^2$$' },
  { label: 'Luas Balok', code: '$$L = 2(pl + pt + lt)$$' },
  { label: 'Vol Limas', code: '$$V = \\frac{1}{3} \\times L_{\\text{alas}} \\times t$$' },
];

interface ShapeTheme {
  pageBg: string;
  diagramBg: string;
  workspaceBorder: string;
  workspaceBg: string;
  headerBg: string;
  itemSelected: string;
  itemIdle: string;
  badgeIdle: string;
  imageBorder: string;
  captionBg: string;
  formulaBox: string;
  formulaTitle: string;
  formulaAccent: string;
  contentPanel: string;
  contentDivider: string;
  contentTitle: string;
  formulaLineBg: string;
}

const SHAPE_THEMES: Record<ShapeType | 'lainnya', ShapeTheme> = {
  kubus: {
    pageBg: 'bg-transparent',
    diagramBg: 'bg-gradient-to-br from-sky-100/80 via-blue-50/70 to-cyan-100/75',
    workspaceBorder: 'border-sky-300/80',
    workspaceBg: 'bg-gradient-to-br from-sky-50/95 via-blue-50/90 to-cyan-100/80',
    headerBg: 'bg-gradient-to-r from-sky-500 to-blue-600',
    itemSelected: 'border-sky-600 bg-sky-600 text-white shadow-sm',
    itemIdle: 'border-sky-200/80 bg-white/85 text-slate-700 hover:border-sky-400 hover:bg-sky-50',
    badgeIdle: 'border border-sky-200 bg-sky-100/80 text-sky-700',
    imageBorder: 'border-sky-200/80 bg-white/80',
    captionBg: 'border-sky-200/80 bg-sky-50/90 text-slate-700',
    formulaBox: 'border-sky-200/90 bg-white/80',
    formulaTitle: 'text-sky-700',
    formulaAccent: 'border-sky-200 border-t-2 border-t-sky-500',
    contentPanel: 'border-sky-200/80 bg-white/85',
    contentDivider: 'border-sky-200/80',
    contentTitle: 'text-sky-700',
    formulaLineBg: 'border-sky-200 bg-sky-50/80',
  },
  balok: {
    pageBg: 'bg-transparent',
    diagramBg: 'bg-gradient-to-br from-emerald-100/80 via-teal-50/70 to-cyan-100/75',
    workspaceBorder: 'border-emerald-300/80',
    workspaceBg: 'bg-gradient-to-br from-emerald-50/95 via-teal-50/90 to-cyan-100/80',
    headerBg: 'bg-gradient-to-r from-emerald-500 to-teal-600',
    itemSelected: 'border-emerald-600 bg-emerald-600 text-white shadow-sm',
    itemIdle: 'border-emerald-200/80 bg-white/85 text-slate-700 hover:border-emerald-400 hover:bg-emerald-50',
    badgeIdle: 'border border-emerald-200 bg-emerald-100/80 text-emerald-700',
    imageBorder: 'border-emerald-200/80 bg-white/80',
    captionBg: 'border-emerald-200/80 bg-emerald-50/90 text-slate-700',
    formulaBox: 'border-emerald-200/90 bg-white/80',
    formulaTitle: 'text-emerald-700',
    formulaAccent: 'border-emerald-200 border-t-2 border-t-emerald-500',
    contentPanel: 'border-emerald-200/80 bg-white/85',
    contentDivider: 'border-emerald-200/80',
    contentTitle: 'text-emerald-700',
    formulaLineBg: 'border-emerald-200 bg-emerald-50/80',
  },
  prisma: {
    pageBg: 'bg-transparent',
    diagramBg: 'bg-gradient-to-br from-amber-100/80 via-orange-50/70 to-yellow-100/75',
    workspaceBorder: 'border-amber-300/80',
    workspaceBg: 'bg-gradient-to-br from-amber-50/95 via-orange-50/90 to-yellow-100/80',
    headerBg: 'bg-gradient-to-r from-orange-500 to-amber-500',
    itemSelected: 'border-orange-500 bg-orange-500 text-white shadow-sm',
    itemIdle: 'border-amber-200/80 bg-white/85 text-slate-700 hover:border-orange-400 hover:bg-orange-50',
    badgeIdle: 'border border-orange-200 bg-orange-100/80 text-orange-700',
    imageBorder: 'border-amber-200/80 bg-white/80',
    captionBg: 'border-amber-200/80 bg-amber-50/90 text-slate-700',
    formulaBox: 'border-amber-200/90 bg-white/80',
    formulaTitle: 'text-orange-700',
    formulaAccent: 'border-amber-200 border-t-2 border-t-orange-500',
    contentPanel: 'border-amber-200/80 bg-white/85',
    contentDivider: 'border-amber-200/80',
    contentTitle: 'text-orange-700',
    formulaLineBg: 'border-amber-200 bg-amber-50/80',
  },
  limas: {
    pageBg: 'bg-transparent',
    diagramBg: 'bg-gradient-to-br from-purple-100/80 via-violet-50/70 to-fuchsia-100/75',
    workspaceBorder: 'border-purple-300/80',
    workspaceBg: 'bg-gradient-to-br from-purple-50/95 via-violet-50/90 to-indigo-100/80',
    headerBg: 'bg-gradient-to-r from-purple-500 to-violet-600',
    itemSelected: 'border-violet-600 bg-violet-600 text-white shadow-sm',
    itemIdle: 'border-purple-200/80 bg-white/85 text-slate-700 hover:border-purple-400 hover:bg-purple-50',
    badgeIdle: 'border border-purple-200 bg-purple-100/80 text-purple-700',
    imageBorder: 'border-purple-200/80 bg-white/80',
    captionBg: 'border-purple-200/80 bg-purple-50/90 text-slate-700',
    formulaBox: 'border-purple-200/90 bg-white/80',
    formulaTitle: 'text-purple-700',
    formulaAccent: 'border-purple-200 border-t-2 border-t-purple-500',
    contentPanel: 'border-purple-200/80 bg-white/85',
    contentDivider: 'border-purple-200/80',
    contentTitle: 'text-purple-700',
    formulaLineBg: 'border-purple-200 bg-purple-50/80',
  },
  lainnya: {
    pageBg: 'bg-transparent',
    diagramBg: 'bg-gradient-to-br from-sky-100/80 via-indigo-50/70 to-blue-100/75',
    workspaceBorder: 'border-sky-300/80',
    workspaceBg: 'bg-gradient-to-br from-sky-50/95 via-indigo-50/90 to-blue-100/80',
    headerBg: 'bg-gradient-to-r from-sky-500 to-blue-600',
    itemSelected: 'border-sky-600 bg-sky-600 text-white shadow-sm',
    itemIdle: 'border-sky-200/80 bg-white/85 text-slate-700 hover:border-sky-400 hover:bg-sky-50',
    badgeIdle: 'border border-sky-200 bg-sky-100/80 text-sky-700',
    imageBorder: 'border-sky-200/80 bg-white/80',
    captionBg: 'border-sky-200/80 bg-sky-50/90 text-slate-700',
    formulaBox: 'border-sky-200/90 bg-white/80',
    formulaTitle: 'text-sky-700',
    formulaAccent: 'border-sky-200 border-t-2 border-t-sky-500',
    contentPanel: 'border-sky-200/80 bg-white/85',
    contentDivider: 'border-sky-200/80',
    contentTitle: 'text-sky-700',
    formulaLineBg: 'border-sky-200 bg-sky-50/80',
  },
};

const ShapeDiagramFallback: React.FC<{ shape: ShapeType | 'lainnya'; title: string }> = ({
  shape,
  title,
}) => {
  const theme = SHAPE_THEMES[shape] || SHAPE_THEMES.lainnya;
  return (
    <div className={`flex h-full w-full flex-col items-center justify-center ${theme.diagramBg} p-4 text-center`}>
      {shape === 'kubus' && (
        <svg viewBox="0 0 180 150" className="h-36 w-44" aria-label={title}>
          <polygon points="50,45 120,45 145,25 75,25" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="120,45 145,25 145,95 120,115" fill="#7DD3FC" stroke="#0284C7" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="50" y="45" width="70" height="70" fill="#E0F2FE" fillOpacity="0.9" stroke="#0284C7" strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="75" y1="25" x2="75" y2="95" stroke="#475569" strokeWidth="1.6" strokeDasharray="4 4" />
          <line x1="50" y1="115" x2="75" y2="95" stroke="#475569" strokeWidth="1.6" strokeDasharray="4 4" />
          <line x1="75" y1="95" x2="145" y2="95" stroke="#475569" strokeWidth="1.6" strokeDasharray="4 4" />
          <text x="82" y="132" fontSize="13" fontWeight="700" fill="#0F172A">s</text>
          <text x="36" y="84" fontSize="13" fontWeight="700" fill="#0F172A">s</text>
        </svg>
      )}
      {shape === 'balok' && (
        <svg viewBox="0 0 210 150" className="h-36 w-48" aria-label={title}>
          <polygon points="35,50 135,50 168,26 68,26" fill="#A7F3D0" stroke="#059669" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="135,50 168,26 168,94 135,118" fill="#6EE7B7" stroke="#059669" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="35" y="50" width="100" height="68" fill="#D1FAE5" fillOpacity="0.9" stroke="#059669" strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="68" y1="26" x2="68" y2="94" stroke="#475569" strokeWidth="1.6" strokeDasharray="4 4" />
          <line x1="35" y1="118" x2="68" y2="94" stroke="#475569" strokeWidth="1.6" strokeDasharray="4 4" />
          <line x1="68" y1="94" x2="168" y2="94" stroke="#475569" strokeWidth="1.6" strokeDasharray="4 4" />
          <text x="82" y="135" fontSize="13" fontWeight="700" fill="#0F172A">p</text>
          <text x="155" y="114" fontSize="13" fontWeight="700" fill="#0F172A">l</text>
          <text x="21" y="88" fontSize="13" fontWeight="700" fill="#0F172A">t</text>
        </svg>
      )}
      {shape === 'prisma' && (
        <svg viewBox="0 0 180 150" className="h-36 w-44" aria-label={title}>
          {/* Alas segitiga di bagian bawah */}
          <polygon
            points="40,104 92,128 142,102"
            fill="#FDE68A"
            fillOpacity="0.92"
            stroke="#EA580C"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="40" y1="104" x2="142" y2="102" stroke="#475569" strokeWidth="1.6" strokeDasharray="4 3" />
          {/* Dua sisi tegak persegi panjang di depan (semi-transparan agar alas tetap tampak) */}
          <polygon
            points="40,36 92,58 92,128 40,104"
            fill="#FEF3C7"
            fillOpacity="0.68"
            stroke="#EA580C"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="92,58 142,34 142,102 92,128"
            fill="#FDE68A"
            fillOpacity="0.76"
            stroke="#EA580C"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Tutup segitiga di bagian atas */}
          <polygon
            points="40,36 92,58 142,34"
            fill="#FCD34D"
            stroke="#EA580C"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <text x="148" y="74" fontSize="13" fontWeight="700" fill="#0F172A">t</text>
        </svg>
      )}
      {(shape === 'limas' || shape === 'lainnya') && (
        <svg viewBox="0 0 180 150" className="h-36 w-44" aria-label={title}>
          <polygon points="35,114 115,114 148,92 68,92" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="91,22 35,114 115,114" fill="#EDE9FE" fillOpacity="0.86" stroke="#7C3AED" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="91,22 115,114 148,92" fill="#C4B5FD" fillOpacity="0.85" stroke="#7C3AED" strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="91" y1="22" x2="68" y2="92" stroke="#475569" strokeWidth="1.6" strokeDasharray="4 4" />
          <line x1="91" y1="22" x2="91" y2="103" stroke="#EA580C" strokeWidth="1.8" strokeDasharray="3 3" />
          <text x="96" y="76" fontSize="13" fontWeight="700" fill="#0F172A">t</text>
        </svg>
      )}
      <p className="mt-1 text-sm font-bold text-slate-600">
        Ilustrasi {title}
      </p>
    </div>
  );
};

const FormattedMaterialContent: React.FC<{ text: string; formulaLineBg?: string }> = ({
  text,
  formulaLineBg = 'border-slate-200 bg-slate-50',
}) => {
  const lines = text.split('\n');
  return (
    <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-slate-700">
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
              className={`my-2 overflow-x-auto rounded-xl border px-3 py-2 text-center text-slate-800 ${formulaLineBg}`}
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

export const MaterialsHub: React.FC<MaterialsHubProps> = ({
  folderName,
  canEdit,
  materials,
  initialEditMode = false,
  initialTopicId,
  onUpdateMaterials,
  onOpen3D,
}) => {
  const [selectedId, setSelectedId] = useState<string>(() =>
    initialTopicId && materials.some((m) => m.id === initialTopicId)
      ? initialTopicId
      : materials[0]?.id || ''
  );
  const lastAppliedInitialTopicRef = useRef<string | undefined>(initialTopicId);
  const [editMode, setEditMode] = useState<boolean>(canEdit && initialEditMode);
  const [editorSubTab, setEditorSubTab] = useState<'content' | 'preview'>('content');
  const [imgIdx, setImgIdx] = useState(0);
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);
  const [symbolModalOpen, setSymbolModalOpen] = useState(false);
  const [symbolTarget, setSymbolTarget] = useState<{
    kind: 'content' | 'formula';
    formulaIdx?: number;
  }>({ kind: 'content' });

  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const cursorRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  useEffect(() => {
    if (!canEdit && editMode) {
      setEditMode(false);
    }
  }, [canEdit, editMode]);

  useEffect(() => {
    if (
      initialTopicId &&
      initialTopicId !== lastAppliedInitialTopicRef.current &&
      materials.some((m) => m.id === initialTopicId)
    ) {
      lastAppliedInitialTopicRef.current = initialTopicId;
      setSelectedId(initialTopicId);
    }
  }, [initialTopicId, materials]);

  useEffect(() => {
    if (materials.length > 0 && !materials.some((m) => m.id === selectedId)) {
      setSelectedId(materials[0].id);
    }
  }, [materials, selectedId]);

  const activeMaterial =
    materials.find((m) => m.id === selectedId) || materials[0] || null;

  useEffect(() => {
    setImgIdx(0);
  }, [activeMaterial?.id]);

  const updateActiveMaterial = (patch: Partial<MaterialItem>) => {
    if (!activeMaterial) return;
    onUpdateMaterials(
      materials.map((m) => (m.id === activeMaterial.id ? { ...m, ...patch } : m))
    );
  };

  const handleAddMaterial = () => {
    const fresh = createEmptyMaterial();
    onUpdateMaterials([...materials, fresh]);
    setSelectedId(fresh.id);
    setEditMode(true);
    setEditorSubTab('content');
  };

  const handleDeleteMaterial = (id: string) => {
    if (materials.length <= 1) return;
    const next = materials.filter((m) => m.id !== id);
    onUpdateMaterials(next);
    if (selectedId === id && next[0]) {
      setSelectedId(next[0].id);
    }
  };

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !activeMaterial) return;
    const fileList = Array.from(files);
    e.target.value = '';

    const processed = await Promise.all(
      fileList.map(async (file) => {
        const result = await compressImageFile(file);
        return {
          url: result.dataUrl,
          caption: file.name.replace(/\.[^.]+$/, ''),
        };
      })
    );

    const nextImages = [...activeMaterial.images, ...processed];
    updateActiveMaterial({ images: nextImages });
    setImgIdx(nextImages.length - 1);
  };

  const saveContentCursor = () => {
    const el = contentRef.current;
    if (!el) return;
    cursorRef.current = {
      start: el.selectionStart ?? el.value.length,
      end: el.selectionEnd ?? el.value.length,
    };
  };

  const insertIntoContent = (snippet: string, wrapDollar = false) => {
    if (!activeMaterial) return;
    const text = activeMaterial.content;
    const el = contentRef.current;
    const start = el ? el.selectionStart ?? cursorRef.current.start : cursorRef.current.start;
    const end = el ? el.selectionEnd ?? cursorRef.current.end : cursorRef.current.end;

    const selected = text.slice(start, end);
    let inserted = snippet;
    if (wrapDollar) {
      inserted = selected ? `${snippet}${selected}${snippet}` : `${snippet}x^2${snippet}`;
    } else if (!snippet.startsWith('$')) {
      const before = text.slice(0, start);
      const after = text.slice(end);
      const openDollars = (before.match(/\$/g) || []).length;
      const inMath = openDollars % 2 === 1;
      inserted = inMath ? snippet : `$${snippet}$`;
      const updated = `${before}${inserted}${after}`;
      updateActiveMaterial({ content: updated });
      setTimeout(() => {
        if (contentRef.current) {
          const pos = start + inserted.length;
          contentRef.current.focus();
          contentRef.current.setSelectionRange(pos, pos);
        }
      }, 0);
      return;
    }

    const updated = `${text.slice(0, start)}${inserted}${text.slice(end)}`;
    updateActiveMaterial({ content: updated });
    setTimeout(() => {
      if (contentRef.current) {
        const pos = start + inserted.length;
        contentRef.current.focus();
        contentRef.current.setSelectionRange(pos, pos);
      }
    }, 0);
  };

  const handleSymbolInsert = (code: string) => {
    if (!activeMaterial) return;
    if (symbolTarget.kind === 'formula' && symbolTarget.formulaIdx !== undefined) {
      const idx = symbolTarget.formulaIdx;
      const cur = activeMaterial.formulas[idx] || '';
      const nextFormulas = [...activeMaterial.formulas];
      if (!cur.trim()) {
        nextFormulas[idx] = `$$${code}$$`;
      } else if (cur.trim().endsWith('$$')) {
        nextFormulas[idx] = cur.trim().replace(/\$\$$/, ` ${code}$$`);
      } else {
        nextFormulas[idx] = `${cur} ${code}`;
      }
      updateActiveMaterial({ formulas: nextFormulas });
    } else {
      insertIntoContent(code, false);
    }
    setSymbolModalOpen(false);
  };

  if (!activeMaterial) {
    return (
      <div className="mx-auto max-w-4xl p-6 text-center">
        <p className="text-sm sm:text-[15px] font-medium text-slate-600">Belum ada materi tersedia.</p>
        {canEdit && (
          <button
            type="button"
            onClick={handleAddMaterial}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-sky-700"
          >
            <Plus className="h-4 w-4" /> Tambah Materi Pertama
          </button>
        )}
      </div>
    );
  }

  const images = activeMaterial.images;
  const safeImgIdx = images.length > 0 ? Math.min(imgIdx, images.length - 1) : 0;
  const currentImg = images[safeImgIdx];
  const activeTheme = SHAPE_THEMES[activeMaterial.shape] || SHAPE_THEMES.lainnya;

  return (
    <div className={`w-full flex-1 ${activeTheme.pageBg}`}>
      <div className="materials-split-shell mx-auto w-full max-w-7xl flex-1 px-2.5 sm:px-4 py-2.5 sm:py-3">
      <div className="grid h-full grid-cols-1 gap-3 md:grid-cols-12 md:gap-3 lg:gap-4">
        {/* Sidebar Daftar Materi */}
        <aside
          data-tutorial-id="tutorial-mat-sidebar"
          className="materials-split-pane flex flex-col rounded-2xl border border-sky-300/80 bg-gradient-to-b from-sky-50/95 via-blue-50/90 to-indigo-100/80 p-2.5 sm:p-3 shadow-sm md:col-span-3"
        >
          <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-3 py-2.5 text-white shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-sm font-extrabold text-white leading-tight truncate">
                  {folderName || 'Bangun Ruang Sisi Datar'}
                </h1>
                <p className="text-xs font-semibold text-white/90 tabular-nums">
                  {materials.length} Topik Materi
                </p>
              </div>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={handleAddMaterial}
                title="Tambah Materi Baru"
                className="inline-flex min-h-[44px] min-w-[44px] md:min-h-[38px] md:min-w-[38px] shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-900 shadow-sm hover:bg-amber-300"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 md:flex-1 md:flex-col md:overflow-y-auto md:overflow-x-hidden md:pb-0">
            {materials.map((item, idx) => {
              const selected = item.id === activeMaterial.id;
              const itemTheme = SHAPE_THEMES[item.shape] || SHAPE_THEMES.lainnya;
              return (
                <div
                  key={item.id}
                  className={`feature-pop-sm group flex shrink-0 items-center justify-between rounded-xl border px-2.5 py-1.5 md:shrink ${
                    selected ? itemTheme.itemSelected : itemTheme.itemIdle
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold tabular-nums ${
                        selected
                          ? 'bg-white/20 text-white'
                          : itemTheme.badgeIdle
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{item.title}</p>
                      <p
                        className={`hidden truncate text-xs lg:block tabular-nums ${
                          selected ? 'text-white/90' : 'text-slate-500'
                        }`}
                      >
                        {item.images.length} gambar · {item.formulas.length} rumus
                      </p>
                    </div>
                  </button>
                  {canEdit && materials.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteMaterial(item.id)}
                      title="Hapus materi"
                      className={`ml-1.5 inline-flex md:hidden md:group-hover:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-1 ${
                        selected
                          ? 'text-white/90 hover:bg-white/20 hover:text-white'
                          : 'text-slate-400 hover:bg-rose-50 hover:text-rose-600'
                      }`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {onOpen3D && activeMaterial.shape !== 'lainnya' && (
            <button
              type="button"
              data-tutorial-id="tutorial-mat-open-3d"
              onClick={() => onOpen3D(activeMaterial.shape as ShapeType, activeMaterial.id)}
              className="feature-pop-sm mt-2.5 hidden md:flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-2 text-sm font-bold text-white shadow-sm hover:from-amber-600 hover:to-orange-600"
            >
              <Box className="h-4 w-4 shrink-0" />
              <span className="truncate">Buka 3D {activeMaterial.title}</span>
            </button>
          )}
        </aside>

        {/* Workspace Materi */}
        <section
          className={`materials-split-pane flex flex-col overflow-hidden rounded-2xl border shadow-sm md:col-span-9 ${activeTheme.workspaceBorder} ${activeTheme.workspaceBg}`}
        >
          {/* Header Top Strip */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-white ${activeTheme.headerBg}`}
          >
            <div className="min-w-0">
              <h2 className="truncate font-display text-base sm:text-xl font-extrabold text-white">
                {activeMaterial.title}
              </h2>
              <p className="truncate text-sm font-medium text-white/90">
                {activeMaterial.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpen3D && activeMaterial.shape !== 'lainnya' && (
                <button
                  type="button"
                  data-tutorial-id="tutorial-mat-open-3d"
                  onClick={() => onOpen3D(activeMaterial.shape as ShapeType, activeMaterial.id)}
                  className="inline-flex md:hidden min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-900 shadow-sm hover:bg-amber-300"
                >
                  <Box className="h-4 w-4" />
                  Buka 3D
                </button>
              )}

              {canEdit && (
                <div
                  data-tutorial-id="tutorial-mat-mode-switch"
                  className="inline-flex rounded-xl bg-black/15 p-1 gap-1"
                >
                  <button
                    type="button"
                    onClick={() => setEditMode(false)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors duration-150 ${
                      !editMode
                        ? 'bg-white text-slate-800 shadow-sm'
                        : 'text-white/90 hover:text-white'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Tampilan Baca
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditMode(true)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors duration-150 ${
                      editMode
                        ? 'bg-amber-400 text-slate-900 shadow-sm'
                        : 'text-white/90 hover:text-white'
                    }`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Materi &amp; Gambar
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* MODE BACA (Landscape 2 kolom tanpa perlu scroll halaman di desktop/tablet) */}
          {!editMode && (
            <div
              data-tutorial-id="tutorial-mat-content"
              className="materials-split-pane grid flex-1 grid-cols-1 gap-3 p-3 md:grid-cols-12 md:p-4 lg:gap-4"
            >
              {/* Kiri: Wadah Gambar + Rumus Utama */}
              <div className="materials-split-scroll flex flex-col gap-3 md:col-span-5 pr-0.5">
                <div className={`relative overflow-hidden rounded-2xl border ${activeTheme.imageBorder}`}>
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    {currentImg ? (
                      <img
                        src={currentImg.url}
                        alt={currentImg.caption || activeMaterial.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain bg-white"
                      />
                    ) : (
                      <ShapeDiagramFallback
                        shape={activeMaterial.shape}
                        title={activeMaterial.title}
                      />
                    )}
                  </div>

                  {currentImg && (
                    <button
                      type="button"
                      onClick={() => setZoomUrl(currentImg.url)}
                      title="Perbesar Gambar"
                      className="absolute right-2.5 top-2.5 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:bg-slate-50"
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>
                  )}

                  {images.length > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-200 bg-white px-3 py-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setImgIdx((prev) => (prev - 1 + images.length) % images.length)
                        }
                        className="inline-flex min-h-[44px] items-center gap-1 px-1 text-sm font-bold text-slate-700 hover:text-sky-600"
                      >
                        <ChevronLeft className="h-4 w-4" /> Sebelumnya
                      </button>
                      <span className="text-sm font-extrabold text-slate-600 tabular-nums">
                        {safeImgIdx + 1} / {images.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setImgIdx((prev) => (prev + 1) % images.length)}
                        className="inline-flex min-h-[44px] items-center gap-1 px-1 text-sm font-bold text-slate-700 hover:text-sky-600"
                      >
                        Berikutnya <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {currentImg?.caption && (
                    <div className={`border-t px-3 py-2 text-center text-sm font-bold ${activeTheme.captionBg}`}>
                      {currentImg.caption}
                    </div>
                  )}
                </div>

                {/* Rumus Penting */}
                <div className={`rounded-2xl border p-3.5 ${activeTheme.formulaBox}`}>
                  <div className={`mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${activeTheme.formulaTitle}`}>
                    <Sigma className="h-4 w-4" />
                    Rumus Utama
                  </div>
                  {activeMaterial.formulas.length === 0 ? (
                    <p className="text-sm font-medium text-slate-500">
                      Belum ada daftar rumus utama.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {activeMaterial.formulas.map((f, idx) => (
                        <div
                          key={idx}
                          className={`overflow-x-auto rounded-xl border bg-white px-3 py-2 text-center text-sm sm:text-[15px] font-bold text-slate-800 shadow-sm ${activeTheme.formulaAccent}`}
                        >
                          <MathText text={f} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Kanan: Wadah Isi Materi & Equation */}
              <div className={`materials-split-scroll flex flex-col rounded-2xl border p-3.5 sm:p-4 md:col-span-7 ${activeTheme.contentPanel}`}>
                <div className={`mb-3 flex items-center justify-between border-b pb-2 ${activeTheme.contentDivider}`}>
                  <span className={`text-xs sm:text-sm font-extrabold uppercase tracking-wider ${activeTheme.contentTitle}`}>
                    Penjelasan &amp; Contoh Soal
                  </span>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setEditMode(true)}
                      className="min-h-[36px] text-sm font-bold text-sky-600 hover:underline"
                    >
                      + Edit Tulisan / Gambar
                    </button>
                  )}
                </div>
                <FormattedMaterialContent
                  text={activeMaterial.content}
                  formulaLineBg={activeTheme.formulaLineBg}
                />
              </div>
            </div>
          )}

          {/* MODE EDIT GURU (Wadah Gambar, Wadah Isi Materi & Equation Matematika) */}
          {editMode && canEdit && (
            <div className="materials-split-pane grid flex-1 grid-cols-1 gap-3 p-3 md:grid-cols-12 md:p-4 lg:gap-4">
              {/* Kolom Kiri Editor: Judul + Wadah Gambar + Rumus */}
              <div className="materials-split-scroll flex flex-col gap-3 md:col-span-5 pr-1">
                {/* Identitas Singkat */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-600">
                        Judul Topik
                      </label>
                      <input
                        type="text"
                        value={activeMaterial.title}
                        onChange={(e) => updateActiveMaterial({ title: e.target.value })}
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-800 focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-600">
                        Bentuk Bangun
                      </label>
                      <select
                        value={activeMaterial.shape}
                        onChange={(e) =>
                          updateActiveMaterial({
                            shape: e.target.value as ShapeType | 'lainnya',
                          })
                        }
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-800 focus:border-sky-500 focus:outline-none"
                      >
                        <option value="kubus">Kubus</option>
                        <option value="balok">Balok</option>
                        <option value="prisma">Prisma</option>
                        <option value="limas">Limas</option>
                        <option value="lainnya">Lainnya</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-600">
                      Ringkasan Subjudul
                    </label>
                    <input
                      type="text"
                      value={activeMaterial.subtitle}
                      onChange={(e) => updateActiveMaterial({ subtitle: e.target.value })}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Wadah Gambar Bangun Ruang */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-800">
                      Wadah Gambar Materi ({images.length})
                    </span>
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-sky-700">
                      <ImagePlus className="h-4 w-4" />
                      Unggah Gambar
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleUploadImages}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {images.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-3 text-center text-sm font-medium text-slate-500">
                      Belum ada gambar diunggah. Ilustrasi bangun ruang otomatis akan ditampilkan ke siswa.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {images.map((img, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5"
                        >
                          <img
                            src={img.url}
                            alt={img.caption || `Gambar ${i + 1}`}
                            referrerPolicy="no-referrer"
                            className="h-11 w-14 shrink-0 rounded-lg object-cover bg-white border border-slate-200"
                          />
                          <input
                            type="text"
                            placeholder="Keterangan gambar..."
                            value={img.caption}
                            onChange={(e) => {
                              const next = [...images];
                              next[i] = { ...next[i], caption: e.target.value };
                              updateActiveMaterial({ images: next });
                            }}
                            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:border-sky-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveMaterial({
                                images: images.filter((_, idx) => idx !== i),
                              })
                            }
                            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            title="Hapus gambar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Wadah Rumus Utama */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-800">
                      Daftar Rumus Utama
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveMaterial({
                          formulas: [...activeMaterial.formulas, '$$V = s^3$$'],
                        })
                      }
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-sky-600 px-3 py-1 text-xs font-bold text-white shadow-sm hover:bg-sky-700"
                    >
                      <Plus className="h-3.5 w-3.5" /> Rumus
                    </button>
                  </div>

                  <div className="space-y-2">
                    {activeMaterial.formulas.map((formula, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-200 bg-white p-2 space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={formula}
                            onChange={(e) => {
                              const next = [...activeMaterial.formulas];
                              next[idx] = e.target.value;
                              updateActiveMaterial({ formulas: next });
                            }}
                            placeholder="Contoh: $$V = p \times l \times t$$"
                            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-800 focus:border-sky-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setSymbolTarget({ kind: 'formula', formulaIdx: idx });
                              setSymbolModalOpen(true);
                            }}
                            title="Sisipkan Simbol"
                            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-sm font-extrabold text-sky-600 hover:border-sky-400"
                          >
                            Σ
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveMaterial({
                                formulas: activeMaterial.formulas.filter((_, i) => i !== idx),
                              })
                            }
                            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-center text-sm text-slate-800">
                          <MathText text={formula} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Kolom Kanan Editor: Isi Tulisan Materi + Toolbar Equation + Live Preview */}
              <div className="materials-split-pane flex flex-col rounded-2xl border border-sky-200/90 bg-gradient-to-br from-sky-50/85 via-white/95 to-indigo-50/85 p-3.5 md:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <div className="flex items-center gap-2">
                    <FunctionSquare className="h-4 w-4 text-sky-600" />
                    <span className="text-sm font-extrabold text-slate-800">
                      Isi Tulisan Materi &amp; Equation Matematika
                    </span>
                  </div>

                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 gap-1">
                    <button
                      type="button"
                      onClick={() => setEditorSubTab('content')}
                      className={`min-h-[38px] rounded-lg px-3 py-1 text-xs font-bold transition-colors duration-150 ${
                        editorSubTab === 'content'
                          ? 'bg-sky-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Tulis &amp; Pratinjau
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorSubTab('preview')}
                      className={`min-h-[38px] rounded-lg px-3 py-1 text-xs font-bold transition-colors duration-150 ${
                        editorSubTab === 'preview'
                          ? 'bg-sky-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Pratinjau Penuh
                    </button>
                  </div>
                </div>

                {/* Toolbar Equation */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSymbolTarget({ kind: 'content' });
                      setSymbolModalOpen(true);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm hover:bg-sky-700"
                  >
                    <Sigma className="h-3.5 w-3.5" />
                    Simbol LaTeX
                  </button>
                  <button
                    type="button"
                    onClick={() => insertIntoContent('$', true)}
                    className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-sky-700 hover:border-sky-400"
                  >
                    Sebaris ($...$)
                  </button>
                  <button
                    type="button"
                    onClick={() => insertIntoContent('$$', true)}
                    className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-sky-700 hover:border-sky-400"
                  >
                    Blok ($$...$$)
                  </button>
                  <span className="mx-0.5 text-slate-300">|</span>
                  {QUICK_EQUATIONS.map((eq) => (
                    <button
                      key={eq.label}
                      type="button"
                      onClick={() => insertIntoContent(eq.code, false)}
                      className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:border-sky-400 hover:text-sky-700"
                    >
                      {eq.label}
                    </button>
                  ))}
                </div>

                {editorSubTab === 'content' ? (
                  <div className="materials-split-pane mt-2.5 grid flex-1 grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-3">
                    <div className="materials-split-pane flex flex-col">
                      <label className="mb-1 text-xs font-extrabold text-slate-600">
                        Editor Teks &amp; LaTeX
                      </label>
                      <textarea
                        ref={contentRef}
                        value={activeMaterial.content}
                        onChange={(e) => updateActiveMaterial({ content: e.target.value })}
                        onClick={saveContentCursor}
                        onKeyUp={saveContentCursor}
                        onBlur={saveContentCursor}
                        placeholder="Ketik penjelasan materi di sini..."
                        className="min-h-[220px] flex-1 resize-none rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm leading-relaxed text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="materials-split-pane flex flex-col">
                      <span className="mb-1 text-xs font-extrabold text-slate-600">
                        Hasil Equation Otomatis
                      </span>
                      <div className={`flex-1 overflow-y-auto rounded-xl border p-3 ${activeTheme.contentPanel}`}>
                        <FormattedMaterialContent
                          text={activeMaterial.content}
                          formulaLineBg={activeTheme.formulaLineBg}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={`mt-2.5 flex-1 overflow-y-auto rounded-xl border p-4 ${activeTheme.contentPanel}`}>
                    <FormattedMaterialContent
                      text={activeMaterial.content}
                      formulaLineBg={activeTheme.formulaLineBg}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modal Zoom Gambar */}
      {zoomUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4"
          onClick={() => setZoomUrl(null)}
        >
          <div
            className="relative max-h-[92dvh] max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomUrl(null)}
              className="absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white/95 p-1.5 text-slate-700 shadow-sm hover:bg-slate-50"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={zoomUrl}
              alt={activeMaterial.title}
              referrerPolicy="no-referrer"
              className="max-h-[82dvh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      <MathSymbolModal
        open={symbolModalOpen}
        onInsert={handleSymbolInsert}
        onClose={() => setSymbolModalOpen(false)}
      />
      </div>
    </div>
  );
};
