import * as THREE from 'three';
import { ShapeType } from '../types/ludoEdu';

export type NetPatternId =
  | 'pola1'
  | 'pola2'
  | 'pola3'
  | 'pola4'
  | 'pola5'
  | 'pola6'
  | 'pola7'
  | 'pola8'
  | 'pola9'
  | 'pola10'
  | 'pola11';

export interface NetPatternOption {
  id: NetPatternId;
  name: string;
  shortLabel: string;
  description: string;
}

export interface GridBoxSpec {
  /** (col, row) coordinates of the 6 faces on a 2D integer grid */
  cells: [number, number][];
  /** Index inside `cells` that stays fixed as the horizontal Alas */
  rootIndex: number;
  /** Dimensions of the root face: x = width along col, z = depth along row, y = height when folded */
  initDim: { x: number; z: number; y: number };
}

const K = 1.55; // Kubus side length
const BP = 2.05; // Balok panjang
const BL = 1.25; // Balok lebar
const BT = 1.05; // Balok tinggi

/** Single source of truth for all 11 unique cube nets (matching the reference sheet) */
export const KUBUS_NET_SPECS: Record<string, GridBoxSpec> = {
  pola1: {
    // No. 1 (Salib / Cross — existing)
    cells: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]],
    rootIndex: 2,
    initDim: { x: K, z: K, y: K },
  },
  pola2: {
    // No. 9 (Huruf T — existing)
    cells: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2], [1, 3]],
    rootIndex: 3,
    initDim: { x: K, z: K, y: K },
  },
  pola3: {
    // No. 2
    cells: [[1, 0], [1, 1], [2, 1], [1, 2], [1, 3], [0, 3]],
    rootIndex: 1,
    initDim: { x: K, z: K, y: K },
  },
  pola4: {
    // No. 3
    cells: [[1, 0], [2, 0], [1, 1], [1, 2], [1, 3], [0, 3]],
    rootIndex: 2,
    initDim: { x: K, z: K, y: K },
  },
  pola5: {
    // No. 4
    cells: [[1, 0], [1, 1], [0, 2], [1, 2], [1, 3], [2, 3]],
    rootIndex: 3,
    initDim: { x: K, z: K, y: K },
  },
  pola6: {
    // No. 5
    cells: [[1, 0], [0, 1], [1, 1], [1, 2], [2, 2], [1, 3]],
    rootIndex: 2,
    initDim: { x: K, z: K, y: K },
  },
  pola7: {
    // No. 6 (1-3-2)
    cells: [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 3]],
    rootIndex: 2,
    initDim: { x: K, z: K, y: K },
  },
  pola8: {
    // No. 7 (2-2-2 Tangga)
    cells: [[2, 0], [2, 1], [1, 1], [1, 2], [0, 2], [0, 3]],
    rootIndex: 2,
    initDim: { x: K, z: K, y: K },
  },
  pola9: {
    // No. 8 (3-3)
    cells: [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [1, 4]],
    rootIndex: 2,
    initDim: { x: K, z: K, y: K },
  },
  pola10: {
    // No. 10 (1-3-2)
    cells: [[1, 0], [1, 1], [0, 2], [1, 2], [2, 2], [0, 3]],
    rootIndex: 3,
    initDim: { x: K, z: K, y: K },
  },
  pola11: {
    // No. 11 (1-3-2 Mendatar)
    cells: [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [2, 2]],
    rootIndex: 2,
    initDim: { x: K, z: K, y: K },
  },
};

/** Single source of truth for all 4 cuboid nets (A, B, C, D from the reference sheet) */
export const BALOK_NET_SPECS: Record<string, GridBoxSpec> = {
  pola1: {
    // D (Salib — existing)
    cells: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]],
    rootIndex: 2,
    initDim: { x: BP, z: BL, y: BT },
  },
  pola2: {
    // A (Huruf T — existing)
    cells: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2], [1, 3]],
    rootIndex: 3,
    initDim: { x: BP, z: BL, y: BT },
  },
  pola3: {
    // B (Berjajar Mendatar Bersilang)
    cells: [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]],
    rootIndex: 2,
    initDim: { x: BP, z: BL, y: BT },
  },
  pola4: {
    // C (Huruf T Mendatar)
    cells: [[3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]],
    rootIndex: 4,
    initDim: { x: BT, z: BP, y: BL },
  },
};

export const NET_PATTERNS: Record<ShapeType, NetPatternOption[]> = {
  kubus: [
    {
      id: 'pola1',
      name: 'Pola Salib (No. 1)',
      shortLabel: 'Salib (1)',
      description: 'Empat persegi berjajar lurus dengan satu sayap di kiri dan kanan.',
    },
    {
      id: 'pola2',
      name: 'Pola Huruf T (No. 9)',
      shortLabel: 'Huruf T (9)',
      description: 'Tiga persegi di bagian atas membentuk huruf T dengan ekor lurus ke bawah.',
    },
    {
      id: 'pola3',
      name: 'Pola No. 2 (1-4-1)',
      shortLabel: 'Pola (2)',
      description: 'Empat persegi tegak dengan sayap kiri di bawah dan sayap kanan di baris kedua.',
    },
    {
      id: 'pola4',
      name: 'Pola No. 3 (1-4-1)',
      shortLabel: 'Pola (3)',
      description: 'Empat persegi tegak dengan sayap di kedua ujung berlawanan.',
    },
    {
      id: 'pola5',
      name: 'Pola No. 4 (1-4-1)',
      shortLabel: 'Pola (4)',
      description: 'Empat persegi tegak dengan sayap kiri di baris ketiga dan kanan di paling bawah.',
    },
    {
      id: 'pola6',
      name: 'Pola No. 5 (1-4-1)',
      shortLabel: 'Pola (5)',
      description: 'Empat persegi tegak dengan dua sayap berselang di baris tengah.',
    },
    {
      id: 'pola7',
      name: 'Pola No. 6 (1-3-2)',
      shortLabel: 'Pola (6)',
      description: 'Tiga kolom bersusun 1-3-2 membentuk pola berundak simetris.',
    },
    {
      id: 'pola8',
      name: 'Pola No. 7 (2-2-2)',
      shortLabel: 'Pola (7)',
      description: 'Pola tangga 2-2-2 dari pojok kanan atas menuju kiri bawah.',
    },
    {
      id: 'pola9',
      name: 'Pola No. 8 (3-3)',
      shortLabel: 'Pola (8)',
      description: 'Dua jalur vertikal masing-masing tiga persegi yang saling menyambung.',
    },
    {
      id: 'pola10',
      name: 'Pola No. 10 (1-3-2)',
      shortLabel: 'Pola (10)',
      description: 'Tiga persegi mendatar dengan tambahan L di kiri bawah dan satu di kanan.',
    },
    {
      id: 'pola11',
      name: 'Pola No. 11 (1-3-2)',
      shortLabel: 'Pola (11)',
      description: 'Tiga persegi mendatar dengan dua persegi di kiri atas dan satu di bawah tengah.',
    },
  ],
  balok: [
    {
      id: 'pola1',
      name: 'Pola Salib (D)',
      shortLabel: 'Salib (D)',
      description: 'Dua sayap sisi samping berada di bagian tengah dekat alas balok.',
    },
    {
      id: 'pola2',
      name: 'Pola Huruf T (A)',
      shortLabel: 'Huruf T (A)',
      description: 'Dua sayap sisi samping berada di sisi paling atas membentuk huruf T.',
    },
    {
      id: 'pola3',
      name: 'Pola B (Mendatar)',
      shortLabel: 'Pola (B)',
      description: 'Empat sisi berjajar mendatar dengan dua tutup berlawanan atas dan bawah.',
    },
    {
      id: 'pola4',
      name: 'Pola C (T Mendatar)',
      shortLabel: 'Pola (C)',
      description: 'Empat sisi berjajar mendatar dengan kedua sayap menempel di sisi paling kanan.',
    },
  ],
  prisma: [
    {
      id: 'pola1',
      name: 'Pola Simetris',
      shortLabel: 'Simetris',
      description: 'Alas dan tutup segitiga sejajar di sisi tengah dengan dua sayap persegi panjang.',
    },
    {
      id: 'pola2',
      name: 'Pola Geser Kiri',
      shortLabel: 'Geser Kiri',
      description: 'Alas segitiga di tengah dan tutup segitiga bergeser ke persegi panjang kiri.',
    },
    {
      id: 'pola3',
      name: 'Pola Geser Kanan',
      shortLabel: 'Geser Kanan',
      description: 'Alas segitiga di tengah dan tutup segitiga bergeser ke persegi panjang kanan.',
    },
    {
      id: 'pola4',
      name: 'Pola Sejajar Kiri',
      shortLabel: 'Sejajar Kiri',
      description: 'Alas dan tutup segitiga sejajar menempel pada persegi panjang sisi kiri.',
    },
    {
      id: 'pola5',
      name: 'Pola Bintang',
      shortLabel: 'Bintang',
      description: 'Tiga persegi panjang tegak membuka langsung dari ketiga sisi alas segitiga.',
    },
  ],
  limas: [
    {
      id: 'pola1',
      name: 'Pola Bintang',
      shortLabel: 'Bintang',
      description: 'Keempat sisi segitiga tegak menempel langsung pada keempat sisi alas persegi.',
    },
    {
      id: 'pola2',
      name: 'Pola Rantai',
      shortLabel: 'Rantai',
      description: 'Dua segitiga menempel di sisi miring membentuk jaring-jaring zig-zag.',
    },
  ],
};

export interface HingeNode {
  pivot: THREE.Group;
  axis: THREE.Vector3;
  maxAngle: number;
  currentUnfold: number; // 0 = closed 3D solid, 1 = flat unfolded net
  targetUnfold: number;  // 0 = closed 3D solid, 1 = flat unfolded net
}

export interface NetFaceEntry {
  mesh: THREE.Mesh;
  faceIndex: number;
  hingeIndex: number; // -1 for fixed base (alas), >= 0 for hinged face
  isDetached: boolean; // used in Original mode to slide a face outward for inspection
  isHighlighted: boolean;
}

export interface BuiltNetRig {
  root: THREE.Group;
  hinges: HingeNode[];
  faces: NetFaceEntry[];
  /** Immediately set all hinges to unfoldT in [0, 1] (0 = closed 3D, 1 = flat net) */
  setUnfoldAmount: (unfoldT: number) => void;
  /** Set target unfold value for every hinge without snapping current angles */
  setAllTargets: (unfoldT: number) => void;
  /** Update quaternion for a single hinge from its currentUnfold value */
  applyHinge: (hingeIndex: number) => void;
  /** Update quaternions for all hinges from their currentUnfold values */
  applyAllHinges: () => void;
  /** Average current unfold across all hinges (0..1) */
  getAverageUnfold: () => number;
  /** Recenter helper bounds so flat net and closed solid both sit cleanly above grid */
  closedCenterY: number;
  unfoldedCenter: THREE.Vector3;
}

export const NET_FACE_PALETTE = [
  0x38bdf8, // Sky (Alas)
  0xfbbf24, // Amber
  0x34d399, // Emerald
  0xfb7185, // Rose
  0xa78bfa, // Violet
  0x2dd4bf, // Teal
];

const UP_VEC = new THREE.Vector3(0, 1, 0);

/** Create a flat polygon mesh lying in the XZ plane (y = 0) with crisp border edges */
function createPolygonFace(
  pointsXZ: [number, number][],
  faceIndex: number,
  isTransparent: boolean,
  colorfulFaces: boolean,
  lineMat: THREE.LineBasicMaterial
): THREE.Mesh {
  const geo = new THREE.BufferGeometry();
  const verts: number[] = [];
  for (let i = 1; i < pointsXZ.length - 1; i++) {
    const [x0, z0] = pointsXZ[0];
    const [x1, z1] = pointsXZ[i];
    const [x2, z2] = pointsXZ[i + 1];
    verts.push(x0, 0, z0, x1, 0, z1, x2, 0, z2);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: colorfulFaces ? NET_FACE_PALETTE[faceIndex % NET_FACE_PALETTE.length] : 0xf7f1dc,
    roughness: 0.42,
    metalness: 0.08,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  mat.visible = !isTransparent;

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  const edgePoints: number[] = [];
  for (let i = 0; i < pointsXZ.length; i++) {
    const [ax, az] = pointsXZ[i];
    const [bx, bz] = pointsXZ[(i + 1) % pointsXZ.length];
    edgePoints.push(ax, 0.002, az, bx, 0.002, bz);
  }
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePoints, 3));
  const edges = new THREE.LineSegments(edgeGeo, lineMat);
  mesh.add(edges);

  return mesh;
}

/** Computes unit vector in XZ plane perpendicular to edge p1->p2 that points AWAY from interiorPoint. */
function outwardPerpXZ(
  p1: [number, number],
  p2: [number, number],
  interiorPoint: [number, number]
): THREE.Vector3 {
  const ex = p2[0] - p1[0];
  const ez = p2[1] - p1[1];
  const len = Math.hypot(ex, ez) || 1;
  let nx = -ez / len;
  let nz = ex / len;
  const mx = (p1[0] + p2[0]) * 0.5;
  const mz = (p1[1] + p2[1]) * 0.5;
  const toInteriorX = interiorPoint[0] - mx;
  const toInteriorZ = interiorPoint[1] - mz;
  if (nx * toInteriorX + nz * toInteriorZ > 0) {
    nx = -nx;
    nz = -nz;
  }
  return new THREE.Vector3(nx, 0, nz).normalize();
}

function polygonCentroidXZ(pts: [number, number][]): [number, number] {
  let cx = 0;
  let cz = 0;
  for (const [x, z] of pts) {
    cx += x;
    cz += z;
  }
  return [cx / pts.length, cz / pts.length];
}

interface BuildContext {
  hinges: HingeNode[];
  faces: NetFaceEntry[];
  lineMat: THREE.LineBasicMaterial;
  isTransparent: boolean;
  colorfulFaces: boolean;
}

function attachHingedFace(
  ctx: BuildContext,
  parentGroup: THREE.Group,
  p1: [number, number],
  p2: [number, number],
  parentCentroid: [number, number],
  childPointsParentXZ: [number, number][],
  maxAngle: number,
  faceIndex: number
): { pivot: THREE.Group; childLocalPts: [number, number][]; childLocalCentroid: [number, number] } {
  const mx = (p1[0] + p2[0]) * 0.5;
  const mz = (p1[1] + p2[1]) * 0.5;
  const out = outwardPerpXZ(p1, p2, parentCentroid);
  const axis = new THREE.Vector3().crossVectors(out, UP_VEC).normalize();

  const pivot = new THREE.Group();
  pivot.position.set(mx, 0, mz);
  parentGroup.add(pivot);

  const childLocalPts: [number, number][] = childPointsParentXZ.map(([x, z]) => [
    x - mx,
    z - mz,
  ]);
  const mesh = createPolygonFace(
    childLocalPts,
    faceIndex,
    ctx.isTransparent,
    ctx.colorfulFaces,
    ctx.lineMat
  );
  const hingeIndex = ctx.hinges.length;
  mesh.userData = {
    faceIndex,
    hingeIndex,
  };
  pivot.add(mesh);

  ctx.hinges.push({
    pivot,
    axis,
    maxAngle,
    currentUnfold: 0,
    targetUnfold: 0,
  });
  ctx.faces.push({
    mesh,
    faceIndex,
    hingeIndex,
    isDetached: false,
    isHighlighted: false,
  });

  return {
    pivot,
    childLocalPts,
    childLocalCentroid: polygonCentroidXZ(childLocalPts),
  };
}

/** Build a rectangle extending outward from edge (p1 -> p2) by depth d */
function rectFromEdge(
  p1: [number, number],
  p2: [number, number],
  parentCentroid: [number, number],
  depth: number
): [number, number][] {
  const out = outwardPerpXZ(p1, p2, parentCentroid);
  const q1: [number, number] = [p1[0] + out.x * depth, p1[1] + out.z * depth];
  const q2: [number, number] = [p2[0] + out.x * depth, p2[1] + out.z * depth];
  return [p1, p2, q2, q1];
}

/** Build an isosceles triangle extending outward from base edge (p1 -> p2) with altitude h */
function isoTriFromEdge(
  p1: [number, number],
  p2: [number, number],
  parentCentroid: [number, number],
  altitude: number
): [number, number][] {
  const out = outwardPerpXZ(p1, p2, parentCentroid);
  const mx = (p1[0] + p2[0]) * 0.5;
  const mz = (p1[1] + p2[1]) * 0.5;
  const apex: [number, number] = [mx + out.x * altitude, mz + out.z * altitude];
  return [p1, p2, apex];
}

/**
 * Build an adjacent lateral triangle of a regular square pyramid attached along
 * the slanted edge (corner -> apex) of a parent lateral triangle.
 */
function pyramidChainTriFromEdge(
  corner: [number, number],
  apex: [number, number],
  parentCentroid: [number, number],
  baseSide: number
): [number, number][] {
  const ex = apex[0] - corner[0];
  const ez = apex[1] - corner[1];
  const edgeLen = Math.hypot(ex, ez) || 1;
  const ux = ex / edgeLen;
  const uz = ez / edgeLen;
  const out = outwardPerpXZ(corner, apex, parentCentroid);

  const proj = (baseSide * baseSide) / (2 * edgeLen);
  const perp = Math.sqrt(Math.max(0, baseSide * baseSide - proj * proj));
  const newCorner: [number, number] = [
    corner[0] + ux * proj + out.x * perp,
    corner[1] + uz * proj + out.z * perp,
  ];
  return [corner, apex, newCorner];
}

/**
 * Generic mathematically-exact 2D-grid-to-3D-hinge-tree builder for ANY valid
 * cube or cuboid net. Each crossing over a ±Z edge swaps (z, y); crossing over
 * a ±X edge swaps (x, y), guaranteeing watertight 90° folding with zero overlap.
 */
function buildBoxNetFromSpec(
  ctx: BuildContext,
  root: THREE.Group,
  spec: GridBoxSpec
): number {
  const HALF_PI = Math.PI / 2;
  const coordMap = new Map<string, [number, number]>();
  for (const [c, r] of spec.cells) {
    coordMap.set(`${c},${r}`, [c, r]);
  }

  const rootCell = spec.cells[spec.rootIndex] || spec.cells[0];
  const visited = new Set<string>([`${rootCell[0]},${rootCell[1]}`]);

  interface QueueItem {
    col: number;
    row: number;
    group: THREE.Group;
    // Current cell rectangle center in `group` local XZ coordinates
    cx: number;
    cz: number;
    dim: { x: number; z: number; y: number };
  }

  const halfX = spec.initDim.x / 2;
  const halfZ = spec.initDim.z / 2;
  const alasPts: [number, number][] = [
    [-halfX, -halfZ],
    [halfX, -halfZ],
    [halfX, halfZ],
    [-halfX, halfZ],
  ];
  const alasMesh = createPolygonFace(
    alasPts,
    0,
    ctx.isTransparent,
    ctx.colorfulFaces,
    ctx.lineMat
  );
  alasMesh.userData = { faceIndex: 0, hingeIndex: -1 };
  root.add(alasMesh);
  ctx.faces.push({
    mesh: alasMesh,
    faceIndex: 0,
    hingeIndex: -1,
    isDetached: false,
    isHighlighted: false,
  });

  const queue: QueueItem[] = [
    {
      col: rootCell[0],
      row: rootCell[1],
      group: root,
      cx: 0,
      cz: 0,
      dim: { ...spec.initDim },
    },
  ];

  let nextFaceIndex = 1;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const hx = cur.dim.x / 2;
    const hz = cur.dim.z / 2;
    const parentCentroid: [number, number] = [cur.cx, cur.cz];

    // 4 cardinal neighbors in the grid relative to parent's local frame
    const neighbors: {
      dc: number;
      dr: number;
      p1: [number, number];
      p2: [number, number];
      depth: number;
      childDim: { x: number; z: number; y: number };
      childLocalCenterOffset: [number, number];
    }[] = [
      {
        // UP (-Z)
        dc: 0,
        dr: -1,
        p1: [cur.cx - hx, cur.cz - hz],
        p2: [cur.cx + hx, cur.cz - hz],
        depth: cur.dim.y,
        childDim: { x: cur.dim.x, z: cur.dim.y, y: cur.dim.z },
        childLocalCenterOffset: [0, -cur.dim.y / 2],
      },
      {
        // DOWN (+Z)
        dc: 0,
        dr: 1,
        p1: [cur.cx + hx, cur.cz + hz],
        p2: [cur.cx - hx, cur.cz + hz],
        depth: cur.dim.y,
        childDim: { x: cur.dim.x, z: cur.dim.y, y: cur.dim.z },
        childLocalCenterOffset: [0, cur.dim.y / 2],
      },
      {
        // LEFT (-X)
        dc: -1,
        dr: 0,
        p1: [cur.cx - hx, cur.cz + hz],
        p2: [cur.cx - hx, cur.cz - hz],
        depth: cur.dim.y,
        childDim: { x: cur.dim.y, z: cur.dim.z, y: cur.dim.x },
        childLocalCenterOffset: [-cur.dim.y / 2, 0],
      },
      {
        // RIGHT (+X)
        dc: 1,
        dr: 0,
        p1: [cur.cx + hx, cur.cz - hz],
        p2: [cur.cx + hx, cur.cz + hz],
        depth: cur.dim.y,
        childDim: { x: cur.dim.y, z: cur.dim.z, y: cur.dim.x },
        childLocalCenterOffset: [cur.dim.y / 2, 0],
      },
    ];

    for (const n of neighbors) {
      const nc = cur.col + n.dc;
      const nr = cur.row + n.dr;
      const key = `${nc},${nr}`;
      if (!coordMap.has(key) || visited.has(key)) continue;
      visited.add(key);

      const childPts = rectFromEdge(n.p1, n.p2, parentCentroid, n.depth);
      const faceIdx = nextFaceIndex++;
      const attached = attachHingedFace(
        ctx,
        cur.group,
        n.p1,
        n.p2,
        parentCentroid,
        childPts,
        HALF_PI,
        faceIdx
      );

      queue.push({
        col: nc,
        row: nr,
        group: attached.pivot,
        cx: n.childLocalCenterOffset[0],
        cz: n.childLocalCenterOffset[1],
        dim: n.childDim,
      });
    }
  }

  return spec.initDim.y / 2;
}

function buildPrismaNet(
  ctx: BuildContext,
  root: THREE.Group,
  a: number,
  h: number,
  variant: NetPatternId
): void {
  const halfA = a / 2;
  const r = a / (2 * Math.sqrt(3));
  const R = a / Math.sqrt(3);
  const triH = (Math.sqrt(3) / 2) * a;
  const sideFoldAngle = (2 * Math.PI) / 3;
  const capFoldAngle = Math.PI / 2;

  // Alas berbentuk segitiga sama sisi di lantai (y = 0) dengan puncak menghadap ke depan (+Z)
  const alasPts: [number, number][] = [
    [-halfA, -r], // 0: belakang-kiri
    [halfA, -r],  // 1: belakang-kanan
    [0, R],       // 2: depan
  ];
  const alasCentroid = polygonCentroidXZ(alasPts);
  const alasMesh = createPolygonFace(
    alasPts,
    0,
    ctx.isTransparent,
    ctx.colorfulFaces,
    ctx.lineMat
  );
  alasMesh.userData = { faceIndex: 0, hingeIndex: -1 };
  root.add(alasMesh);
  ctx.faces.push({
    mesh: alasMesh,
    faceIndex: 0,
    hingeIndex: -1,
    isDetached: false,
    isHighlighted: false,
  });

  if (variant === 'pola5') {
    // Pola Bintang: 3 sisi tegak persegi panjang membuka langsung dari 3 sisi alas segitiga
    const wall1Pts = rectFromEdge(alasPts[0], alasPts[1], alasCentroid, h);
    const wall1 = attachHingedFace(
      ctx,
      root,
      alasPts[0],
      alasPts[1],
      alasCentroid,
      wall1Pts,
      capFoldAngle,
      1
    );
    const wall2Pts = rectFromEdge(alasPts[1], alasPts[2], alasCentroid, h);
    attachHingedFace(
      ctx,
      root,
      alasPts[1],
      alasPts[2],
      alasCentroid,
      wall2Pts,
      capFoldAngle,
      2
    );
    const wall3Pts = rectFromEdge(alasPts[2], alasPts[0], alasCentroid, h);
    attachHingedFace(
      ctx,
      root,
      alasPts[2],
      alasPts[0],
      alasCentroid,
      wall3Pts,
      capFoldAngle,
      3
    );
    const tutupPts = isoTriFromEdge(
      wall1.childLocalPts[2],
      wall1.childLocalPts[3],
      wall1.childLocalCentroid,
      triH
    );
    attachHingedFace(
      ctx,
      wall1.pivot,
      wall1.childLocalPts[2],
      wall1.childLocalPts[3],
      wall1.childLocalCentroid,
      tutupPts,
      capFoldAngle,
      4
    );
    return;
  }

  if (variant === 'pola4') {
    // Pola Sejajar Kiri: alas & tutup sejajar di sisi tegak kiri, 2 sisi tegak lain berjajar ke kanan
    const leftPts = rectFromEdge(alasPts[0], alasPts[1], alasCentroid, h);
    const left = attachHingedFace(
      ctx,
      root,
      alasPts[0],
      alasPts[1],
      alasCentroid,
      leftPts,
      capFoldAngle,
      1
    );
    const midPts = rectFromEdge(
      left.childLocalPts[1],
      left.childLocalPts[2],
      left.childLocalCentroid,
      a
    );
    const mid = attachHingedFace(
      ctx,
      left.pivot,
      left.childLocalPts[1],
      left.childLocalPts[2],
      left.childLocalCentroid,
      midPts,
      sideFoldAngle,
      2
    );
    const rightPts = rectFromEdge(
      mid.childLocalPts[1],
      mid.childLocalPts[2],
      mid.childLocalCentroid,
      a
    );
    attachHingedFace(
      ctx,
      mid.pivot,
      mid.childLocalPts[1],
      mid.childLocalPts[2],
      mid.childLocalCentroid,
      rightPts,
      sideFoldAngle,
      3
    );
    const tutupPts = isoTriFromEdge(
      left.childLocalPts[2],
      left.childLocalPts[3],
      left.childLocalCentroid,
      triH
    );
    attachHingedFace(
      ctx,
      left.pivot,
      left.childLocalPts[2],
      left.childLocalPts[3],
      left.childLocalCentroid,
      tutupPts,
      capFoldAngle,
      4
    );
    return;
  }

  // Pola 1, 2, 3: sisi tegak tengah terhubung ke sisi belakang alas segitiga (90°),
  // dua sisi tegak lainnya di kiri & kanan (120°)
  const midPts = rectFromEdge(alasPts[0], alasPts[1], alasCentroid, h);
  const mid = attachHingedFace(
    ctx,
    root,
    alasPts[0],
    alasPts[1],
    alasCentroid,
    midPts,
    capFoldAngle,
    1
  );

  const leftPts = rectFromEdge(
    mid.childLocalPts[3],
    mid.childLocalPts[0],
    mid.childLocalCentroid,
    a
  );
  const left = attachHingedFace(
    ctx,
    mid.pivot,
    mid.childLocalPts[3],
    mid.childLocalPts[0],
    mid.childLocalCentroid,
    leftPts,
    sideFoldAngle,
    2
  );

  const rightPts = rectFromEdge(
    mid.childLocalPts[1],
    mid.childLocalPts[2],
    mid.childLocalCentroid,
    a
  );
  const right = attachHingedFace(
    ctx,
    mid.pivot,
    mid.childLocalPts[1],
    mid.childLocalPts[2],
    mid.childLocalCentroid,
    rightPts,
    sideFoldAngle,
    3
  );

  if (variant === 'pola2') {
    // Tutup segitiga pada sisi tegak KIRI
    const tutupPts = isoTriFromEdge(
      left.childLocalPts[3],
      left.childLocalPts[0],
      left.childLocalCentroid,
      triH
    );
    attachHingedFace(
      ctx,
      left.pivot,
      left.childLocalPts[3],
      left.childLocalPts[0],
      left.childLocalCentroid,
      tutupPts,
      capFoldAngle,
      4
    );
  } else if (variant === 'pola3') {
    // Tutup segitiga pada sisi tegak KANAN
    const tutupPts = isoTriFromEdge(
      right.childLocalPts[1],
      right.childLocalPts[2],
      right.childLocalCentroid,
      triH
    );
    attachHingedFace(
      ctx,
      right.pivot,
      right.childLocalPts[1],
      right.childLocalPts[2],
      right.childLocalCentroid,
      tutupPts,
      capFoldAngle,
      4
    );
  } else {
    // pola1 (Simetris): tutup segitiga pada sisi tegak TENGAH
    const tutupPts = isoTriFromEdge(
      mid.childLocalPts[2],
      mid.childLocalPts[3],
      mid.childLocalCentroid,
      triH
    );
    attachHingedFace(
      ctx,
      mid.pivot,
      mid.childLocalPts[2],
      mid.childLocalPts[3],
      mid.childLocalCentroid,
      tutupPts,
      capFoldAngle,
      4
    );
  }
}

function buildLimasNet(
  ctx: BuildContext,
  root: THREE.Group,
  s: number,
  H: number,
  variant: NetPatternId
): void {
  const half = s / 2;
  const slantH = Math.hypot(half, H);
  const baseToSideAngle = Math.PI - Math.atan2(H, half);
  const sideDot = (half * half) / (half * half + H * H);
  const sideToSideAngle = Math.acos(THREE.MathUtils.clamp(sideDot, -1, 1));

  const alasPts: [number, number][] = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  const alasCentroid = polygonCentroidXZ(alasPts);
  const alasMesh = createPolygonFace(
    alasPts,
    0,
    ctx.isTransparent,
    ctx.colorfulFaces,
    ctx.lineMat
  );
  alasMesh.userData = { faceIndex: 0, hingeIndex: -1 };
  root.add(alasMesh);
  ctx.faces.push({
    mesh: alasMesh,
    faceIndex: 0,
    hingeIndex: -1,
    isDetached: false,
    isHighlighted: false,
  });

  const backPts = isoTriFromEdge(alasPts[0], alasPts[1], alasCentroid, slantH);
  const back = attachHingedFace(
    ctx,
    root,
    alasPts[0],
    alasPts[1],
    alasCentroid,
    backPts,
    baseToSideAngle,
    1
  );

  const frontPts = isoTriFromEdge(alasPts[2], alasPts[3], alasCentroid, slantH);
  const front = attachHingedFace(
    ctx,
    root,
    alasPts[2],
    alasPts[3],
    alasCentroid,
    frontPts,
    baseToSideAngle,
    2
  );

  if (variant === 'pola1') {
    const leftPts = isoTriFromEdge(alasPts[3], alasPts[0], alasCentroid, slantH);
    attachHingedFace(ctx, root, alasPts[3], alasPts[0], alasCentroid, leftPts, baseToSideAngle, 3);
    const rightPts = isoTriFromEdge(alasPts[1], alasPts[2], alasCentroid, slantH);
    attachHingedFace(ctx, root, alasPts[1], alasPts[2], alasCentroid, rightPts, baseToSideAngle, 4);
  } else {
    const leftChainPts = pyramidChainTriFromEdge(
      back.childLocalPts[0],
      back.childLocalPts[2],
      back.childLocalCentroid,
      s
    );
    attachHingedFace(
      ctx,
      back.pivot,
      back.childLocalPts[0],
      back.childLocalPts[2],
      back.childLocalCentroid,
      leftChainPts,
      sideToSideAngle,
      3
    );

    const rightChainPts = pyramidChainTriFromEdge(
      front.childLocalPts[0],
      front.childLocalPts[2],
      front.childLocalCentroid,
      s
    );
    attachHingedFace(
      ctx,
      front.pivot,
      front.childLocalPts[0],
      front.childLocalPts[2],
      front.childLocalCentroid,
      rightChainPts,
      sideToSideAngle,
      4
    );
  }
}

export function buildShapeNetRig(
  shape: ShapeType,
  variant: NetPatternId,
  isTransparent: boolean,
  colorfulFaces: boolean
): BuiltNetRig {
  const root = new THREE.Group();
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x0f172a,
    linewidth: 1,
  });

  const ctx: BuildContext = {
    hinges: [],
    faces: [],
    lineMat,
    isTransparent,
    colorfulFaces,
  };

  let closedCenterY = 0.8;
  if (shape === 'kubus') {
    const spec = KUBUS_NET_SPECS[variant] || KUBUS_NET_SPECS.pola1;
    closedCenterY = buildBoxNetFromSpec(ctx, root, spec);
  } else if (shape === 'balok') {
    const spec = BALOK_NET_SPECS[variant] || BALOK_NET_SPECS.pola1;
    closedCenterY = buildBoxNetFromSpec(ctx, root, spec);
  } else if (shape === 'prisma') {
    const a = 1.65;
    const h = 2.0;
    buildPrismaNet(ctx, root, a, h, variant);
    closedCenterY = h / 2;
  } else {
    buildLimasNet(ctx, root, 1.8, 1.55, variant);
    closedCenterY = 1.55 / 2.6;
  }

  const applyHinge = (hingeIndex: number) => {
    const h = ctx.hinges[hingeIndex];
    if (!h) return;
    const foldRatio = 1 - THREE.MathUtils.clamp(h.currentUnfold, 0, 1);
    h.pivot.quaternion.setFromAxisAngle(h.axis, foldRatio * h.maxAngle);
  };

  const applyAllHinges = () => {
    for (let i = 0; i < ctx.hinges.length; i++) {
      applyHinge(i);
    }
  };

  const setUnfoldAmount = (unfoldT: number) => {
    const clamped = THREE.MathUtils.clamp(unfoldT, 0, 1);
    for (let i = 0; i < ctx.hinges.length; i++) {
      ctx.hinges[i].currentUnfold = clamped;
      ctx.hinges[i].targetUnfold = clamped;
      applyHinge(i);
    }
  };

  const setAllTargets = (unfoldT: number) => {
    const clamped = THREE.MathUtils.clamp(unfoldT, 0, 1);
    for (let i = 0; i < ctx.hinges.length; i++) {
      ctx.hinges[i].targetUnfold = clamped;
    }
  };

  const getAverageUnfold = () => {
    if (ctx.hinges.length === 0) return 0;
    let sum = 0;
    for (let i = 0; i < ctx.hinges.length; i++) {
      sum += ctx.hinges[i].currentUnfold;
    }
    return sum / ctx.hinges.length;
  };

  setUnfoldAmount(1);
  root.updateMatrixWorld(true);
  const boxFlat = new THREE.Box3().setFromObject(root);
  const unfoldedCenter = new THREE.Vector3();
  boxFlat.getCenter(unfoldedCenter);
  unfoldedCenter.y = 0;

  setUnfoldAmount(0);
  root.updateMatrixWorld(true);

  return {
    root,
    hinges: ctx.hinges,
    faces: ctx.faces,
    setUnfoldAmount,
    setAllTargets,
    applyHinge,
    applyAllHinges,
    getAverageUnfold,
    closedCenterY,
    unfoldedCenter,
  };
}
