import type { Ink3DSolidItem, Solid3DConstruction, Solid3DPresetKind } from './types';

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface SolidVertex {
  readonly id: string;
  readonly label: string;
  readonly pos: Vec3;
  readonly aux?: boolean;
}

export interface SolidEdge {
  readonly from: string;
  readonly to: string;
  /** Cạnh phụ (đường cao mặc định, đường chéo đáy) */
  readonly aux?: boolean;
  /** Cạnh mũi tên (cho hệ trục Oxyz) */
  readonly arrow?: boolean;
  /** Ép nét đứt (cho đường bên trong khối không gian) */
  readonly forceDashed?: boolean;
}

export interface SolidFace {
  readonly id: string;
  readonly label: string;
  readonly vertices: readonly string[];
}

export type Solid3DCategory = 'polyhedra' | 'revolution' | 'planes';

export interface Solid3DPresetMeta {
  readonly kind: Solid3DPresetKind;
  readonly category: Solid3DCategory;
  readonly name: string;
  readonly shortName: string;
  readonly defaultYaw: number;
  readonly defaultPitch: number;
}

export interface Solid3DSchemaOptions {
  readonly frustumRatio?: number;
  readonly dihedralAngleDeg?: number;
}

export interface Solid3DPresetSchema {
  readonly kind: Solid3DPresetKind;
  readonly vertices: readonly SolidVertex[];
  readonly edges: readonly SolidEdge[];
  readonly faces: readonly SolidFace[];
  readonly basePlaneY: number;
  readonly supportsConstructions: boolean;
}

export const SOLID_3D_PRESETS: readonly Solid3DPresetMeta[] = [
  // 1. Đa diện & Chóp cụt
  {
    kind: 'pyramid-tri',
    category: 'polyhedra',
    name: 'Hình chóp tam giác S.ABC',
    shortName: 'Chóp S.ABC',
    defaultYaw: 28,
    defaultPitch: 20,
  },
  {
    kind: 'pyramid-tri-sa',
    category: 'polyhedra',
    name: 'Hình chóp S.ABC có SA ⊥ (ABC)',
    shortName: 'Chóp SA⊥ABC',
    defaultYaw: 32,
    defaultPitch: 19,
  },
  {
    kind: 'pyramid-quad',
    category: 'polyhedra',
    name: 'Hình chóp tứ giác S.ABCD',
    shortName: 'Chóp S.ABCD',
    defaultYaw: 32,
    defaultPitch: 20,
  },
  {
    kind: 'pyramid-quad-sa',
    category: 'polyhedra',
    name: 'Hình chóp S.ABCD có SA ⊥ (ABCD)',
    shortName: 'Chóp SA⊥ABCD',
    defaultYaw: 34,
    defaultPitch: 20,
  },
  {
    kind: 'frustum-tri',
    category: 'polyhedra',
    name: "Hình chóp cụt tam giác ABC.A'B'C'",
    shortName: 'Chóp cụt Δ',
    defaultYaw: 28,
    defaultPitch: 20,
  },
  {
    kind: 'frustum-quad',
    category: 'polyhedra',
    name: "Hình chóp cụt tứ giác ABCD.A'B'C'D'",
    shortName: 'Chóp cụt 4',
    defaultYaw: 32,
    defaultPitch: 20,
  },
  {
    kind: 'prism-tri',
    category: 'polyhedra',
    name: "Hình lăng trụ ABC.A'B'C'",
    shortName: 'Lăng trụ Δ',
    defaultYaw: 24,
    defaultPitch: 18,
  },
  {
    kind: 'prism-hex',
    category: 'polyhedra',
    name: "Lăng trụ lục giác đều ABCDEF.A'B'C'D'E'F'",
    shortName: 'Lăng trụ 6',
    defaultYaw: 22,
    defaultPitch: 22,
  },
  {
    kind: 'box',
    category: 'polyhedra',
    name: "Hình hộp xiên / chữ nhật ABCD.A'B'C'D'",
    shortName: 'Hình hộp',
    defaultYaw: 34,
    defaultPitch: 22,
  },
  {
    kind: 'cube',
    category: 'polyhedra',
    name: "Hình lập phương chuẩn ABCD.A'B'C'D' (1:1:1)",
    shortName: 'Lập phương',
    defaultYaw: 34,
    defaultPitch: 22,
  },
  {
    kind: 'octahedron',
    category: 'polyhedra',
    name: "Hình bát diện đều S.ABCD.S'",
    shortName: 'Bát diện đều',
    defaultYaw: 28,
    defaultPitch: 20,
  },
  // 2. Tròn xoay
  {
    kind: 'cone',
    category: 'revolution',
    name: 'Hình nón (đỉnh S, tâm O)',
    shortName: 'Hình nón',
    defaultYaw: 20,
    defaultPitch: 22,
  },
  {
    kind: 'frustum-cone',
    category: 'revolution',
    name: "Hình nón cụt (hai đáy tâm O, O')",
    shortName: 'Nón cụt',
    defaultYaw: 20,
    defaultPitch: 22,
  },
  {
    kind: 'cylinder',
    category: 'revolution',
    name: "Hình trụ (hai tâm O, O')",
    shortName: 'Hình trụ',
    defaultYaw: 20,
    defaultPitch: 20,
  },
  {
    kind: 'sphere',
    category: 'revolution',
    name: 'Mặt cầu tâm O bán kính R',
    shortName: 'Mặt cầu',
    defaultYaw: 25,
    defaultPitch: 18,
  },
  // 3. Mặt phẳng & Oxyz
  {
    kind: 'plane-alpha',
    category: 'planes',
    name: 'Mặt phẳng (α) & Hình chiếu vuông góc',
    shortName: 'Mặt phẳng (α)',
    defaultYaw: 28,
    defaultPitch: 24,
  },
  {
    kind: 'intersecting-planes',
    category: 'planes',
    name: 'Hai mặt phẳng (α), (β) cắt nhau theo giao tuyến d',
    shortName: '2 mặt phẳng',
    defaultYaw: 30,
    defaultPitch: 22,
  },
  {
    kind: 'oxyz',
    category: 'planes',
    name: 'Hệ trục tọa độ Oxyz',
    shortName: 'Hệ Oxyz',
    defaultYaw: 35,
    defaultPitch: 22,
  },
];

export interface Solid3DExamTemplate {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly preset: Solid3DPresetKind;
  readonly yaw: number;
  readonly pitch: number;
  readonly showAuxLines: boolean;
  readonly constructions: readonly Solid3DConstruction[];
}

/**
 * 5 Mẫu bài toán Hình không gian 3D kinh điển 1 chạm (dựng sẵn cạnh vuông góc / đường cao / thiết diện chuẩn SGK).
 */
export const SOLID_3D_EXAM_TEMPLATES: readonly Solid3DExamTemplate[] = [
  {
    id: 'sa-perp-abc',
    label: 'Chóp SA ⊥ (ABC)',
    description: 'SA vuông góc đáy ABC kèm đường cao AH ⊥ BC & đoạn SH',
    preset: 'pyramid-tri-sa',
    yaw: 32,
    pitch: 19,
    showAuxLines: true,
    constructions: [
      {
        id: 'tpl-ah',
        kind: 'altitude',
        apexVertex: 'A',
        footTarget: 'B',
        targetEdgeTo: 'C',
        footLabel: 'H',
        showRightAngle: true,
        color: '#DC2626',
      },
      {
        id: 'tpl-sh',
        kind: 'segment',
        fromPoint: 'S',
        toPoint: 'tpl-ah',
        style: 'solid',
        color: '#DC2626',
      },
    ],
  },
  {
    id: 'sa-perp-abcd',
    label: 'Chóp SA ⊥ (ABCD)',
    description: 'SA vuông góc mặt đáy ABCD kèm hình chiếu AH ⊥ SB',
    preset: 'pyramid-quad-sa',
    yaw: 34,
    pitch: 20,
    showAuxLines: true,
    constructions: [
      {
        id: 'tpl-ah-sb',
        kind: 'altitude',
        apexVertex: 'A',
        footTarget: 'S',
        targetEdgeTo: 'B',
        footLabel: 'H',
        showRightAngle: true,
        color: '#DC2626',
      },
    ],
  },
  {
    id: 'regular-sabcd-so',
    label: 'Chóp đều SO ⊥ đáy',
    description: 'Chóp tứ giác đều S.ABCD có tâm O = AC ∩ BD và đường cao SO',
    preset: 'pyramid-quad',
    yaw: 32,
    pitch: 20,
    showAuxLines: true,
    constructions: [
      {
        id: 'tpl-o-center',
        kind: 'centroid',
        vertices: ['A', 'B', 'C', 'D'],
        label: 'O',
        showMedians: true,
        color: '#1D4ED8',
      },
      {
        id: 'tpl-so-alt',
        kind: 'altitude',
        apexVertex: 'S',
        footTarget: 'tpl-o-center',
        footLabel: 'O',
        showRightAngle: true,
        color: '#DC2626',
      },
    ],
  },
  {
    id: 'regular-sabc-sg',
    label: 'Chóp đều SG ⊥ đáy',
    description: 'Chóp tam giác đều S.ABC có trọng tâm G và đường cao SG',
    preset: 'pyramid-tri',
    yaw: 28,
    pitch: 20,
    showAuxLines: true,
    constructions: [
      {
        id: 'tpl-g-center',
        kind: 'centroid',
        vertices: ['A', 'B', 'C'],
        label: 'G',
        showMedians: true,
        color: '#1D4ED8',
      },
      {
        id: 'tpl-sg-alt',
        kind: 'altitude',
        apexVertex: 'S',
        footTarget: 'tpl-g-center',
        footLabel: 'G',
        showRightAngle: true,
        color: '#DC2626',
      },
    ],
  },
  {
    id: 'prism-section-mnp',
    label: 'Lăng trụ + Thiết diện',
    description: "Lăng trụ ABC.A'B'C' kèm mặt phẳng thiết diện (MNP) tô màu",
    preset: 'prism-tri',
    yaw: 25,
    pitch: 19,
    showAuxLines: true,
    constructions: [
      {
        id: 'tpl-m',
        kind: 'midpoint',
        fromVertex: 'A',
        toVertex: 'A1',
        label: 'M',
        color: '#1B5E4A',
      },
      {
        id: 'tpl-n',
        kind: 'midpoint',
        fromVertex: 'B',
        toVertex: 'C',
        label: 'N',
        color: '#1B5E4A',
      },
      {
        id: 'tpl-p',
        kind: 'midpoint',
        fromVertex: 'C',
        toVertex: 'C1',
        label: 'P',
        color: '#1B5E4A',
      },
      {
        id: 'tpl-plane-mnp',
        kind: 'plane',
        points: ['tpl-m', 'tpl-n', 'tpl-p'],
        label: 'α',
        color: '#1B5E4A',
        fillOpacity: 0.22,
        borderStyle: 'auto',
        showPlaneArc: true,
      },
    ],
  },
];

export function getSolidPresetSchema(
  kind: Solid3DPresetKind,
  opts?: Solid3DSchemaOptions,
): Solid3DPresetSchema {
  const frustumRatio = Math.max(0.3, Math.min(0.8, opts?.frustumRatio ?? 0.55));
  const dihedralDeg = Math.max(25, Math.min(135, opts?.dihedralAngleDeg ?? 65));
  if (kind === 'pyramid-tri') {
    return {
      kind,
      basePlaneY: -0.75,
      supportsConstructions: true,
      vertices: [
        { id: 'S', label: 'S', pos: { x: -0.05, y: 1.05, z: 0.05 } },
        { id: 'A', label: 'A', pos: { x: 0.05, y: -0.75, z: -0.85 } },
        { id: 'B', label: 'B', pos: { x: -0.95, y: -0.75, z: 0.65 } },
        { id: 'C', label: 'C', pos: { x: 0.95, y: -0.75, z: 0.55 } },
        { id: 'H', label: 'H', pos: { x: -0.05, y: -0.75, z: 0.05 }, aux: true },
      ],
      edges: [
        { from: 'S', to: 'A' },
        { from: 'S', to: 'B' },
        { from: 'S', to: 'C' },
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'A' },
        { from: 'S', to: 'H', aux: true, forceDashed: true },
      ],
      faces: [
        { id: 'face-abc', label: 'Đáy ABC', vertices: ['A', 'C', 'B'] },
        { id: 'face-sbc', label: 'Mặt SBC', vertices: ['S', 'B', 'C'] },
        { id: 'face-sca', label: 'Mặt SCA', vertices: ['S', 'C', 'A'] },
        { id: 'face-sab', label: 'Mặt SAB', vertices: ['S', 'A', 'B'] },
      ],
    };
  }

  if (kind === 'pyramid-tri-sa') {
    return {
      kind,
      basePlaneY: -0.75,
      supportsConstructions: true,
      vertices: [
        { id: 'S', label: 'S', pos: { x: -0.78, y: 1.06, z: -0.62 } },
        { id: 'A', label: 'A', pos: { x: -0.78, y: -0.75, z: -0.62 } },
        { id: 'B', label: 'B', pos: { x: -0.35, y: -0.75, z: 0.82 } },
        { id: 'C', label: 'C', pos: { x: 0.96, y: -0.75, z: 0.18 } },
      ],
      edges: [
        { from: 'S', to: 'A' },
        { from: 'S', to: 'B' },
        { from: 'S', to: 'C' },
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'A' },
      ],
      faces: [
        { id: 'face-abc', label: 'Đáy ABC', vertices: ['A', 'C', 'B'] },
        { id: 'face-sbc', label: 'Mặt SBC', vertices: ['S', 'B', 'C'] },
        { id: 'face-sca', label: 'Mặt SCA', vertices: ['S', 'C', 'A'] },
        { id: 'face-sab', label: 'Mặt SAB', vertices: ['S', 'A', 'B'] },
      ],
    };
  }

  if (kind === 'pyramid-quad') {
    return {
      kind,
      basePlaneY: -0.72,
      supportsConstructions: true,
      vertices: [
        { id: 'S', label: 'S', pos: { x: 0, y: 1.1, z: 0 } },
        { id: 'A', label: 'A', pos: { x: -0.72, y: -0.72, z: -0.72 } },
        { id: 'B', label: 'B', pos: { x: -0.72, y: -0.72, z: 0.72 } },
        { id: 'C', label: 'C', pos: { x: 0.72, y: -0.72, z: 0.72 } },
        { id: 'D', label: 'D', pos: { x: 0.72, y: -0.72, z: -0.72 } },
        { id: 'O', label: 'O', pos: { x: 0, y: -0.72, z: 0 }, aux: true },
      ],
      edges: [
        { from: 'S', to: 'A' },
        { from: 'S', to: 'B' },
        { from: 'S', to: 'C' },
        { from: 'S', to: 'D' },
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'D' },
        { from: 'D', to: 'A' },
        { from: 'A', to: 'C', aux: true, forceDashed: true },
        { from: 'B', to: 'D', aux: true, forceDashed: true },
        { from: 'S', to: 'O', aux: true, forceDashed: true },
      ],
      faces: [
        { id: 'face-abcd', label: 'Đáy ABCD', vertices: ['A', 'D', 'C', 'B'] },
        { id: 'face-sbc', label: 'Mặt SBC', vertices: ['S', 'B', 'C'] },
        { id: 'face-scd', label: 'Mặt SCD', vertices: ['S', 'C', 'D'] },
        { id: 'face-sda', label: 'Mặt SDA', vertices: ['S', 'D', 'A'] },
        { id: 'face-sab', label: 'Mặt SAB', vertices: ['S', 'A', 'B'] },
      ],
    };
  }

  if (kind === 'pyramid-quad-sa') {
    return {
      kind,
      basePlaneY: -0.72,
      supportsConstructions: true,
      vertices: [
        { id: 'S', label: 'S', pos: { x: -0.72, y: 1.08, z: -0.72 } },
        { id: 'A', label: 'A', pos: { x: -0.72, y: -0.72, z: -0.72 } },
        { id: 'B', label: 'B', pos: { x: -0.72, y: -0.72, z: 0.72 } },
        { id: 'C', label: 'C', pos: { x: 0.72, y: -0.72, z: 0.72 } },
        { id: 'D', label: 'D', pos: { x: 0.72, y: -0.72, z: -0.72 } },
        { id: 'O', label: 'O', pos: { x: 0, y: -0.72, z: 0 }, aux: true },
      ],
      edges: [
        { from: 'S', to: 'A' },
        { from: 'S', to: 'B' },
        { from: 'S', to: 'C' },
        { from: 'S', to: 'D' },
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'D' },
        { from: 'D', to: 'A' },
        { from: 'A', to: 'C', aux: true, forceDashed: true },
        { from: 'B', to: 'D', aux: true, forceDashed: true },
      ],
      faces: [
        { id: 'face-abcd', label: 'Đáy ABCD', vertices: ['A', 'D', 'C', 'B'] },
        { id: 'face-sbc', label: 'Mặt SBC', vertices: ['S', 'B', 'C'] },
        { id: 'face-scd', label: 'Mặt SCD', vertices: ['S', 'C', 'D'] },
        { id: 'face-sda', label: 'Mặt SDA', vertices: ['S', 'D', 'A'] },
        { id: 'face-sab', label: 'Mặt SAB', vertices: ['S', 'A', 'B'] },
      ],
    };
  }

  if (kind === 'prism-tri') {
    return {
      kind,
      basePlaneY: -0.78,
      supportsConstructions: true,
      vertices: [
        { id: 'A', label: 'A', pos: { x: 0.05, y: -0.78, z: -0.78 } },
        { id: 'B', label: 'B', pos: { x: -0.88, y: -0.78, z: 0.62 } },
        { id: 'C', label: 'C', pos: { x: 0.88, y: -0.78, z: 0.52 } },
        { id: 'A1', label: "A'", pos: { x: 0.2, y: 0.84, z: -0.78 } },
        { id: 'B1', label: "B'", pos: { x: -0.73, y: 0.84, z: 0.62 } },
        { id: 'C1', label: "C'", pos: { x: 1.03, y: 0.84, z: 0.52 } },
      ],
      edges: [
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'A' },
        { from: 'A1', to: 'B1' },
        { from: 'B1', to: 'C1' },
        { from: 'C1', to: 'A1' },
        { from: 'A', to: 'A1' },
        { from: 'B', to: 'B1' },
        { from: 'C', to: 'C1' },
      ],
      faces: [
        { id: 'face-abc', label: 'Đáy ABC', vertices: ['A', 'C', 'B'] },
        { id: 'face-a1b1c1', label: "Đáy A'B'C'", vertices: ['A1', 'B1', 'C1'] },
        { id: 'face-bcc1b1', label: "Mặt BCC'B'", vertices: ['B', 'C', 'C1', 'B1'] },
        { id: 'face-caa1c1', label: "Mặt CAA'C'", vertices: ['C', 'A', 'A1', 'C1'] },
        { id: 'face-abb1a1', label: "Mặt ABB'A'", vertices: ['A', 'B', 'B1', 'A1'] },
      ],
    };
  }

  if (kind === 'box') {
    return {
      kind,
      basePlaneY: -0.68,
      supportsConstructions: true,
      vertices: [
        { id: 'A', label: 'A', pos: { x: -0.72, y: -0.68, z: -0.62 } },
        { id: 'B', label: 'B', pos: { x: -0.72, y: -0.68, z: 0.62 } },
        { id: 'C', label: 'C', pos: { x: 0.72, y: -0.68, z: 0.62 } },
        { id: 'D', label: 'D', pos: { x: 0.72, y: -0.68, z: -0.62 } },
        { id: 'A1', label: "A'", pos: { x: -0.58, y: 0.72, z: -0.62 } },
        { id: 'B1', label: "B'", pos: { x: -0.58, y: 0.72, z: 0.62 } },
        { id: 'C1', label: "C'", pos: { x: 0.86, y: 0.72, z: 0.62 } },
        { id: 'D1', label: "D'", pos: { x: 0.86, y: 0.72, z: -0.62 } },
      ],
      edges: [
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'D' },
        { from: 'D', to: 'A' },
        { from: 'A1', to: 'B1' },
        { from: 'B1', to: 'C1' },
        { from: 'C1', to: 'D1' },
        { from: 'D1', to: 'A1' },
        { from: 'A', to: 'A1' },
        { from: 'B', to: 'B1' },
        { from: 'C', to: 'C1' },
        { from: 'D', to: 'D1' },
        { from: 'A', to: 'C', aux: true, forceDashed: true },
        { from: 'B', to: 'D', aux: true, forceDashed: true },
      ],
      faces: [
        { id: 'face-abcd', label: 'Đáy ABCD', vertices: ['A', 'D', 'C', 'B'] },
        { id: 'face-top', label: "Đáy A'B'C'D'", vertices: ['A1', 'B1', 'C1', 'D1'] },
        { id: 'face-front', label: "Mặt BCC'B'", vertices: ['B', 'C', 'C1', 'B1'] },
        { id: 'face-right', label: "Mặt CDD'C'", vertices: ['C', 'D', 'D1', 'C1'] },
        { id: 'face-back', label: "Mặt DAA'D'", vertices: ['D', 'A', 'A1', 'D1'] },
        { id: 'face-left', label: "Mặt ABB'A'", vertices: ['A', 'B', 'B1', 'A1'] },
      ],
    };
  }

  if (kind === 'oxyz') {
    return {
      kind,
      basePlaneY: 0,
      supportsConstructions: true,
      vertices: [
        { id: 'O', label: 'O', pos: { x: 0, y: 0, z: 0 } },
        { id: 'X', label: 'x', pos: { x: -0.75, y: -0.45, z: 0.95 } },
        { id: 'Y', label: 'y', pos: { x: 1.15, y: 0, z: 0 } },
        { id: 'Z', label: 'z', pos: { x: 0, y: 1.15, z: 0 } },
      ],
      edges: [
        { from: 'O', to: 'X', arrow: true },
        { from: 'O', to: 'Y', arrow: true },
        { from: 'O', to: 'Z', arrow: true },
      ],
      faces: [
        { id: 'face-xyz', label: 'Mặt phẳng chắn (XYZ)', vertices: ['X', 'Y', 'Z'] },
        { id: 'face-oxy', label: 'Mặt phẳng (Oxy)', vertices: ['O', 'X', 'Y'] },
        { id: 'face-oyz', label: 'Mặt phẳng (Oyz)', vertices: ['O', 'Y', 'Z'] },
        { id: 'face-oxz', label: 'Mặt phẳng (Oxz)', vertices: ['O', 'X', 'Z'] },
      ],
    };
  }

  if (kind === 'plane-alpha') {
    return {
      kind,
      basePlaneY: -0.38,
      supportsConstructions: true,
      vertices: [
        { id: 'A', label: 'A', pos: { x: -1.12, y: -0.38, z: -0.82 } },
        { id: 'B', label: 'B', pos: { x: -0.92, y: -0.38, z: 0.86 } },
        { id: 'C', label: 'C', pos: { x: 1.12, y: -0.38, z: 0.82 } },
        { id: 'D', label: 'D', pos: { x: 0.92, y: -0.38, z: -0.86 } },
        { id: 'S', label: 'S', pos: { x: -0.18, y: 0.92, z: -0.04 }, aux: true },
        { id: 'H', label: 'H', pos: { x: -0.18, y: -0.38, z: -0.04 }, aux: true },
        { id: 'M', label: 'M', pos: { x: 0.56, y: -0.38, z: 0.24 }, aux: true },
      ],
      edges: [
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'D' },
        { from: 'D', to: 'A' },
        { from: 'S', to: 'H', aux: true, forceDashed: true },
        { from: 'S', to: 'M', aux: true },
        { from: 'H', to: 'M', aux: true, forceDashed: true },
      ],
      faces: [
        { id: 'face-alpha', label: 'Mặt phẳng (α)', vertices: ['A', 'D', 'C', 'B'] },
        { id: 'face-shm', label: 'Tam giác vuông SHM', vertices: ['S', 'H', 'M'] },
      ],
    };
  }

  if (kind === 'frustum-tri') {
    const r = frustumRatio;
    const baseA = { x: 0.05, z: -0.82 };
    const baseB = { x: -0.94, z: 0.64 };
    const baseC = { x: 0.94, z: 0.54 };
    return {
      kind,
      basePlaneY: -0.78,
      supportsConstructions: true,
      vertices: [
        { id: 'A', label: 'A', pos: { x: baseA.x, y: -0.78, z: baseA.z } },
        { id: 'B', label: 'B', pos: { x: baseB.x, y: -0.78, z: baseB.z } },
        { id: 'C', label: 'C', pos: { x: baseC.x, y: -0.78, z: baseC.z } },
        { id: 'A1', label: "A'", pos: { x: baseA.x * r, y: 0.78, z: baseA.z * r } },
        { id: 'B1', label: "B'", pos: { x: baseB.x * r, y: 0.78, z: baseB.z * r } },
        { id: 'C1', label: "C'", pos: { x: baseC.x * r, y: 0.78, z: baseC.z * r } },
      ],
      edges: [
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'A' },
        { from: 'A1', to: 'B1' },
        { from: 'B1', to: 'C1' },
        { from: 'C1', to: 'A1' },
        { from: 'A', to: 'A1' },
        { from: 'B', to: 'B1' },
        { from: 'C', to: 'C1' },
      ],
      faces: [
        { id: 'face-abc', label: 'Đáy ABC', vertices: ['A', 'C', 'B'] },
        { id: 'face-a1b1c1', label: "Đáy A'B'C'", vertices: ['A1', 'B1', 'C1'] },
        { id: 'face-bcc1b1', label: "Mặt BCC'B'", vertices: ['B', 'C', 'C1', 'B1'] },
        { id: 'face-caa1c1', label: "Mặt CAA'C'", vertices: ['C', 'A', 'A1', 'C1'] },
        { id: 'face-abb1a1', label: "Mặt ABB'A'", vertices: ['A', 'B', 'B1', 'A1'] },
      ],
    };
  }

  if (kind === 'frustum-quad') {
    const r = frustumRatio;
    const d = 0.78;
    const t = d * r;
    return {
      kind,
      basePlaneY: -0.75,
      supportsConstructions: true,
      vertices: [
        { id: 'A', label: 'A', pos: { x: -d, y: -0.75, z: -d } },
        { id: 'B', label: 'B', pos: { x: -d, y: -0.75, z: d } },
        { id: 'C', label: 'C', pos: { x: d, y: -0.75, z: d } },
        { id: 'D', label: 'D', pos: { x: d, y: -0.75, z: -d } },
        { id: 'A1', label: "A'", pos: { x: -t, y: 0.75, z: -t } },
        { id: 'B1', label: "B'", pos: { x: -t, y: 0.75, z: t } },
        { id: 'C1', label: "C'", pos: { x: t, y: 0.75, z: t } },
        { id: 'D1', label: "D'", pos: { x: t, y: 0.75, z: -t } },
        { id: 'O', label: 'O', pos: { x: 0, y: -0.75, z: 0 }, aux: true },
        { id: 'O1', label: "O'", pos: { x: 0, y: 0.75, z: 0 }, aux: true },
      ],
      edges: [
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'D' },
        { from: 'D', to: 'A' },
        { from: 'A1', to: 'B1' },
        { from: 'B1', to: 'C1' },
        { from: 'C1', to: 'D1' },
        { from: 'D1', to: 'A1' },
        { from: 'A', to: 'A1' },
        { from: 'B', to: 'B1' },
        { from: 'C', to: 'C1' },
        { from: 'D', to: 'D1' },
        { from: 'A', to: 'C', aux: true, forceDashed: true },
        { from: 'B', to: 'D', aux: true, forceDashed: true },
        { from: 'O', to: 'O1', aux: true, forceDashed: true },
      ],
      faces: [
        { id: 'face-abcd', label: 'Đáy ABCD', vertices: ['A', 'D', 'C', 'B'] },
        { id: 'face-top', label: "Đáy A'B'C'D'", vertices: ['A1', 'B1', 'C1', 'D1'] },
        { id: 'face-front', label: "Mặt BCC'B'", vertices: ['B', 'C', 'C1', 'B1'] },
        { id: 'face-right', label: "Mặt CDD'C'", vertices: ['C', 'D', 'D1', 'C1'] },
        { id: 'face-back', label: "Mặt DAA'D'", vertices: ['D', 'A', 'A1', 'D1'] },
        { id: 'face-left', label: "Mặt ABB'A'", vertices: ['A', 'B', 'B1', 'A1'] },
      ],
    };
  }

  if (kind === 'cube') {
    const s = 0.68;
    return {
      kind,
      basePlaneY: -s,
      supportsConstructions: true,
      vertices: [
        { id: 'A', label: 'A', pos: { x: -s, y: -s, z: -s } },
        { id: 'B', label: 'B', pos: { x: -s, y: -s, z: s } },
        { id: 'C', label: 'C', pos: { x: s, y: -s, z: s } },
        { id: 'D', label: 'D', pos: { x: s, y: -s, z: -s } },
        { id: 'A1', label: "A'", pos: { x: -s, y: s, z: -s } },
        { id: 'B1', label: "B'", pos: { x: -s, y: s, z: s } },
        { id: 'C1', label: "C'", pos: { x: s, y: s, z: s } },
        { id: 'D1', label: "D'", pos: { x: s, y: s, z: -s } },
      ],
      edges: [
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'D' },
        { from: 'D', to: 'A' },
        { from: 'A1', to: 'B1' },
        { from: 'B1', to: 'C1' },
        { from: 'C1', to: 'D1' },
        { from: 'D1', to: 'A1' },
        { from: 'A', to: 'A1' },
        { from: 'B', to: 'B1' },
        { from: 'C', to: 'C1' },
        { from: 'D', to: 'D1' },
        { from: 'A', to: 'C', aux: true, forceDashed: true },
        { from: 'B', to: 'D', aux: true, forceDashed: true },
      ],
      faces: [
        { id: 'face-abcd', label: 'Đáy ABCD', vertices: ['A', 'D', 'C', 'B'] },
        { id: 'face-top', label: "Đáy A'B'C'D'", vertices: ['A1', 'B1', 'C1', 'D1'] },
        { id: 'face-front', label: "Mặt BCC'B'", vertices: ['B', 'C', 'C1', 'B1'] },
        { id: 'face-right', label: "Mặt CDD'C'", vertices: ['C', 'D', 'D1', 'C1'] },
        { id: 'face-back', label: "Mặt DAA'D'", vertices: ['D', 'A', 'A1', 'D1'] },
        { id: 'face-left', label: "Mặt ABB'A'", vertices: ['A', 'B', 'B1', 'A1'] },
      ],
    };
  }

  if (kind === 'prism-hex') {
    const rad = 0.84;
    const yBot = -0.76;
    const yTop = 0.76;
    const baseIds = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
    const topIds = ['A1', 'B1', 'C1', 'D1', 'E1', 'F1'] as const;
    const vertices: SolidVertex[] = [];
    for (let k = 0; k < 6; k += 1) {
      const ang = Math.PI / 6 + (k * Math.PI) / 3;
      const vx = Number((Math.cos(ang) * rad).toFixed(4));
      const vz = Number((Math.sin(ang) * rad).toFixed(4));
      vertices.push({ id: baseIds[k]!, label: baseIds[k]!, pos: { x: vx, y: yBot, z: vz } });
    }
    for (let k = 0; k < 6; k += 1) {
      const ang = Math.PI / 6 + (k * Math.PI) / 3;
      const vx = Number((Math.cos(ang) * rad).toFixed(4));
      const vz = Number((Math.sin(ang) * rad).toFixed(4));
      vertices.push({ id: topIds[k]!, label: `${baseIds[k]!}'`, pos: { x: vx, y: yTop, z: vz } });
    }
    vertices.push(
      { id: 'O', label: 'O', pos: { x: 0, y: yBot, z: 0 }, aux: true },
      { id: 'O1', label: "O'", pos: { x: 0, y: yTop, z: 0 }, aux: true },
    );

    const edges: SolidEdge[] = [];
    const faces: SolidFace[] = [
      { id: 'face-base-bot', label: 'Đáy ABCDEF', vertices: [...baseIds] },
      { id: 'face-base-top', label: "Đáy A'B'C'D'E'F'", vertices: [...topIds].reverse() },
    ];
    for (let k = 0; k < 6; k += 1) {
      const next = (k + 1) % 6;
      edges.push(
        { from: baseIds[k]!, to: baseIds[next]! },
        { from: topIds[k]!, to: topIds[next]! },
        { from: baseIds[k]!, to: topIds[k]! },
      );
      faces.push({
        id: `face-lat-${k}`,
        label: `Mặt ${baseIds[k]!}${baseIds[next]!}${baseIds[next]!}'${baseIds[k]!}'`,
        vertices: [baseIds[next]!, baseIds[k]!, topIds[k]!, topIds[next]!],
      });
    }
    edges.push(
      { from: 'A', to: 'D', aux: true, forceDashed: true },
      { from: 'O', to: 'O1', aux: true, forceDashed: true },
    );

    return {
      kind,
      basePlaneY: yBot,
      supportsConstructions: true,
      vertices,
      edges,
      faces,
    };
  }

  if (kind === 'octahedron') {
    const eq = 0.78;
    const apexY = 1.02;
    return {
      kind,
      basePlaneY: 0,
      supportsConstructions: true,
      vertices: [
        { id: 'S', label: 'S', pos: { x: 0, y: apexY, z: 0 } },
        { id: 'S1', label: "S'", pos: { x: 0, y: -apexY, z: 0 } },
        { id: 'A', label: 'A', pos: { x: -eq, y: 0, z: -eq } },
        { id: 'B', label: 'B', pos: { x: -eq, y: 0, z: eq } },
        { id: 'C', label: 'C', pos: { x: eq, y: 0, z: eq } },
        { id: 'D', label: 'D', pos: { x: eq, y: 0, z: -eq } },
        { id: 'O', label: 'O', pos: { x: 0, y: 0, z: 0 }, aux: true },
      ],
      edges: [
        { from: 'S', to: 'A' },
        { from: 'S', to: 'B' },
        { from: 'S', to: 'C' },
        { from: 'S', to: 'D' },
        { from: 'S1', to: 'A' },
        { from: 'S1', to: 'B' },
        { from: 'S1', to: 'C' },
        { from: 'S1', to: 'D' },
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'D' },
        { from: 'D', to: 'A' },
        { from: 'S', to: 'S1', aux: true, forceDashed: true },
        { from: 'A', to: 'C', aux: true, forceDashed: true },
        { from: 'B', to: 'D', aux: true, forceDashed: true },
      ],
      faces: [
        { id: 'face-sbc', label: 'Mặt SBC', vertices: ['S', 'B', 'C'] },
        { id: 'face-scd', label: 'Mặt SCD', vertices: ['S', 'C', 'D'] },
        { id: 'face-sda', label: 'Mặt SDA', vertices: ['S', 'D', 'A'] },
        { id: 'face-sab', label: 'Mặt SAB', vertices: ['S', 'A', 'B'] },
        { id: 'face-s1cb', label: "Mặt S'BC", vertices: ['S1', 'C', 'B'] },
        { id: 'face-s1dc', label: "Mặt S'CD", vertices: ['S1', 'D', 'C'] },
        { id: 'face-s1ad', label: "Mặt S'DA", vertices: ['S1', 'A', 'D'] },
        { id: 'face-s1ba', label: "Mặt S'AB", vertices: ['S1', 'B', 'A'] },
      ],
    };
  }

  if (kind === 'intersecting-planes') {
    const theta = (dihedralDeg * Math.PI) / 180;
    const baseY = -0.34;
    const planeLen = 1.05;
    const bx = Number((Math.cos(theta) * planeLen).toFixed(4));
    const by = Number((baseY + Math.sin(theta) * planeLen).toFixed(4));
    return {
      kind,
      basePlaneY: baseY,
      supportsConstructions: true,
      vertices: [
        // Giao tuyến d đi qua M -> N
        { id: 'M', label: 'M', pos: { x: 0, y: baseY, z: -0.92 } },
        { id: 'N', label: 'N', pos: { x: 0, y: baseY, z: 0.92 } },
        // Mặt phẳng ngang (α): A-B (trước) và C-D (sau giao tuyến)
        { id: 'A', label: 'A', pos: { x: -1.04, y: baseY, z: -0.78 } },
        { id: 'B', label: 'B', pos: { x: -0.86, y: baseY, z: 0.84 } },
        { id: 'C', label: 'C', pos: { x: 1.04, y: baseY, z: 0.78 } },
        { id: 'D', label: 'D', pos: { x: 0.86, y: baseY, z: -0.84 } },
        // Mặt phẳng nghiêng (β) xuất phát từ giao tuyến d hợp góc nhị diện θ với (α)
        { id: 'E', label: 'E', pos: { x: bx, y: by, z: -0.86 } },
        { id: 'F', label: 'F', pos: { x: bx, y: by, z: 0.86 } },
        { id: 'H', label: 'H', pos: { x: 0, y: baseY, z: 0 }, aux: true },
      ],
      edges: [
        // Giao tuyến d đậm liền
        { from: 'M', to: 'N' },
        // Viền mặt phẳng (α)
        { from: 'M', to: 'A' },
        { from: 'A', to: 'B' },
        { from: 'B', to: 'N' },
        { from: 'N', to: 'C' },
        { from: 'C', to: 'D' },
        { from: 'D', to: 'M', forceDashed: true },
        // Viền mặt phẳng (β)
        { from: 'M', to: 'E' },
        { from: 'E', to: 'F' },
        { from: 'F', to: 'N' },
      ],
      faces: [
        { id: 'face-alpha', label: 'Mặt phẳng (α)', vertices: ['A', 'D', 'C', 'B'] },
        { id: 'face-beta', label: 'Mặt phẳng (β)', vertices: ['M', 'N', 'F', 'E'] },
      ],
    };
  }

  if (kind === 'frustum-cone') {
    const r = frustumRatio;
    return {
      kind,
      basePlaneY: -0.78,
      supportsConstructions: false,
      vertices: [
        { id: 'O1', label: "O'", pos: { x: 0, y: 0.78, z: 0 }, aux: true },
        { id: 'O', label: 'O', pos: { x: 0, y: -0.78, z: 0 }, aux: true },
        { id: 'A', label: 'A', pos: { x: 0.92, y: -0.78, z: 0 } },
        { id: 'A1', label: "A'", pos: { x: Number((0.92 * r).toFixed(3)), y: 0.78, z: 0 } },
        { id: 'R', label: 'R', pos: { x: 0.45, y: -0.78, z: 0 }, aux: true },
        {
          id: 'r',
          label: 'r',
          pos: { x: Number((0.45 * r).toFixed(3)), y: 0.78, z: 0 },
          aux: true,
        },
      ],
      edges: [],
      faces: [],
    };
  }

  if (kind === 'cone') {
    return {
      kind,
      basePlaneY: -0.78,
      supportsConstructions: false,
      vertices: [
        { id: 'S', label: 'S', pos: { x: 0, y: 1.05, z: 0 } },
        { id: 'O', label: 'O', pos: { x: 0, y: -0.78, z: 0 }, aux: true },
        { id: 'A', label: 'A', pos: { x: 0.92, y: -0.78, z: 0 } },
        { id: 'R', label: 'R', pos: { x: 0.45, y: -0.78, z: 0 }, aux: true },
      ],
      edges: [],
      faces: [],
    };
  }

  if (kind === 'cylinder') {
    return {
      kind,
      basePlaneY: -0.78,
      supportsConstructions: false,
      vertices: [
        { id: 'O1', label: "O'", pos: { x: 0, y: 0.78, z: 0 }, aux: true },
        { id: 'O', label: 'O', pos: { x: 0, y: -0.78, z: 0 }, aux: true },
        { id: 'R', label: 'R', pos: { x: 0.45, y: -0.78, z: 0 }, aux: true },
      ],
      edges: [],
      faces: [],
    };
  }

  return {
    kind: 'sphere',
    basePlaneY: 0,
    supportsConstructions: false,
    vertices: [
      { id: 'O', label: 'O', pos: { x: 0, y: 0, z: 0 }, aux: true },
      { id: 'R', label: 'R', pos: { x: 0.5, y: 0.5, z: 0 }, aux: true },
    ],
    edges: [],
    faces: [],
  };
}

export function resolveSolidVertexLabel(
  vertexId: string,
  defaultLabel: string,
  customLabels?: Readonly<Record<string, string>>,
): string {
  if (!customLabels) return defaultLabel;
  const custom = customLabels[vertexId];
  return custom !== undefined ? custom : defaultLabel;
}

export function rotatePoint3D(p: Vec3, yawDeg: number, pitchDeg: number): Vec3 {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = p.y * cosP - z1 * sinP;
  const z2 = p.y * sinP + z1 * cosP;

  return { x: x1, y: y2, z: z2 };
}

function projectToBox(
  p: Vec3,
  cx: number,
  cy: number,
  scale: number,
): { readonly x: number; readonly y: number; readonly z: number } {
  const perspective = 4.6 / (4.6 - p.z * 0.55);
  return {
    x: cx + p.x * scale * perspective,
    y: cy - p.y * scale * perspective,
    z: p.z,
  };
}

function drawArrowTip(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size: number,
): void {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
  ctx.stroke();
}

export interface EvaluatedConstructionPoint {
  readonly id: string;
  readonly label: string;
  readonly pos: Vec3;
  readonly color: string;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  const clampedA = Math.max(0, Math.min(1, alpha));
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0]! + clean[0]!, 16);
    const g = Number.parseInt(clean[1]! + clean[1]!, 16);
    const b = Number.parseInt(clean[2]! + clean[2]!, 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${clampedA})`;
    }
  }
  if (clean.length >= 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${clampedA})`;
    }
  }
  return `rgba(29, 78, 216, ${clampedA})`;
}

/**
 * Tính tọa độ 3D chính xác cho các phần tử dựng hình phụ:
 * - Trung điểm cạnh: (A + B) / 2 (hỗ trợ giữa 2 điểm bất kỳ, kể cả điểm vừa dựng)
 * - Điểm chia tỉ lệ: A + k * (B - A) với k ∈ (0.05, 0.95)
 * - Điểm thuộc mặt / điểm tự do: tổ hợp affine của các điểm neo + offset3D
 * - Trọng tâm mặt/tam giác: trung bình cộng tọa độ các đỉnh
 * - Chân đường cao hạ xuống mặt đáy (y = basePlaneY), tới điểm mục tiêu hoặc chiếu vuông góc lên cạnh AB
 */
export function evaluateSolidConstructions(
  schema: Solid3DPresetSchema,
  constructions: readonly Solid3DConstruction[] | undefined,
  defaultColor: string,
): {
  readonly allPoints3D: ReadonlyMap<string, Vec3>;
  readonly constructedPoints: readonly EvaluatedConstructionPoint[];
} {
  const allPoints3D = new Map<string, Vec3>();
  for (const v of schema.vertices) {
    allPoints3D.set(v.id, v.pos);
  }

  const constructedPoints: EvaluatedConstructionPoint[] = [];
  if (!constructions || constructions.length === 0) {
    return { allPoints3D, constructedPoints };
  }

  for (const c of constructions) {
    if (c.kind === 'midpoint') {
      const a = allPoints3D.get(c.fromVertex);
      const b = allPoints3D.get(c.toVertex);
      if (!a || !b) continue;
      const pos: Vec3 = {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        z: (a.z + b.z) / 2,
      };
      allPoints3D.set(c.id, pos);
      constructedPoints.push({ id: c.id, label: c.label, pos, color: c.color ?? defaultColor });
    } else if (c.kind === 'ratio-point') {
      const a = allPoints3D.get(c.fromPoint);
      const b = allPoints3D.get(c.toPoint);
      if (!a || !b) continue;
      const k = Math.max(0.05, Math.min(0.95, c.ratio));
      const pos: Vec3 = {
        x: a.x + (b.x - a.x) * k,
        y: a.y + (b.y - a.y) * k,
        z: a.z + (b.z - a.z) * k,
      };
      allPoints3D.set(c.id, pos);
      constructedPoints.push({ id: c.id, label: c.label, pos, color: c.color ?? defaultColor });
    } else if (c.kind === 'free-point') {
      const anchors = c.anchorPoints
        .map((pid) => allPoints3D.get(pid))
        .filter((v): v is Vec3 => Boolean(v));
      if (anchors.length === 0) continue;

      let totalWeight = 0;
      let sumX = 0;
      let sumY = 0;
      let sumZ = 0;
      for (let i = 0; i < anchors.length; i += 1) {
        const w = c.weights?.[i] ?? 1;
        const p = anchors[i]!;
        sumX += p.x * w;
        sumY += p.y * w;
        sumZ += p.z * w;
        totalWeight += w;
      }
      const normW = Math.max(1e-5, totalWeight);
      const off = c.offset3D ?? { x: 0, y: 0, z: 0 };
      const pos: Vec3 = {
        x: sumX / normW + off.x,
        y: sumY / normW + off.y,
        z: sumZ / normW + off.z,
      };
      allPoints3D.set(c.id, pos);
      constructedPoints.push({ id: c.id, label: c.label, pos, color: c.color ?? defaultColor });
    } else if (c.kind === 'centroid') {
      const pts = c.vertices
        .map((vid) => allPoints3D.get(vid))
        .filter((v): v is Vec3 => Boolean(v));
      if (pts.length < 2) continue;
      const sum = pts.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y, z: acc.z + p.z }), {
        x: 0,
        y: 0,
        z: 0,
      });
      const pos: Vec3 = {
        x: sum.x / pts.length,
        y: sum.y / pts.length,
        z: sum.z / pts.length,
      };
      allPoints3D.set(c.id, pos);
      constructedPoints.push({ id: c.id, label: c.label, pos, color: c.color ?? defaultColor });
    } else if (c.kind === 'altitude') {
      const apex = allPoints3D.get(c.apexVertex);
      if (!apex) continue;
      let footPos: Vec3;
      if (c.footTarget === 'base-plane') {
        footPos = { x: apex.x, y: schema.basePlaneY, z: apex.z };
      } else if (c.targetEdgeTo) {
        const edgeA = allPoints3D.get(c.footTarget);
        const edgeB = allPoints3D.get(c.targetEdgeTo);
        if (!edgeA || !edgeB) continue;
        const abx = edgeB.x - edgeA.x;
        const aby = edgeB.y - edgeA.y;
        const abz = edgeB.z - edgeA.z;
        const abLenSq = abx * abx + aby * aby + abz * abz;
        const rawT =
          abLenSq > 1e-6
            ? ((apex.x - edgeA.x) * abx + (apex.y - edgeA.y) * aby + (apex.z - edgeA.z) * abz) /
              abLenSq
            : 0.5;
        const t = Math.max(0.12, Math.min(0.88, rawT));
        footPos = {
          x: edgeA.x + abx * t,
          y: edgeA.y + aby * t,
          z: edgeA.z + abz * t,
        };
      } else {
        const target = allPoints3D.get(c.footTarget);
        if (!target) continue;
        footPos = target;
      }
      allPoints3D.set(c.id, footPos);
      constructedPoints.push({
        id: c.id,
        label: c.footLabel,
        pos: footPos,
        color: c.color ?? defaultColor,
      });
    }
  }

  return { allPoints3D, constructedPoints };
}

function drawCurvedSolid3D(ctx: CanvasRenderingContext2D, item: Ink3DSolidItem): void {
  const cx = item.x + item.width / 2;
  const cy = item.y + item.height / 2;
  const scale = Math.min(item.width, item.height) * 0.36;
  const pitchRad = (Math.max(8, Math.min(55, item.pitch)) * Math.PI) / 180;
  const rx = scale * 0.92;
  const ry = Math.max(10, rx * Math.sin(pitchRad));

  ctx.strokeStyle = item.color;
  ctx.fillStyle = item.color;
  ctx.lineWidth = item.lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const labelOf = (id: string, fallback: string) =>
    resolveSolidVertexLabel(id, fallback, item.customLabels);

  const drawLabel = (text: string, lx: number, ly: number) => {
    if (!item.showLabels || !text.trim()) return;
    ctx.save();
    ctx.font = 'italic 600 14px "Times New Roman", Georgia, serif';
    ctx.fillStyle = item.color;
    ctx.fillText(text, lx, ly);
    ctx.restore();
  };

  if (item.preset === 'cone') {
    const topY = cy - scale * 1.05;
    const baseY = cy + scale * 0.78;

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(cx, baseY, rx, ry, 0, 0, Math.PI, false);
    ctx.stroke();

    ctx.setLineDash(item.dashedHidden ? [6, 5] : []);
    ctx.beginPath();
    ctx.ellipse(cx, baseY, rx, ry, 0, Math.PI, Math.PI * 2, false);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx - rx, baseY);
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx + rx, baseY);
    ctx.stroke();

    if (item.showAuxLines) {
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx, baseY);
      ctx.lineTo(cx + rx, baseY);
      ctx.stroke();
      ctx.setLineDash([]);
      // Dấu góc vuông tại tâm O
      const sq = 10;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - sq);
      ctx.lineTo(cx + sq, baseY - sq);
      ctx.lineTo(cx + sq, baseY);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, baseY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      drawLabel(labelOf('O', 'O'), cx - 14, baseY + 14);
      drawLabel(labelOf('R', 'R'), cx + rx * 0.45, baseY - 5);
    }

    drawLabel(labelOf('S', 'S'), cx - 4, topY - 8);
    drawLabel(labelOf('A', 'A'), cx + rx + 6, baseY + 4);
    return;
  }

  if (item.preset === 'frustum-cone') {
    const topRatio = Math.max(0.3, Math.min(0.8, item.frustumRatio ?? 0.55));
    const topY = cy - scale * 0.76;
    const baseY = cy + scale * 0.78;
    const rxTop = rx * topRatio;
    const ryTop = Math.max(6, ry * topRatio);

    // Đáy trên nguyên vẹn (nét liền)
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(cx, topY, rxTop, ryTop, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Đáy dưới nửa trước (nét liền)
    ctx.beginPath();
    ctx.ellipse(cx, baseY, rx, ry, 0, 0, Math.PI, false);
    ctx.stroke();

    // Đáy dưới nửa sau (nét đứt khuất)
    ctx.setLineDash(item.dashedHidden ? [6, 5] : []);
    ctx.beginPath();
    ctx.ellipse(cx, baseY, rx, ry, 0, Math.PI, Math.PI * 2, false);
    ctx.stroke();

    // 2 đường sinh tiếp tuyến ngoài
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(cx - rxTop, topY);
    ctx.lineTo(cx - rx, baseY);
    ctx.moveTo(cx + rxTop, topY);
    ctx.lineTo(cx + rx, baseY);
    ctx.stroke();

    if (item.showAuxLines) {
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx, baseY);
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx + rx, baseY);
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx + rxTop, topY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ký hiệu góc vuông tại tâm O
      const sq = 9;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - sq);
      ctx.lineTo(cx + sq, baseY - sq);
      ctx.lineTo(cx + sq, baseY);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, topY, 2.5, 0, Math.PI * 2);
      ctx.arc(cx, baseY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      drawLabel(labelOf('O1', "O'"), cx - 18, topY + 4);
      drawLabel(labelOf('O', 'O'), cx - 16, baseY + 14);
      drawLabel(labelOf('R', 'R'), cx + rx * 0.45, baseY - 5);
      drawLabel(labelOf('r', 'r'), cx + rxTop * 0.42, topY - 5);
    }

    drawLabel(labelOf('A', 'A'), cx + rx + 6, baseY + 4);
    drawLabel(labelOf('A1', "A'"), cx + rxTop + 6, topY + 4);
    return;
  }

  if (item.preset === 'cylinder') {
    const topY = cy - scale * 0.78;
    const baseY = cy + scale * 0.78;

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, baseY, rx, ry, 0, 0, Math.PI, false);
    ctx.stroke();

    ctx.setLineDash(item.dashedHidden ? [6, 5] : []);
    ctx.beginPath();
    ctx.ellipse(cx, baseY, rx, ry, 0, Math.PI, Math.PI * 2, false);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(cx - rx, topY);
    ctx.lineTo(cx - rx, baseY);
    ctx.moveTo(cx + rx, topY);
    ctx.lineTo(cx + rx, baseY);
    ctx.stroke();

    if (item.showAuxLines) {
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx, baseY);
      ctx.lineTo(cx + rx, baseY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(cx, topY, 2.5, 0, Math.PI * 2);
      ctx.arc(cx, baseY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      drawLabel(labelOf('O1', "O'"), cx - 16, topY + 4);
      drawLabel(labelOf('O', 'O'), cx - 14, baseY + 14);
      drawLabel(labelOf('R', 'R'), cx + rx * 0.45, baseY - 5);
    }
    return;
  }

  // Mặt cầu
  const radius = scale * 1.05;
  const eqRy = Math.max(12, radius * Math.sin(pitchRad));

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, cy, radius, eqRy, 0, 0, Math.PI, false);
  ctx.stroke();

  ctx.setLineDash(item.dashedHidden ? [6, 5] : []);
  ctx.beginPath();
  ctx.ellipse(cx, cy, radius, eqRy, 0, Math.PI, Math.PI * 2, false);
  ctx.stroke();

  if (item.showAuxLines) {
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + radius * 0.72, cy - radius * 0.68);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
    ctx.fill();
    drawLabel(labelOf('O', 'O'), cx - 15, cy + 5);
    drawLabel(labelOf('R', 'R'), cx + radius * 0.36, cy - radius * 0.42);
  }
}

function drawPlaneCornerArcAndLabel(
  ctx: CanvasRenderingContext2D,
  corner: { readonly x: number; readonly y: number },
  prev: { readonly x: number; readonly y: number },
  next: { readonly x: number; readonly y: number },
  label: string | undefined,
  color: string,
  showArc = true,
): void {
  const ang1 = Math.atan2(prev.y - corner.y, prev.x - corner.x);
  const ang2 = Math.atan2(next.y - corner.y, next.x - corner.x);
  const len1 = Math.hypot(prev.x - corner.x, prev.y - corner.y);
  const len2 = Math.hypot(next.x - corner.x, next.y - corner.y);
  const radius = Math.max(10, Math.min(24, Math.min(len1, len2) * 0.26));

  let diff = ang2 - ang1;
  while (diff <= -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.3;
  ctx.setLineDash([]);

  if (showArc && Math.abs(diff) > 0.15) {
    ctx.beginPath();
    ctx.arc(corner.x, corner.y, radius, ang1, ang1 + diff, diff < 0);
    ctx.stroke();
  }

  if (label && label.trim()) {
    const midAng = ang1 + diff * 0.5;
    const labelDist = radius * 0.62 + 8;
    const lx = corner.x + Math.cos(midAng) * labelDist;
    const ly = corner.y + Math.sin(midAng) * labelDist;
    ctx.font = 'italic 700 13px "Times New Roman", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.trim(), lx, ly);
  }
  ctx.restore();
}

/**
 * Kết xuất Hình học không gian 3D lên Canvas 2D:
 * - Tự tính cạnh khuất vẽ bằng nét đứt (back-face visibility).
 * - Hỗ trợ đổi tên đỉnh tùy ý HOẶC ẩn toàn bộ nhãn đỉnh để người dùng tự viết tay.
 * - Hỗ trợ dựng trung điểm, điểm chia tỉ lệ, điểm thuộc mặt, trọng tâm (kèm đường trung tuyến/chéo),
 *   đường cao (ký hiệu góc vuông 3D chuẩn vector), đoạn nối và mặt phẳng / thiết diện bán trong suốt.
 */
export function renderSolid3DOnCanvas(ctx: CanvasRenderingContext2D, item: Ink3DSolidItem): void {
  ctx.save();

  if (
    item.preset === 'cone' ||
    item.preset === 'frustum-cone' ||
    item.preset === 'cylinder' ||
    item.preset === 'sphere'
  ) {
    drawCurvedSolid3D(ctx, item);
    ctx.restore();
    return;
  }

  const schema = getSolidPresetSchema(item.preset, {
    frustumRatio: item.frustumRatio,
    dihedralAngleDeg: item.dihedralAngleDeg,
  });
  const cx = item.x + item.width / 2;
  const cy = item.y + item.height / 2;
  const scale = Math.min(item.width, item.height) * 0.4;

  const { allPoints3D, constructedPoints } = evaluateSolidConstructions(
    schema,
    item.constructions,
    item.color,
  );

  const projectedMap = new Map<
    string,
    { readonly x: number; readonly y: number; readonly z: number }
  >();
  for (const [pid, pos] of allPoints3D.entries()) {
    const rot = rotatePoint3D(pos, item.yaw, item.pitch);
    projectedMap.set(pid, projectToBox(rot, cx, cy, scale));
  }

  const frontFaceEdgeKeys = new Set<string>();
  const hiddenBaseEdgeKeys = new Set<string>();
  const edgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  for (const face of schema.faces) {
    if (face.vertices.length < 3) continue;
    const p0 = projectedMap.get(face.vertices[0]!);
    const p1 = projectedMap.get(face.vertices[1]!);
    const p2 = projectedMap.get(face.vertices[2]!);
    if (!p0 || !p1 || !p2) continue;

    const cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
    if (cross < 0) {
      for (let i = 0; i < face.vertices.length; i += 1) {
        const a = face.vertices[i]!;
        const b = face.vertices[(i + 1) % face.vertices.length]!;
        frontFaceEdgeKeys.add(edgeKey(a, b));
      }
    }
  }

  for (const edge of schema.edges) {
    const isVisibleByFaces =
      schema.faces.length === 0 || frontFaceEdgeKeys.has(edgeKey(edge.from, edge.to));
    const shouldDash = Boolean(edge.forceDashed) || (item.dashedHidden && !isVisibleByFaces);
    if (shouldDash) {
      hiddenBaseEdgeKeys.add(edgeKey(edge.from, edge.to));
    }
  }

  // 0. Nếu là mẫu Mặt phẳng (α) gốc: tô nền mặt phẳng bán trong suốt và vẽ cung ký hiệu góc (α)
  if (item.preset === 'plane-alpha') {
    const pA = projectedMap.get('A');
    const pB = projectedMap.get('B');
    const pC = projectedMap.get('C');
    const pD = projectedMap.get('D');
    if (pA && pB && pC && pD) {
      ctx.save();
      ctx.fillStyle = hexToRgba(item.color, 0.12);
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.lineTo(pC.x, pC.y);
      ctx.lineTo(pD.x, pD.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      drawPlaneCornerArcAndLabel(
        ctx,
        pB,
        pA,
        pC,
        item.showLabels ? 'α' : undefined,
        item.color,
        true,
      );
    }

    // Dấu góc vuông tại chân đường cao H trên Mặt phẳng (α) khi bật đường phụ
    if (item.showAuxLines) {
      const pS = allPoints3D.get('S');
      const pH = allPoints3D.get('H');
      const pM = allPoints3D.get('M');
      if (pS && pH && pM) {
        const up3d: Vec3 = {
          x: pH.x + (pS.x - pH.x) * 0.14,
          y: pH.y + (pS.y - pH.y) * 0.14,
          z: pH.z + (pS.z - pH.z) * 0.14,
        };
        const hmX = pM.x - pH.x;
        const hmY = pM.y - pH.y;
        const hmZ = pM.z - pH.z;
        const hmLen = Math.hypot(hmX, hmY, hmZ) || 1;
        const horiz3d: Vec3 = {
          x: pH.x + (hmX / hmLen) * 0.18,
          y: pH.y + (hmY / hmLen) * 0.18,
          z: pH.z + (hmZ / hmLen) * 0.18,
        };
        const corner3d: Vec3 = {
          x: up3d.x + (hmX / hmLen) * 0.18,
          y: up3d.y + (hmY / hmLen) * 0.18,
          z: up3d.z + (hmZ / hmLen) * 0.18,
        };
        const pUp2d = projectToBox(rotatePoint3D(up3d, item.yaw, item.pitch), cx, cy, scale);
        const pHoriz2d = projectToBox(rotatePoint3D(horiz3d, item.yaw, item.pitch), cx, cy, scale);
        const pCorner2d = projectToBox(
          rotatePoint3D(corner3d, item.yaw, item.pitch),
          cx,
          cy,
          scale,
        );
        ctx.save();
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(pUp2d.x, pUp2d.y);
        ctx.lineTo(pCorner2d.x, pCorner2d.y);
        ctx.lineTo(pHoriz2d.x, pHoriz2d.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 0a. Nếu là mẫu Hai mặt phẳng cắt nhau (α) & (β) theo giao tuyến d
  if (item.preset === 'intersecting-planes') {
    const pA = projectedMap.get('A');
    const pB = projectedMap.get('B');
    const pC = projectedMap.get('C');
    const pD = projectedMap.get('D');
    const pM = projectedMap.get('M');
    const pN = projectedMap.get('N');
    const pE = projectedMap.get('E');
    const pF = projectedMap.get('F');

    if (pA && pB && pC && pD) {
      ctx.save();
      ctx.fillStyle = hexToRgba('#1D4ED8', 0.1);
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.lineTo(pC.x, pC.y);
      ctx.lineTo(pD.x, pD.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawPlaneCornerArcAndLabel(
        ctx,
        pB,
        pA,
        pC,
        item.showLabels ? 'α' : undefined,
        item.color,
        true,
      );
    }

    if (pM && pN && pF && pE) {
      ctx.save();
      ctx.fillStyle = hexToRgba('#0F766E', 0.14);
      ctx.beginPath();
      ctx.moveTo(pM.x, pM.y);
      ctx.lineTo(pN.x, pN.y);
      ctx.lineTo(pF.x, pF.y);
      ctx.lineTo(pE.x, pE.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawPlaneCornerArcAndLabel(
        ctx,
        pF,
        pN,
        pE,
        item.showLabels ? 'β' : undefined,
        '#0F766E',
        true,
      );

      // Nhãn giao tuyến d rõ nét ở giữa M–N
      if (item.showLabels) {
        ctx.save();
        ctx.font = 'italic 700 14px "Times New Roman", Georgia, serif';
        ctx.fillStyle = '#B91C1C';
        ctx.fillText('d', (pM.x + pN.x) / 2 - 14, (pM.y + pN.y) / 2 + 16);
        ctx.restore();
      }
    }

    // Ký hiệu góc nhị diện tại tâm H của giao tuyến d khi bật đường phụ
    if (item.showAuxLines) {
      const theta = ((item.dihedralAngleDeg ?? 65) * Math.PI) / 180;
      const baseY = -0.34;
      const armLen = 0.42;
      const hPos: Vec3 = { x: 0, y: baseY, z: 0 };
      const pAlpha3d: Vec3 = { x: armLen, y: baseY, z: 0 };
      const pBeta3d: Vec3 = {
        x: Math.cos(theta) * armLen,
        y: baseY + Math.sin(theta) * armLen,
        z: 0,
      };
      const h2 = projectToBox(rotatePoint3D(hPos, item.yaw, item.pitch), cx, cy, scale);
      const a2 = projectToBox(rotatePoint3D(pAlpha3d, item.yaw, item.pitch), cx, cy, scale);
      const b2 = projectToBox(rotatePoint3D(pBeta3d, item.yaw, item.pitch), cx, cy, scale);

      ctx.save();
      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = 1.35;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(h2.x, h2.y);
      ctx.lineTo(a2.x, a2.y);
      ctx.moveTo(h2.x, h2.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.stroke();
      ctx.setLineDash([]);

      if (Math.abs((item.dihedralAngleDeg ?? 65) - 90) <= 1) {
        const sqLen = 0.16;
        const sqA: Vec3 = { x: sqLen, y: baseY, z: 0 };
        const sqB: Vec3 = { x: 0, y: baseY + sqLen, z: 0 };
        const sqC: Vec3 = { x: sqLen, y: baseY + sqLen, z: 0 };
        const sqA2 = projectToBox(rotatePoint3D(sqA, item.yaw, item.pitch), cx, cy, scale);
        const sqB2 = projectToBox(rotatePoint3D(sqB, item.yaw, item.pitch), cx, cy, scale);
        const sqC2 = projectToBox(rotatePoint3D(sqC, item.yaw, item.pitch), cx, cy, scale);
        ctx.beginPath();
        ctx.moveTo(sqA2.x, sqA2.y);
        ctx.lineTo(sqC2.x, sqC2.y);
        ctx.lineTo(sqB2.x, sqB2.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 0b. Vẽ các Mặt phẳng & Thiết diện bán trong suốt (kind === 'plane')
  if (item.constructions) {
    for (const c of item.constructions) {
      if (c.kind !== 'plane') continue;
      const rawVertices = c.points
        .map((pid) => {
          const p2d = projectedMap.get(pid);
          return p2d ? { id: pid, x: p2d.x, y: p2d.y, z: p2d.z } : null;
        })
        .filter(
          (
            v,
          ): v is {
            readonly id: string;
            readonly x: number;
            readonly y: number;
            readonly z: number;
          } => Boolean(v),
        );

      if (rawVertices.length < 3) continue;

      // Sắp xếp đỉnh theo thứ tự góc vòng quanh tâm 2D để đa giác thiết diện không bao giờ tự cắt chéo
      const meanX = rawVertices.reduce((s, v) => s + v.x, 0) / rawVertices.length;
      const meanY = rawVertices.reduce((s, v) => s + v.y, 0) / rawVertices.length;
      const poly = [...rawVertices].sort(
        (u, v) => Math.atan2(u.y - meanY, u.x - meanX) - Math.atan2(v.y - meanY, v.x - meanX),
      );

      const planeColor = c.color ?? '#1D4ED8';
      const fillAlpha = Math.max(0.08, Math.min(0.48, c.fillOpacity ?? 0.22));

      ctx.save();
      ctx.fillStyle = hexToRgba(planeColor, fillAlpha);
      ctx.beginPath();
      ctx.moveTo(poly[0]!.x, poly[0]!.y);
      for (let i = 1; i < poly.length; i += 1) {
        ctx.lineTo(poly[i]!.x, poly[i]!.y);
      }
      ctx.closePath();
      ctx.fill();

      // Vẽ các cạnh biên của mặt phẳng / thiết diện
      ctx.strokeStyle = planeColor;
      ctx.lineWidth = Math.max(1.6, item.lineWidth * 0.95);
      for (let i = 0; i < poly.length; i += 1) {
        const cur = poly[i]!;
        const nxt = poly[(i + 1) % poly.length]!;
        const style = c.borderStyle ?? 'auto';
        const isHiddenEdge = hiddenBaseEdgeKeys.has(edgeKey(cur.id, nxt.id));
        const useDashed = style === 'dashed' || (style === 'auto' && isHiddenEdge);
        ctx.setLineDash(useDashed ? [6, 4] : []);
        ctx.beginPath();
        ctx.moveTo(cur.x, cur.y);
        ctx.lineTo(nxt.x, nxt.y);
        ctx.stroke();
      }
      ctx.restore();

      // Vẽ cung góc ký hiệu mặt phẳng (α, β, P...) tại góc thấp nhất của thiết diện
      if (c.showPlaneArc !== false || (c.label && c.label.trim())) {
        let cornerIdx = 0;
        for (let i = 1; i < poly.length; i += 1) {
          if (poly[i]!.y > poly[cornerIdx]!.y) {
            cornerIdx = i;
          }
        }
        const cornerPt = poly[cornerIdx]!;
        const prevPt = poly[(cornerIdx - 1 + poly.length) % poly.length]!;
        const nextPt = poly[(cornerIdx + 1) % poly.length]!;
        drawPlaneCornerArcAndLabel(
          ctx,
          cornerPt,
          prevPt,
          nextPt,
          item.showLabels ? c.label : undefined,
          planeColor,
          c.showPlaneArc !== false,
        );
      }
    }
  }

  ctx.strokeStyle = item.color;
  ctx.fillStyle = item.color;
  ctx.lineWidth = item.lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Vẽ các cạnh gốc của khối đa diện / hệ trục
  for (const edge of schema.edges) {
    if (edge.aux && !item.showAuxLines) continue;
    const a = projectedMap.get(edge.from);
    const b = projectedMap.get(edge.to);
    if (!a || !b) continue;

    const isVisibleByFaces =
      schema.faces.length === 0 || frontFaceEdgeKeys.has(edgeKey(edge.from, edge.to));
    const shouldDash = Boolean(edge.forceDashed) || (item.dashedHidden && !isVisibleByFaces);

    ctx.setLineDash(shouldDash ? [6, 5] : []);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    if (edge.arrow) {
      ctx.setLineDash([]);
      drawArrowTip(ctx, a.x, a.y, b.x, b.y, 10);
    }
  }

  // 2. Vẽ đường trung tuyến / đường chéo trọng tâm, đường cao & đoạn nối dựng thêm (constructions)
  if (item.constructions) {
    for (const c of item.constructions) {
      if (c.kind === 'centroid' && c.showMedians) {
        const pts2d = c.vertices
          .map((vid) => projectedMap.get(vid))
          .filter((v): v is { readonly x: number; readonly y: number; readonly z: number } =>
            Boolean(v),
          );
        ctx.save();
        ctx.strokeStyle = c.color ?? '#2563EB';
        ctx.lineWidth = Math.max(1.2, item.lineWidth * 0.72);
        ctx.setLineDash([4, 4]);
        if (pts2d.length === 4) {
          // Hai đường chéo giao nhau tại tâm tứ giác
          ctx.beginPath();
          ctx.moveTo(pts2d[0]!.x, pts2d[0]!.y);
          ctx.lineTo(pts2d[2]!.x, pts2d[2]!.y);
          ctx.moveTo(pts2d[1]!.x, pts2d[1]!.y);
          ctx.lineTo(pts2d[3]!.x, pts2d[3]!.y);
          ctx.stroke();
        } else if (pts2d.length === 3) {
          // Hai đường trung tuyến giao nhau tại trọng tâm tam giác
          const mid12 = {
            x: (pts2d[1]!.x + pts2d[2]!.x) / 2,
            y: (pts2d[1]!.y + pts2d[2]!.y) / 2,
          };
          const mid02 = {
            x: (pts2d[0]!.x + pts2d[2]!.x) / 2,
            y: (pts2d[0]!.y + pts2d[2]!.y) / 2,
          };
          ctx.beginPath();
          ctx.moveTo(pts2d[0]!.x, pts2d[0]!.y);
          ctx.lineTo(mid12.x, mid12.y);
          ctx.moveTo(pts2d[1]!.x, pts2d[1]!.y);
          ctx.lineTo(mid02.x, mid02.y);
          ctx.stroke();
        }
        ctx.restore();
      } else if (c.kind === 'altitude') {
        const apex2d = projectedMap.get(c.apexVertex);
        const foot2d = projectedMap.get(c.id);
        const apex3d = allPoints3D.get(c.apexVertex);
        const foot3d = allPoints3D.get(c.id);
        if (!apex2d || !foot2d || !apex3d || !foot3d) continue;

        ctx.save();
        ctx.strokeStyle = c.color ?? '#DC2626';
        ctx.lineWidth = Math.max(1.6, item.lineWidth * 0.9);
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(apex2d.x, apex2d.y);
        ctx.lineTo(foot2d.x, foot2d.y);
        ctx.stroke();

        // Ký hiệu góc vuông 3D chuẩn theo đúng phương đường cao và mặt phẳng / cạnh mục tiêu
        if (c.showRightAngle !== false) {
          const uxRaw = apex3d.x - foot3d.x;
          const uyRaw = apex3d.y - foot3d.y;
          const uzRaw = apex3d.z - foot3d.z;
          const uLen = Math.hypot(uxRaw, uyRaw, uzRaw) || 1;
          const sqLen = 0.165;
          const u1: Vec3 = {
            x: (uxRaw / uLen) * sqLen,
            y: (uyRaw / uLen) * sqLen,
            z: (uzRaw / uLen) * sqLen,
          };

          // Xác định phương thứ hai của dấu góc vuông (dọc theo cạnh chiếu hoặc nằm trên mặt đáy)
          let vxRaw = 1;
          let vyRaw = 0;
          let vzRaw = 0;
          if (c.targetEdgeTo) {
            const edgeTarget = allPoints3D.get(c.footTarget);
            const edgeTo = allPoints3D.get(c.targetEdgeTo);
            const refPt =
              edgeTarget &&
              Math.hypot(
                edgeTarget.x - foot3d.x,
                edgeTarget.y - foot3d.y,
                edgeTarget.z - foot3d.z,
              ) > 0.05
                ? edgeTarget
                : edgeTo;
            if (refPt) {
              vxRaw = refPt.x - foot3d.x;
              vyRaw = refPt.y - foot3d.y;
              vzRaw = refPt.z - foot3d.z;
            }
          } else if (c.footTarget !== 'base-plane') {
            // Hướng về tâm mặt đáy để dấu góc vuông nằm gọn bên trong khối
            vxRaw = -foot3d.x;
            vyRaw = schema.basePlaneY - foot3d.y;
            vzRaw = -foot3d.z;
            if (Math.hypot(vxRaw, vyRaw, vzRaw) < 0.08) {
              vxRaw = 1;
              vyRaw = 0;
              vzRaw = 0;
            }
          }
          const vLen = Math.hypot(vxRaw, vyRaw, vzRaw) || 1;
          const u2: Vec3 = {
            x: (vxRaw / vLen) * sqLen,
            y: (vyRaw / vLen) * sqLen,
            z: (vzRaw / vLen) * sqLen,
          };

          const upDir3d: Vec3 = {
            x: foot3d.x + u1.x,
            y: foot3d.y + u1.y,
            z: foot3d.z + u1.z,
          };
          const horizDir3d: Vec3 = {
            x: foot3d.x + u2.x,
            y: foot3d.y + u2.y,
            z: foot3d.z + u2.z,
          };
          const corner3d: Vec3 = {
            x: foot3d.x + u1.x + u2.x,
            y: foot3d.y + u1.y + u2.y,
            z: foot3d.z + u1.z + u2.z,
          };

          const pUp = projectToBox(rotatePoint3D(upDir3d, item.yaw, item.pitch), cx, cy, scale);
          const pHoriz = projectToBox(
            rotatePoint3D(horizDir3d, item.yaw, item.pitch),
            cx,
            cy,
            scale,
          );
          const pCorner = projectToBox(
            rotatePoint3D(corner3d, item.yaw, item.pitch),
            cx,
            cy,
            scale,
          );

          ctx.setLineDash([]);
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(pUp.x, pUp.y);
          ctx.lineTo(pCorner.x, pCorner.y);
          ctx.lineTo(pHoriz.x, pHoriz.y);
          ctx.stroke();
        }
        ctx.restore();
      } else if (c.kind === 'segment') {
        const a = projectedMap.get(c.fromPoint);
        const b = projectedMap.get(c.toPoint);
        if (!a || !b) continue;
        ctx.save();
        ctx.strokeStyle = c.color ?? '#1D4ED8';
        ctx.lineWidth = Math.max(1.7, item.lineWidth);
        ctx.setLineDash(c.style === 'dashed' ? [6, 4] : []);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  ctx.setLineDash([]);

  // 3. Vẽ các điểm dựng phụ (Trung điểm, Điểm tỉ lệ, Điểm thuộc mặt, Trọng tâm, Chân đường cao)
  for (const cp of constructedPoints) {
    const p2d = projectedMap.get(cp.id);
    if (!p2d) continue;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = cp.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p2d.x, p2d.y, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cp.color;
    ctx.beginPath();
    ctx.arc(p2d.x, p2d.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (item.showLabels && cp.label.trim()) {
      ctx.font = 'italic 700 13.5px "Times New Roman", Georgia, serif';
      ctx.fillText(cp.label, p2d.x + 7, p2d.y - 5);
    }
    ctx.restore();
  }

  // 4. Vẽ chấm nhỏ ở các đỉnh gốc & tên đỉnh (hỗ trợ customLabels hoặc ẩn sạch khi !item.showLabels)
  for (const v of schema.vertices) {
    if (v.aux && !item.showAuxLines) continue;
    const p = projectedMap.get(v.id);
    if (!p) continue;
    ctx.save();
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (item.showLabels) {
    ctx.fillStyle = item.color;
    ctx.font = 'italic 600 14px "Times New Roman", Georgia, serif';
    for (const v of schema.vertices) {
      if (v.aux && !item.showAuxLines) continue;
      const label = resolveSolidVertexLabel(v.id, v.label, item.customLabels);
      if (!label.trim()) continue;
      const p = projectedMap.get(v.id);
      if (!p) continue;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const len = Math.hypot(dx, dy) || 1;
      const ox = (dx / len) * 14 - 4;
      const oy = (dy / len) * 14 + 5;
      ctx.fillText(label, p.x + ox, p.y + oy);
    }
  }

  ctx.restore();
}

export type Solid3DSceneHit =
  | {
      readonly kind: 'point';
      readonly id: string;
      readonly label: string;
      readonly x: number;
      readonly y: number;
      readonly isConstructed: boolean;
    }
  | {
      readonly kind: 'edge-midpoint';
      readonly fromId: string;
      readonly toId: string;
      readonly fromLabel: string;
      readonly toLabel: string;
      readonly x: number;
      readonly y: number;
      /** Tỉ lệ chia cạnh liên tục tại vị trí con trỏ (tự hút nhẹ về 1/4, 1/3, 1/2, 2/3, 3/4) */
      readonly ratio: number;
      readonly ratioLabel: string;
    };

/**
 * Nhận diện đỉnh, điểm đã dựng hoặc trung điểm cạnh gần con trỏ chuột nhất trên hình 3D
 * (Phục vụ thao tác bấm trực tiếp lên mô hình 3D để chọn đỉnh / dựng trung điểm / dựng mặt phẳng kiểu GeoGebra).
 */
export function hitTestSolid3DScene(
  item: Ink3DSolidItem,
  canvasX: number,
  canvasY: number,
  pointRadiusPx = 15,
  edgeMidpointRadiusPx = 13,
): Solid3DSceneHit | null {
  if (item.preset === 'cone' || item.preset === 'cylinder' || item.preset === 'sphere') {
    return null;
  }

  const schema = getSolidPresetSchema(item.preset, {
    frustumRatio: item.frustumRatio,
    dihedralAngleDeg: item.dihedralAngleDeg,
  });
  if (!schema.supportsConstructions) return null;

  const cx = item.x + item.width / 2;
  const cy = item.y + item.height / 2;
  const scale = Math.min(item.width, item.height) * 0.4;

  const { allPoints3D, constructedPoints } = evaluateSolidConstructions(
    schema,
    item.constructions,
    item.color,
  );

  const projectedMap = new Map<
    string,
    { readonly x: number; readonly y: number; readonly z: number }
  >();
  for (const [pid, pos] of allPoints3D.entries()) {
    const rot = rotatePoint3D(pos, item.yaw, item.pitch);
    projectedMap.set(pid, projectToBox(rot, cx, cy, scale));
  }

  const labelById = new Map<string, string>();
  const candidates: {
    readonly id: string;
    readonly label: string;
    readonly x: number;
    readonly y: number;
    readonly isConstructed: boolean;
  }[] = [];

  for (const v of schema.vertices) {
    if (v.aux && !item.showAuxLines) continue;
    const p = projectedMap.get(v.id);
    if (!p) continue;
    const lbl = resolveSolidVertexLabel(v.id, v.label, item.customLabels) || v.label;
    labelById.set(v.id, lbl);
    candidates.push({ id: v.id, label: lbl, x: p.x, y: p.y, isConstructed: false });
  }

  for (const cp of constructedPoints) {
    const p = projectedMap.get(cp.id);
    if (!p) continue;
    const lbl = cp.label || cp.id;
    labelById.set(cp.id, lbl);
    candidates.push({ id: cp.id, label: lbl, x: p.x, y: p.y, isConstructed: true });
  }

  let bestPoint: Solid3DSceneHit | null = null;
  let bestPointDist = pointRadiusPx;

  for (const pt of candidates) {
    const d = Math.hypot(canvasX - pt.x, canvasY - pt.y);
    if (d <= bestPointDist) {
      bestPointDist = d;
      bestPoint = {
        kind: 'point',
        id: pt.id,
        label: pt.label,
        x: pt.x,
        y: pt.y,
        isConstructed: pt.isConstructed,
      };
    }
  }

  if (bestPoint) return bestPoint;

  // Nếu không trúng trực tiếp đỉnh, chiếu liên tục lên mọi cạnh gốc & đoạn nối dựng thêm
  // để người dùng rê chuột chọn bất kỳ tỉ lệ nào dọc cạnh như GeoGebra!
  let bestEdgeHit: Solid3DSceneHit | null = null;
  let bestEdgeDist = edgeMidpointRadiusPx;

  const snapEdgeRatio = (rawT: number): { readonly ratio: number; readonly label: string } => {
    const clamped = Math.max(0.06, Math.min(0.94, rawT));
    const nice = [
      { v: 0.25, lbl: '1/4' },
      { v: 1 / 3, lbl: '1/3' },
      { v: 0.5, lbl: '1/2' },
      { v: 2 / 3, lbl: '2/3' },
      { v: 0.75, lbl: '3/4' },
    ];
    for (const itemN of nice) {
      if (Math.abs(clamped - itemN.v) <= 0.032) {
        return { ratio: itemN.v, label: itemN.lbl };
      }
    }
    return { ratio: Number(clamped.toFixed(2)), label: clamped.toFixed(2) };
  };

  const checkEdgeCandidate = (fromId: string, toId: string) => {
    const a = projectedMap.get(fromId);
    const b = projectedMap.get(toId);
    if (!a || !b) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 16) return;
    const rawT = ((canvasX - a.x) * dx + (canvasY - a.y) * dy) / lenSq;
    if (rawT < 0.05 || rawT > 0.95) return;
    const px = a.x + dx * rawT;
    const py = a.y + dy * rawT;
    const d = Math.hypot(canvasX - px, canvasY - py);
    if (d <= bestEdgeDist) {
      bestEdgeDist = d;
      const snapped = snapEdgeRatio(rawT);
      bestEdgeHit = {
        kind: 'edge-midpoint',
        fromId,
        toId,
        fromLabel: labelById.get(fromId) ?? fromId,
        toLabel: labelById.get(toId) ?? toId,
        x: a.x + dx * snapped.ratio,
        y: a.y + dy * snapped.ratio,
        ratio: snapped.ratio,
        ratioLabel: snapped.label,
      };
    }
  };

  for (const edge of schema.edges) {
    if (edge.aux && !item.showAuxLines) continue;
    checkEdgeCandidate(edge.from, edge.to);
  }

  if (item.constructions) {
    for (const c of item.constructions) {
      if (c.kind === 'segment') {
        checkEdgeCandidate(c.fromPoint, c.toPoint);
      }
    }
  }

  return bestEdgeHit;
}
