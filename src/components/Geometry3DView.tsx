import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Hand,
  HelpCircle,
  Layers,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Palette,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { ShapeType } from '../types/ludoEdu';
import { MathText } from './MathText';
import {
  BALOK_NET_SPECS,
  buildShapeNetRig,
  BuiltNetRig,
  GridBoxSpec,
  KUBUS_NET_SPECS,
  NET_FACE_PALETTE,
  NET_PATTERNS,
  NetPatternId,
} from '../utils/geometryNets';

interface ShapeMetadata {
  label: string;
  sisi: number;
  rusuk: number;
  titikSudut: number;
  volumeFormula: string;
  luasFormula: string;
}

const SHAPE_INFO: Record<ShapeType, ShapeMetadata> = {
  kubus: {
    label: 'Kubus',
    sisi: 6,
    rusuk: 12,
    titikSudut: 8,
    volumeFormula: '$V = s^3$',
    luasFormula: '$L = 6s^2$',
  },
  balok: {
    label: 'Balok',
    sisi: 6,
    rusuk: 12,
    titikSudut: 8,
    volumeFormula: '$V = p \\times l \\times t$',
    luasFormula: '$L = 2(pl + pt + lt)$',
  },
  prisma: {
    label: 'Prisma Segitiga',
    sisi: 5,
    rusuk: 9,
    titikSudut: 6,
    volumeFormula: '$V = L_{alas} \\times t$',
    luasFormula: '$L = 2L_{alas} + (K_{alas} \\times t)$',
  },
  limas: {
    label: 'Limas Segiempat',
    sisi: 5,
    rusuk: 8,
    titikSudut: 5,
    volumeFormula: '$V = \\frac{1}{3} \\times L_{alas} \\times t$',
    luasFormula: '$L = L_{alas} + \\sum L_{sisi\\ tegak}$',
  },
};

function disposeGroup(group: THREE.Group | null) {
  if (!group) return;
  const disposedMaterials = new Set<THREE.Material>();
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!disposedMaterials.has(m)) {
          disposedMaterials.add(m);
          m.dispose();
        }
      });
    }
  });
}

/** Compute proportional 2D SVG rectangles directly from a GridBoxSpec so icons always match the 3D net */
function computeGridBoxSvgRects(spec: GridBoxSpec): {
  x: number;
  y: number;
  w: number;
  h: number;
  isRoot: boolean;
}[] {
  const coordSet = new Set(spec.cells.map(([c, r]) => `${c},${r}`));
  const root = spec.cells[spec.rootIndex] || spec.cells[0];
  const visited = new Set<string>([`${root[0]},${root[1]}`]);
  const placed = new Map<string, { x: number; y: number; w: number; h: number; dim: { x: number; z: number; y: number }; isRoot: boolean }>();
  placed.set(`${root[0]},${root[1]}`, {
    x: 0,
    y: 0,
    w: spec.initDim.x,
    h: spec.initDim.z,
    dim: { ...spec.initDim },
    isRoot: true,
  });

  const queue: [number, number][] = [root];
  while (queue.length > 0) {
    const [c, r] = queue.shift()!;
    const cur = placed.get(`${c},${r}`)!;
    const dirs = [
      { dc: 0, dr: -1, w: cur.dim.x, h: cur.dim.y, dim: { x: cur.dim.x, z: cur.dim.y, y: cur.dim.z }, x: cur.x, y: cur.y - cur.dim.y },
      { dc: 0, dr: 1, w: cur.dim.x, h: cur.dim.y, dim: { x: cur.dim.x, z: cur.dim.y, y: cur.dim.z }, x: cur.x, y: cur.y + cur.h },
      { dc: -1, dr: 0, w: cur.dim.y, h: cur.dim.z, dim: { x: cur.dim.y, z: cur.dim.z, y: cur.dim.x }, x: cur.x - cur.dim.y, y: cur.y },
      { dc: 1, dr: 0, w: cur.dim.y, h: cur.dim.z, dim: { x: cur.dim.y, z: cur.dim.z, y: cur.dim.x }, x: cur.x + cur.w, y: cur.y },
    ];
    for (const d of dirs) {
      const k = `${c + d.dc},${r + d.dr}`;
      if (!coordSet.has(k) || visited.has(k)) continue;
      visited.add(k);
      placed.set(k, { x: d.x, y: d.y, w: d.w, h: d.h, dim: d.dim, isRoot: false });
      queue.push([c + d.dc, r + d.dr]);
    }
  }

  const raw = Array.from(placed.values());
  const minX = Math.min(...raw.map((r) => r.x));
  const minY = Math.min(...raw.map((r) => r.y));
  const maxX = Math.max(...raw.map((r) => r.x + r.w));
  const maxY = Math.max(...raw.map((r) => r.y + r.h));
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const pad = 2.5;
  const scale = (36 - pad * 2) / Math.max(spanX, spanY);
  const offsetX = (36 - spanX * scale) / 2;
  const offsetY = (36 - spanY * scale) / 2;

  return raw.map((r) => ({
    x: offsetX + (r.x - minX) * scale,
    y: offsetY + (r.y - minY) * scale,
    w: r.w * scale,
    h: r.h * scale,
    isRoot: r.isRoot,
  }));
}

/** Tiny 2D SVG diagram representing each net pattern on selector buttons */
const NetMiniIcon: React.FC<{
  shape: ShapeType;
  pattern: NetPatternId;
  active: boolean;
  sizeClass?: string;
}> = ({ shape, pattern, active, sizeClass = 'h-5 w-5' }) => {
  const stroke = active ? '#0284C7' : '#64748B';
  const fillMain = active ? '#BAE6FD' : '#CBD5E1';
  const fillWing = active ? '#E0F2FE' : '#F8FAFC';

  if (shape === 'kubus' || shape === 'balok') {
    const spec =
      shape === 'kubus'
        ? KUBUS_NET_SPECS[pattern] || KUBUS_NET_SPECS.pola1
        : BALOK_NET_SPECS[pattern] || BALOK_NET_SPECS.pola1;
    const rects = computeGridBoxSvgRects(spec);
    return (
      <svg viewBox="0 0 36 36" className={`${sizeClass} shrink-0`} aria-hidden="true">
        {rects.map((r, i) => (
          <rect
            key={i}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            fill={r.isRoot ? fillMain : fillWing}
            stroke={stroke}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    );
  }

  if (shape === 'prisma') {
    if (pattern === 'pola5') {
      return (
        <svg viewBox="0 0 36 36" className={`${sizeClass} shrink-0`} aria-hidden="true">
          <polygon points="13.5,22 22.5,22 18,14.5" fill={fillMain} stroke={stroke} strokeWidth="1.25" strokeLinejoin="round" />
          <rect x="13.5" y="6.5" width="9" height="8" fill={fillWing} stroke={stroke} strokeWidth="1.2" />
          <polygon points="13.5,6.5 22.5,6.5 18,1.5" fill={fillWing} stroke={stroke} strokeWidth="1.2" />
          <polygon points="13.5,22 18,14.5 11.5,10.5 7,18" fill={fillWing} stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="22.5,22 18,14.5 24.5,10.5 29,18" fill={fillWing} stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 36 36" className={`${sizeClass} shrink-0`} aria-hidden="true">
        <rect x="5" y="11" width="8.5" height="14" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
        <rect x="13.5" y="11" width="9" height="14" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
        <rect x="22.5" y="11" width="8.5" height="14" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
        {pattern === 'pola1' && (
          <>
            <polygon points="13.5,11 22.5,11 18,3" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
            <polygon points="13.5,25 22.5,25 18,33" fill={fillMain} stroke={stroke} strokeWidth="1.3" />
          </>
        )}
        {pattern === 'pola2' && (
          <>
            <polygon points="5,11 13.5,11 9.25,3" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
            <polygon points="13.5,25 22.5,25 18,33" fill={fillMain} stroke={stroke} strokeWidth="1.3" />
          </>
        )}
        {pattern === 'pola3' && (
          <>
            <polygon points="22.5,11 31,11 26.75,3" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
            <polygon points="13.5,25 22.5,25 18,33" fill={fillMain} stroke={stroke} strokeWidth="1.3" />
          </>
        )}
        {pattern === 'pola4' && (
          <>
            <polygon points="5,11 13.5,11 9.25,3" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
            <polygon points="5,25 13.5,25 9.25,33" fill={fillMain} stroke={stroke} strokeWidth="1.3" />
          </>
        )}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 36" className={`${sizeClass} shrink-0`} aria-hidden="true">
      <rect x="13" y="13" width="10" height="10" fill={fillMain} stroke={stroke} strokeWidth="1.3" />
      <polygon points="13,13 23,13 18,4" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
      <polygon points="13,23 23,23 18,32" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
      {pattern === 'pola1' ? (
        <>
          <polygon points="13,13 13,23 4,18" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
          <polygon points="23,13 23,23 32,18" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
        </>
      ) : (
        <>
          <polygon points="13,13 18,4 7,4" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
          <polygon points="23,23 18,32 29,32" fill={fillWing} stroke={stroke} strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
};

/** Tiny isometric 3D icon representing the original closed solid */
const OriginalMiniIcon: React.FC<{ shape: ShapeType; active: boolean }> = ({
  shape,
  active,
}) => {
  const stroke = active ? '#0284C7' : '#64748B';
  const topFill = active ? '#E0F2FE' : '#F8FAFC';
  const leftFill = active ? '#BAE6FD' : '#CBD5E1';
  const rightFill = active ? '#7DD3FC' : '#94A3B8';

  if (shape === 'kubus') {
    return (
      <svg viewBox="0 0 36 36" className="h-5 w-5 shrink-0" aria-hidden="true">
        <polygon points="18,4 30,11 18,18 6,11" fill={topFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
        <polygon points="6,11 18,18 18,31 6,24" fill={leftFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
        <polygon points="30,11 18,18 18,31 30,24" fill={rightFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    );
  }

  if (shape === 'balok') {
    return (
      <svg viewBox="0 0 36 36" className="h-5 w-5 shrink-0" aria-hidden="true">
        <polygon points="15,8 33,15 21,21 3,14" fill={topFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
        <polygon points="3,14 21,21 21,29 3,22" fill={leftFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
        <polygon points="33,15 21,21 21,29 33,23" fill={rightFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    );
  }

  if (shape === 'prisma') {
    return (
      <svg viewBox="0 0 36 36" className="h-5 w-5 shrink-0" aria-hidden="true">
        <polygon points="7,9 29,8 19,14" fill={topFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
        <polygon points="7,9 19,14 19,31 7,26" fill={leftFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
        <polygon points="19,14 29,8 29,25 19,31" fill={rightFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 36" className="h-5 w-5 shrink-0" aria-hidden="true">
      <polygon points="18,4 6,24 18,31" fill={leftFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
      <polygon points="18,4 18,31 30,24" fill={rightFill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
};

type ViewVariant = 'original' | NetPatternId;

interface Geometry3DViewProps {
  initialShape?: ShapeType;
  onStartTutorial?: () => void;
  onReturnToMaterials?: () => void;
  tutorialForceExpandDock?: boolean;
}

export const Geometry3DView: React.FC<Geometry3DViewProps> = ({
  initialShape = 'kubus',
  onStartTutorial,
  onReturnToMaterials,
  tutorialForceExpandDock = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [shape, setShape] = useState<ShapeType>(initialShape);
  const [viewVariant, setViewVariant] = useState<ViewVariant>('original');
  const [unfoldAmount, setUnfoldAmount] = useState<number>(0); // 0 = tertutup (3D), 1 = terbuka datar
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [mode3D, setMode3D] = useState<'lihat' | 'interaksi'>('lihat');
  const [isTransparent, setIsTransparent] = useState(false);
  const [colorfulFaces, setColorfulFaces] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [netPage, setNetPage] = useState(0);
  const [netGalleryOpen, setNetGalleryOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [highlightedCount, setHighlightedCount] = useState(0);
  const [isCompactHeight, setIsCompactHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight <= 520 : false
  );

  const shapeRef = useRef<ShapeType>(shape);
  shapeRef.current = shape;
  const modeRef = useRef(mode3D);
  modeRef.current = mode3D;
  const viewVariantRef = useRef<ViewVariant>(viewVariant);
  viewVariantRef.current = viewVariant;
  const transparentRef = useRef(isTransparent);
  transparentRef.current = isTransparent;
  const colorfulRef = useRef(colorfulFaces);
  colorfulRef.current = colorfulFaces;
  const targetUnfoldRef = useRef(0);
  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;
  const autoDirRef = useRef<1 | -1>(1);
  const setUnfoldUiRef = useRef<(v: number) => void>(() => {});
  setUnfoldUiRef.current = (v: number) => setUnfoldAmount(v);
  const setAutoPlayUiRef = useRef<(v: boolean) => void>(() => {});
  setAutoPlayUiRef.current = (v: boolean) => setAutoPlay(v);
  const setHighlightedCountRef = useRef<(v: number) => void>(() => {});
  setHighlightedCountRef.current = (v: number) => setHighlightedCount(v);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<BuiltNetRig | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const lastUiSyncRef = useRef<number>(0);

  // When shape changes, keep original mode if active; otherwise reset to pola1 closed
  const handleSelectShape = (nextShape: ShapeType) => {
    setShape(nextShape);
    setNetPage(0);
    setNetGalleryOpen(false);
    setViewVariant((prev) => (prev === 'original' ? 'original' : 'pola1'));
    autoPlayRef.current = false;
    setAutoPlay(false);
    autoDirRef.current = 1;
    targetUnfoldRef.current = 0;
    setUnfoldAmount(0);
    setHighlightedCount(0);
  };

  // Switch between Original solid and any Net Pattern (always restart from 0%)
  const handleSelectVariant = (nextVariant: ViewVariant) => {
    if (nextVariant !== 'original') {
      const idx = NET_PATTERNS[shape].findIndex((p) => p.id === nextVariant);
      if (idx >= 0) {
        setNetPage(Math.floor(idx / 2));
      }
    }
    setNetGalleryOpen(false);
    if (nextVariant === viewVariant) return;
    autoPlayRef.current = false;
    setAutoPlay(false);
    autoDirRef.current = 1;
    targetUnfoldRef.current = 0;
    lastUiSyncRef.current = 0;
    setUnfoldAmount(0);
    setHighlightedCount(0);
    setViewVariant(nextVariant);
  };

  // Rebuild hinged 3D net rig when shape or variant changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      disposeGroup(rigRef.current.root);
    }

    const patternForRig: NetPatternId = viewVariant === 'original' ? 'pola1' : viewVariant;
    const nextRig = buildShapeNetRig(
      shape,
      patternForRig,
      transparentRef.current,
      colorfulRef.current
    );
    targetUnfoldRef.current = 0;
    autoDirRef.current = 1;
    nextRig.setUnfoldAmount(0);
    nextRig.root.position.set(0, -0.82, 0);
    scene.add(nextRig.root);
    rigRef.current = nextRig;
    setHighlightedCount(0);
    requestRenderRef.current();
  }, [shape, viewVariant]);

  // Toggle solid vs transparent faces and pastel vs classic colors (preserving highlights)
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    rig.faces.forEach((entry) => {
      const mat = entry.mesh.material as THREE.MeshStandardMaterial;
      mat.visible = !isTransparent;
      entry.mesh.castShadow = false;
      mat.color.setHex(
        colorfulFaces
          ? NET_FACE_PALETTE[entry.faceIndex % NET_FACE_PALETTE.length]
          : 0xf7f1dc
      );
      if (entry.isHighlighted) {
        mat.emissive.setHex(0x0ea5e9);
        mat.emissiveIntensity = 0.28;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    });
    requestRenderRef.current();
  }, [isTransparent, colorfulFaces]);

  // Reset face detach/highlights when switching out of Original mode or Interaksi mode
  useEffect(() => {
    if (viewVariant !== 'original' || mode3D !== 'interaksi') {
      const rig = rigRef.current;
      if (rig) {
        rig.faces.forEach((entry) => {
          entry.isDetached = false;
          entry.isHighlighted = false;
          const mat = entry.mesh.material as THREE.MeshStandardMaterial;
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        });
      }
      setHighlightedCount(0);
      requestRenderRef.current();
    }
  }, [viewVariant, mode3D]);

  // Kick render loop when autoplay toggles
  useEffect(() => {
    requestRenderRef.current();
  }, [autoPlay]);

  const handleManualUnfoldChange = (value: number) => {
    autoPlayRef.current = false;
    setAutoPlay(false);
    targetUnfoldRef.current = value;
    rigRef.current?.setAllTargets(value);
    setUnfoldAmount(value);
    requestRenderRef.current();
  };

  const handleQuickFold = (open: boolean) => {
    const rig = rigRef.current;
    const avg = rig ? rig.getAverageUnfold() : targetUnfoldRef.current;
    if (open && avg >= 0.995) {
      autoPlayRef.current = false;
      setAutoPlay(false);
      targetUnfoldRef.current = 1;
      rig?.setAllTargets(1);
      setUnfoldAmount(1);
      requestRenderRef.current();
      return;
    }
    if (!open && avg <= 0.005) {
      autoPlayRef.current = false;
      setAutoPlay(false);
      targetUnfoldRef.current = 0;
      rig?.setAllTargets(0);
      setUnfoldAmount(0);
      requestRenderRef.current();
      return;
    }
    autoDirRef.current = open ? 1 : -1;
    targetUnfoldRef.current = avg;
    rig?.setAllTargets(avg);
    autoPlayRef.current = true;
    setAutoPlay(true);
    requestRenderRef.current();
  };

  // One-way automatic unfold/fold: opens smoothly to 100% and STOPS there (never loops back to 0%)
  const handleToggleAutoPlay = () => {
    if (autoPlayRef.current) {
      autoPlayRef.current = false;
      setAutoPlay(false);
      if (rigRef.current) {
        const avg = rigRef.current.getAverageUnfold();
        targetUnfoldRef.current = avg;
        setUnfoldAmount(Math.round(avg * 100) / 100);
      }
      requestRenderRef.current();
      return;
    }

    const avg = rigRef.current ? rigRef.current.getAverageUnfold() : targetUnfoldRef.current;
    // Open to 100% and stop at 100%; if already at 100%, user click closes once to 0% and stops
    const dir: 1 | -1 = avg >= 0.99 ? -1 : 1;
    autoDirRef.current = dir;
    targetUnfoldRef.current = avg;
    rigRef.current?.setAllTargets(avg);
    autoPlayRef.current = true;
    setAutoPlay(true);
    requestRenderRef.current();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let cleanupScene: (() => void) | null = null;

    const initRafId = requestAnimationFrame(() => {
      if (disposed || !container) return;

      const width = Math.max(container.clientWidth, 240);
      const height = Math.max(container.clientHeight, 160);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xd6e6fb);
      scene.fog = new THREE.Fog(0xd6e6fb, 15, 32);
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
      camera.position.set(5.0, 4.7, 6.7);

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });

      const isSoftwareGl = (() => {
        try {
          const gl = renderer.getContext();
          if (!gl) return true;
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
          const gpu = String(gl.getParameter(param));
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return false;
        }
      })();

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = false;

      const canvas = renderer.domElement;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      container.appendChild(canvas);

      // Studio environment
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      // 3-point studio lighting + hemisphere fill (tanpa bayangan agar ringan)
      const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0xcbd5e1, 0.78);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
      keyLight.position.set(6, 10, 7);
      keyLight.castShadow = false;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
      rimLight.position.set(-6, 5, -6);
      scene.add(rimLight);

      // Ground grid flush below unfolded net
      const gridHelper = new THREE.GridHelper(16, 16, 0x7c93b8, 0xb8cae2);
      gridHelper.position.y = -0.84;
      scene.add(gridHelper);

      // Initial hinged net rig
      const initPattern: NetPatternId =
        viewVariantRef.current === 'original' ? 'pola1' : viewVariantRef.current;
      const initRig = buildShapeNetRig(
        shapeRef.current,
        initPattern,
        transparentRef.current,
        colorfulRef.current
      );
      initRig.setUnfoldAmount(0);
      initRig.root.position.y = -0.82;
      scene.add(initRig.root);
      rigRef.current = initRig;

      const controls = new OrbitControls(camera, canvas);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minDistance = 3.0;
      controls.maxDistance = 16;
      controls.target.set(0, -0.46, 0);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        const dt = Math.min((now - lastTime) / 1000, 0.08);
        lastTime = now;
        renderDirty = false;

        let needsMoreFrames = controls.update();
        const rig = rigRef.current;

        if (autoPlayRef.current && rig) {
          const speed = 0.48; // ~2.1s full open or close
          let next = targetUnfoldRef.current + autoDirRef.current * speed * dt;
          if (autoDirRef.current === 1 && next >= 1) {
            next = 1;
            targetUnfoldRef.current = 1;
            rig.setAllTargets(1);
            autoPlayRef.current = false;
            setAutoPlayUiRef.current(false);
            lastUiSyncRef.current = now;
            setUnfoldUiRef.current(1);
          } else if (autoDirRef.current === -1 && next <= 0) {
            next = 0;
            targetUnfoldRef.current = 0;
            rig.setAllTargets(0);
            autoPlayRef.current = false;
            setAutoPlayUiRef.current(false);
            lastUiSyncRef.current = now;
            setUnfoldUiRef.current(0);
          } else {
            targetUnfoldRef.current = next;
            rig.setAllTargets(next);
          }
          needsMoreFrames = true;
        }

        let anyHingeMoving = false;
        if (rig) {
          const lambda = autoPlayRef.current ? 14 : 10;
          for (let i = 0; i < rig.hinges.length; i++) {
            const h = rig.hinges[i];
            if (Math.abs(h.currentUnfold - h.targetUnfold) > 0.0008) {
              h.currentUnfold = THREE.MathUtils.damp(
                h.currentUnfold,
                h.targetUnfold,
                lambda,
                dt
              );
              rig.applyHinge(i);
              anyHingeMoving = true;
              needsMoreFrames = true;
            } else if (h.currentUnfold !== h.targetUnfold) {
              h.currentUnfold = h.targetUnfold;
              rig.applyHinge(i);
            }
          }

          const avgT = rig.getAverageUnfold();
          // Smoothly recenter XZ offset as the net unfolds flat so it stays framed
          rig.root.position.x = -rig.unfoldedCenter.x * avgT;
          rig.root.position.z = -rig.unfoldedCenter.z * avgT;

          // Keep slider % synced cleanly during autoplay OR manual per-face hinge folding
          if ((autoPlayRef.current || anyHingeMoving) && now - lastUiSyncRef.current > 60) {
            lastUiSyncRef.current = now;
            const rounded =
              avgT >= 0.995 ? 1 : avgT <= 0.005 ? 0 : Math.round(avgT * 100) / 100;
            setUnfoldUiRef.current(rounded);
          }

          // Original mode: smoothly slide detached faces outward along their exact outward normal (local -Y)
          for (const entry of rig.faces) {
            const detachDist = entry.hingeIndex === -1 ? -0.5 : -0.78;
            const targetY =
              viewVariantRef.current === 'original' && entry.isDetached ? detachDist : 0;
            if (Math.abs(entry.mesh.position.y - targetY) > 0.002) {
              entry.mesh.position.y = THREE.MathUtils.damp(
                entry.mesh.position.y,
                targetY,
                10,
                dt
              );
              needsMoreFrames = true;
            } else if (entry.mesh.position.y !== targetY) {
              entry.mesh.position.y = targetY;
            }
          }
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);
    requestRender();

    // Pointer click raycasting in Mode Interaksi:
    // - In Jaring-Jaring mode: tap any hinged face to fold/unfold it while ALL seams stay welded together!
    // - In Original mode: tap any face to highlight/count it without detaching anything!
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6 || modeRef.current !== 'interaksi' || !rigRef.current) {
        return;
      }
      const rect = canvas.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNDC, camera);
      const rig = rigRef.current;
      const faceMeshes = rig.faces.map((f) => f.mesh);
      const intersects = raycaster.intersectObjects(faceMeshes, false);
      if (intersects.length > 0) {
        const hitMesh = intersects[0].object as THREE.Mesh;
        if (hitMesh.material instanceof THREE.Material && !hitMesh.material.visible) return;
        const entry = rig.faces.find((f) => f.mesh === hitMesh);
        if (!entry) return;

        if (viewVariantRef.current === 'original') {
          entry.isDetached = !entry.isDetached;
          const count = rig.faces.filter((f) => f.isDetached).length;
          setHighlightedCountRef.current(count);
          requestRender();
        } else if (entry.hingeIndex >= 0) {
          // Stop autoplay if running so user has full manual control per face
          if (autoPlayRef.current) {
            autoPlayRef.current = false;
            setAutoPlayUiRef.current(false);
          }
          const hinge = rig.hinges[entry.hingeIndex];
          if (hinge) {
            hinge.targetUnfold = hinge.targetUnfold > 0.5 ? 0 : 1;
            requestRender();
          }
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    let orientationTimerA = 0;
    let orientationTimerB = 0;

    const syncViewportSize = () => {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const rawW = rect.width || container.clientWidth;
      const rawH = rect.height || container.clientHeight;
      const w = Math.max(Math.round(rawW), 240);
      const h = Math.max(Math.round(rawH), 160);
      setIsCompactHeight(h <= 440 || window.innerHeight <= 520);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const scheduleOrientationSync = () => {
      syncViewportSize();
      clearTimeout(orientationTimerA);
      clearTimeout(orientationTimerB);
      orientationTimerA = window.setTimeout(syncViewportSize, 120);
      orientationTimerB = window.setTimeout(syncViewportSize, 320);
    };

      const resizeObserver = new ResizeObserver(syncViewportSize);
      resizeObserver.observe(container);
      window.addEventListener('resize', syncViewportSize);
      window.addEventListener('orientationchange', scheduleOrientationSync);
      window.visualViewport?.addEventListener('resize', syncViewportSize);
      syncViewportSize();
      controls.update();
      renderer.render(scene, camera);

      cleanupScene = () => {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        clearTimeout(orientationTimerA);
        clearTimeout(orientationTimerB);
        resizeObserver.disconnect();
        window.removeEventListener('resize', syncViewportSize);
        window.removeEventListener('orientationchange', scheduleOrientationSync);
        window.visualViewport?.removeEventListener('resize', syncViewportSize);
        controls.removeEventListener('change', requestRender);
        controls.dispose();
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        disposeGroup(rigRef.current?.root || null);
        rigRef.current = null;
        sceneRef.current = null;
        envTex.dispose();
        renderer.dispose();
        if (canvas.parentElement === container) {
          container.removeChild(canvas);
        }
      };
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(initRafId);
      cleanupScene?.();
    };
  }, []);

  const info = SHAPE_INFO[shape];
  const patternOptions = NET_PATTERNS[shape];
  const hasMoreThanTwoNets = patternOptions.length > 2;
  const totalNetPages = Math.max(1, Math.ceil(patternOptions.length / 2));
  const safeNetPage = Math.min(netPage, totalNetPages - 1);
  const visiblePatternOptions = patternOptions.slice(
    safeNetPage * 2,
    safeNetPage * 2 + 2
  );
  const isOriginal = viewVariant === 'original';
  const activePatternMeta = isOriginal
    ? null
    : patternOptions.find((p) => p.id === viewVariant) || patternOptions[0];
  const unfoldPercent = Math.round(unfoldAmount * 100);

  useEffect(() => {
    if (tutorialForceExpandDock) {
      setDockCollapsed(false);
    }
  }, [tutorialForceExpandDock]);

  return (
    <div className="relative flex min-h-[210px] h-full flex-1 w-full flex-col overflow-hidden bg-gradient-to-br from-[#D3E5FD] via-[#D9F1F6] to-[#DFE2FE]">
      {/* Top HUD Row: Left Spec Card + Right Tutorial Button (never overlap on narrow phones) */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 ${
          isCompactHeight ? 'p-2' : 'p-2.5 sm:p-4'
        }`}
      >
        <div
          data-tutorial-id="tutorial-3d-info"
          className={`min-w-0 overflow-hidden rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50/95 via-white/95 to-orange-50/90 shadow-md ${
            onReturnToMaterials
              ? isCompactHeight
                ? 'max-w-[min(200px,calc(100%-11.75rem))] sm:max-w-[min(240px,calc(100%-18rem))]'
                : 'max-w-[min(195px,calc(100%-12rem))] sm:max-w-[min(280px,calc(100%-19rem))] md:max-w-xs'
              : isCompactHeight
                ? 'max-w-[min(210px,calc(100%-6.25rem))]'
                : 'max-w-[min(225px,calc(100%-6.75rem))] sm:max-w-xs'
          }`}
        >
          <div
            className={`bg-gradient-to-r from-amber-500 to-orange-500 text-white ${
              isCompactHeight ? 'px-2.5 py-1' : 'px-3 py-1.5 sm:px-3.5'
            }`}
          >
            <h1
              className={`font-extrabold leading-tight truncate ${
                isCompactHeight ? 'text-[11px]' : 'text-xs sm:text-sm'
              }`}
            >
              {isOriginal ? `Bangun Ruang 3D · ${info.label}` : `Jaring-Jaring 3D · ${info.label}`}
            </h1>
          </div>
          <div className={isCompactHeight ? 'px-2.5 py-1' : 'px-3 py-2 sm:px-3.5'}>
            <div
              className={`flex flex-wrap items-center gap-1 font-bold text-slate-600 tabular-nums ${
                isCompactHeight ? 'text-[10px]' : 'gap-1.5 text-xs'
              }`}
            >
              <span>{info.sisi} Sisi</span>
              <span aria-hidden="true">·</span>
              <span>{info.rusuk} Rusuk</span>
              <span aria-hidden="true">·</span>
              <span>{info.titikSudut} Sudut</span>
            </div>
            {!isCompactHeight && (
              <div className="mt-1 hidden sm:flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs font-bold text-slate-800">
                <span>
                  <MathText text={info.volumeFormula} />
                </span>
                <span>
                  <MathText text={info.luasFormula} />
                </span>
              </div>
            )}
            <p
              className={`font-extrabold text-sky-700 ${
                isCompactHeight ? 'mt-0.5 text-[11px] leading-tight' : 'mt-1 text-xs'
              }`}
            >
              {isOriginal
                ? highlightedCount > 0
                  ? `Versi Original · Terpisah ${highlightedCount}/${info.sisi} sisi`
                  : 'Versi Original'
                : activePatternMeta?.name}
            </p>
            {mode3D === 'interaksi' && (
              <p
                className={`font-bold text-orange-600 ${
                  isCompactHeight ? 'mt-0.5 text-[10px] leading-tight' : 'mt-0.5 text-xs'
                }`}
              >
                {isOriginal
                  ? 'Ketuk sisi untuk memisahkan / menyatukan.'
                  : 'Ketuk sisi satu per satu untuk melipat / membuka.'}
              </p>
            )}
          </div>
        </div>

        {/* Top-Right HUD Action Buttons (Kembali ke Materi + Tutorial) */}
        {(onReturnToMaterials || onStartTutorial) && (
          <div className="pointer-events-none flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 shrink-0">
            {onReturnToMaterials && (
              <button
                type="button"
                onClick={onReturnToMaterials}
                title="Kembali ke halaman Materi"
                className={`feature-pop-sm pointer-events-auto inline-flex w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl border border-sky-300 bg-sky-600 font-extrabold text-white shadow-md hover:bg-sky-700 whitespace-nowrap ${
                  isCompactHeight
                    ? 'min-h-[36px] px-2.5 py-1 text-xs'
                    : 'min-h-[40px] sm:min-h-[42px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm'
                }`}
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Kembali ke Materi</span>
                <span className="sm:hidden">Materi</span>
              </button>
            )}
            {onStartTutorial && (
              <button
                type="button"
                data-tutorial-id="tutorial-feature-btn"
                onClick={onStartTutorial}
                className={`feature-pop-sm pointer-events-auto inline-flex w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50/95 font-extrabold text-amber-900 shadow-md hover:bg-amber-100 whitespace-nowrap ${
                  isCompactHeight
                    ? 'min-h-[36px] px-2.5 py-1 text-xs'
                    : 'min-h-[40px] sm:min-h-[42px] px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm'
                }`}
              >
                <HelpCircle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>Tutorial</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Dedicated Unobstructed 3D Viewport */}
      <div
        ref={mountRef}
        data-tutorial-id="tutorial-3d-canvas"
        className="min-h-0 flex-1 w-full touch-none cursor-grab active:cursor-grabbing"
      />

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-gradient-to-br from-[#D3E5FD] via-[#D9F1F6] to-[#DFE2FE] p-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-lg">
            <p className="text-sm sm:text-[15px] font-bold text-slate-800">
              Konteks WebGL sedang dipulihkan...
            </p>
          </div>
        </div>
      )}

      {/* Compact Collapsible Bottom Control Dock */}
      <div
        data-tutorial-id="tutorial-3d-dock"
        className={`absolute left-1/2 z-10 w-[min(940px,calc(100%-16px))] max-h-[calc(100%-10px)] -translate-x-1/2 ${
          isCompactHeight ? 'bottom-1.5' : 'bottom-2.5'
        }`}
      >
        <div className={`${isCompactHeight ? 'mb-1' : 'mb-1.5'} flex justify-center`}>
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 font-extrabold text-slate-700 shadow-sm hover:bg-slate-50 ${
              isCompactHeight ? 'min-h-[32px] px-3 py-0.5 text-[11px]' : 'min-h-[38px] px-3.5 py-1 text-xs'
            }`}
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> Tampilkan Kontrol
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> Sembunyikan Kontrol
              </>
            )}
          </button>
        </div>

        {!dockCollapsed && (
          <div
            className={`relative rounded-2xl border border-sky-300/80 bg-gradient-to-r from-sky-50/95 via-blue-50/95 to-indigo-100/90 shadow-xl ${
              isCompactHeight ? 'space-y-1 p-1.5' : 'space-y-2 p-2.5 sm:p-3'
            }`}
          >
            {/* Upward Net Pattern Gallery Popover (for shapes with > 2 nets) */}
            {netGalleryOpen && hasMoreThanTwoNets && (
              <div
                className={`absolute bottom-full left-0 right-0 flex flex-col max-h-[calc(100dvh-var(--app-header-h,3.5rem)-9.5rem)] rounded-2xl border border-sky-300/80 bg-gradient-to-br from-sky-50/95 via-white/95 to-indigo-50/95 shadow-xl ${
                  isCompactHeight ? 'mb-1.5 p-2.5' : 'mb-2 p-3 sm:p-3.5'
                }`}
              >
                <div
                  className={`flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 ${
                    isCompactHeight ? 'mb-1.5 pb-1.5' : 'mb-2.5 pb-2'
                  }`}
                >
                  <div className="min-w-0">
                    <h2 className="truncate text-xs sm:text-sm font-extrabold text-slate-800">
                      Daftar Jaring-Jaring {info.label} ({patternOptions.length} Pola)
                    </h2>
                    {!isCompactHeight && (
                      <p className="text-xs sm:text-sm font-medium text-slate-500">
                        Pilih salah satu pola untuk langsung membuka model 3D-nya.
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setNetGalleryOpen(false)}
                    className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 ${
                      isCompactHeight ? 'min-h-[36px] min-w-[36px]' : 'min-h-[44px] min-w-[44px]'
                    }`}
                    aria-label="Tutup daftar jaring-jaring"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="min-h-0 flex-1 grid max-h-[min(14rem,calc(100dvh-var(--app-header-h,3.5rem)-13rem))] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
                  {patternOptions.map((opt) => {
                    const active = viewVariant === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectVariant(opt.id)}
                        title={opt.description}
                        className={`flex min-h-[40px] items-center gap-2 rounded-xl border p-2 text-left transition-colors duration-150 ${
                          active
                            ? 'border-sky-500 bg-sky-50 text-sky-800'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:bg-white'
                        }`}
                      >
                        <NetMiniIcon
                          shape={shape}
                          pattern={opt.id}
                          active={active}
                          sizeClass="h-8 w-8"
                        />
                        <span className="min-w-0 truncate text-xs font-extrabold">
                          {opt.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Row 1: Buka / Tutup Otomatis (stops at 100%) + Manual Slider (hidden in Original mode) */}
            {!isOriginal && (
              <div
                className={`flex items-center gap-1.5 sm:gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2 ${
                  isCompactHeight ? 'py-1' : 'py-1.5'
                }`}
              >
                <button
                  type="button"
                  onClick={handleToggleAutoPlay}
                  title={
                    autoPlay
                      ? 'Jeda animasi'
                      : unfoldPercent >= 99
                        ? 'Tutup otomatis ke 0%'
                        : 'Buka otomatis ke 100% lalu berhenti'
                  }
                  className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-extrabold whitespace-nowrap shadow-sm ${
                    isCompactHeight ? 'min-h-[36px]' : 'min-h-[44px]'
                  } ${
                    autoPlay
                      ? 'bg-amber-400 text-slate-900 hover:bg-amber-300'
                      : 'bg-sky-600 text-white hover:bg-sky-700'
                  }`}
                >
                  {autoPlay ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Jeda</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Otomatis</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickFold(false)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 whitespace-nowrap hover:bg-slate-100 ${
                    isCompactHeight ? 'min-h-[36px]' : 'min-h-[44px]'
                  }`}
                  title="Tutup perlahan menjadi bangun ruang 3D"
                  aria-label="Tutup jaring-jaring"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Tutup</span>
                </button>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={unfoldPercent}
                  onChange={(e) => handleManualUnfoldChange(Number(e.target.value) / 100)}
                  aria-label="Geser untuk membuka atau menutup jaring-jaring"
                  className="h-2 min-w-0 flex-1 cursor-pointer accent-sky-600"
                />

                <button
                  type="button"
                  onClick={() => handleQuickFold(true)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 whitespace-nowrap hover:bg-slate-100 ${
                    isCompactHeight ? 'min-h-[36px]' : 'min-h-[44px]'
                  }`}
                  title="Buka perlahan menjadi jaring-jaring datar"
                  aria-label="Buka jaring-jaring"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Buka</span>
                </button>

                <span className="w-10 sm:w-11 shrink-0 text-right text-xs font-extrabold tabular-nums text-sky-700">
                  {unfoldPercent}%
                </span>
              </div>
            )}

            {/* Row 2: Single-line Shape, Original + Net Carousel (with arrows if > 2), Mode & Appearance */}
            <div className="flex items-center gap-1.5 overflow-x-auto touch-pan-x pb-0.5 lg:justify-between lg:pb-0">
              <div className="flex shrink-0 items-center gap-1.5">
                <select
                  id="shape-select"
                  aria-label="Pilih bangun ruang"
                  value={shape}
                  onChange={(e) => handleSelectShape(e.target.value as ShapeType)}
                  className={`rounded-xl border border-slate-300 bg-white px-2.5 text-xs sm:text-sm font-bold text-slate-800 focus:border-sky-500 focus:outline-none ${
                    isCompactHeight ? 'min-h-[36px]' : 'min-h-[44px]'
                  }`}
                >
                  <option value="kubus">Kubus</option>
                  <option value="balok">Balok</option>
                  <option value="prisma">Prisma Segitiga</option>
                  <option value="limas">Limas Segiempat</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleSelectVariant('original')}
                  title={`Tampilan bangun ruang ${info.label} original`}
                  className={`feature-pop-sm inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold whitespace-nowrap ${
                    isCompactHeight ? 'min-h-[36px]' : 'min-h-[44px]'
                  } ${
                    isOriginal
                      ? 'border-sky-500 bg-sky-50 text-sky-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                  }`}
                >
                  <OriginalMiniIcon shape={shape} active={isOriginal} />
                  <span>Original</span>
                </button>

                {hasMoreThanTwoNets && (
                  <button
                    type="button"
                    onClick={() =>
                      setNetPage((p) => (p - 1 + totalNetPages) % totalNetPages)
                    }
                    title="Model jaring-jaring sebelumnya"
                    aria-label="Model jaring-jaring sebelumnya"
                    className={`feature-pop-sm inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:text-sky-600 ${
                      isCompactHeight ? 'min-h-[36px] min-w-[36px]' : 'min-h-[44px] min-w-[44px]'
                    }`}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}

                {visiblePatternOptions.map((opt) => {
                  const active = viewVariant === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectVariant(opt.id)}
                      title={opt.description}
                      className={`feature-pop-sm inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold whitespace-nowrap ${
                        isCompactHeight ? 'min-h-[36px]' : 'min-h-[44px]'
                      } ${
                        active
                          ? 'border-sky-500 bg-sky-50 text-sky-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                      }`}
                    >
                      <NetMiniIcon shape={shape} pattern={opt.id} active={active} />
                      <span>{opt.shortLabel}</span>
                    </button>
                  );
                })}

                {hasMoreThanTwoNets && (
                  <>
                    <button
                      type="button"
                      onClick={() => setNetPage((p) => (p + 1) % totalNetPages)}
                      title="Model jaring-jaring lainnya"
                      aria-label="Model jaring-jaring lainnya"
                      className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors duration-150 hover:border-sky-300 hover:text-sky-600 ${
                        isCompactHeight ? 'min-h-[36px] min-w-[36px]' : 'min-h-[44px] min-w-[44px]'
                      }`}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setNetGalleryOpen((v) => !v)}
                      title={`Lihat semua ${patternOptions.length} pola jaring-jaring ${info.label}`}
                      aria-label="Lihat semua pola jaring-jaring"
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-extrabold transition-colors duration-150 whitespace-nowrap ${
                        isCompactHeight ? 'min-h-[36px]' : 'min-h-[44px]'
                      } ${
                        netGalleryOpen
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:text-sky-700'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      <span className="tabular-nums">
                        {safeNetPage + 1}/{totalNetPages}
                      </span>
                    </button>
                  </>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 gap-0.5">
                  <button
                    type="button"
                    onClick={() => setMode3D('lihat')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition-colors duration-150 whitespace-nowrap ${
                      isCompactHeight ? 'min-h-[32px]' : 'min-h-[40px]'
                    } ${
                      mode3D === 'lihat'
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Lihat
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode3D('interaksi')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition-colors duration-150 whitespace-nowrap ${
                      isCompactHeight ? 'min-h-[32px]' : 'min-h-[40px]'
                    } ${
                      mode3D === 'interaksi'
                        ? 'bg-amber-400 text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Hand className="h-3.5 w-3.5" />
                    Interaksi
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setColorfulFaces((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors duration-150 whitespace-nowrap ${
                    isCompactHeight ? 'min-h-[36px]' : 'min-h-[44px]'
                  } ${
                    colorfulFaces
                      ? 'border-sky-500 bg-sky-50 text-sky-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                  }`}
                  title="Ganti skema warna sisi"
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>{colorfulFaces ? 'Pastel' : 'Klasik'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsTransparent((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors duration-150 whitespace-nowrap ${
                    isCompactHeight ? 'min-h-[36px]' : 'min-h-[44px]'
                  } ${
                    isTransparent
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                  }`}
                  title="Ganti tampilan solid atau transparan"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>{isTransparent ? 'Solid' : 'Transparan'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
