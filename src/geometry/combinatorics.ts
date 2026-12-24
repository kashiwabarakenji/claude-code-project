import {intersect, unit} from './halfspaces.ts';
import type {Plane} from './halfspaces.ts';
import {CUBE, cross, dot, faceCenter, sub} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';

/* ---------- 立方体の頂点と 3 桁の 0/1 ---------- */

/** 立方体の頂点 v の座標を 0/1 の 3 桁で読む */
export const bitsOf = (v: Vec3): string => v.map((x) => (x > 0 ? 1 : 0)).join('');
export const weight = (bits: string) => [...bits].filter((b) => b === '1').length;

/* ---------- 面の 2 色の塗り分けと回転 ---------- */

export type Rotation = {
  /** 面 i が移る先 */
  faces: number[];
  axis: Vec3;
  /** 0, 90, 120, 180 度 */
  degrees: number;
  /** 回転の種類 */
  kind: 'identity' | 'face90' | 'face180' | 'vertex' | 'edge';
};

const rotate = (v: Vec3, axis: Vec3, degrees: number): Vec3 => {
  const u = unit(axis);
  const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  const w = cross(u, v);
  const k = dot(u, v) * (1 - c);
  return [0, 1, 2].map((i) => v[i] * c + w[i] * s + u[i] * k) as unknown as Vec3;
};

const NORMALS = CUBE.faces.map((_, i) => faceCenter(CUBE, i));
const signs = [-1, 0, 1];
/** (±1,0,0) 型 6 本、(±1,±1,0) 型 12 本、(±1,±1,±1) 型 8 本 */
const AXES: Vec3[] = signs.flatMap((x) => signs.flatMap((y) => signs.map((z): Vec3 => [x, y, z]))).filter((v) => dot(v, v) > 0);

/** 立方体を自分自身に重ねる 24 個の回転 */
export const ROTATIONS: readonly Rotation[] = (() => {
  const make = (axis: Vec3, degrees: number, kind: Rotation['kind']): Rotation => ({
    axis,
    degrees,
    kind,
    faces: NORMALS.map((n) => {
      const m = rotate(n, axis, degrees);
      return NORMALS.findIndex((p) => dot(sub(p, m), sub(p, m)) < 1e-9);
    }),
  });
  const candidates = [
    make([0, 1, 0], 0, 'identity'),
    ...AXES.flatMap((axis) => {
      const size = dot(axis, axis);
      if (size === 1) return [make(axis, 90, 'face90'), make(axis, 180, 'face180')];
      return [size === 2 ? make(axis, 180, 'edge') : make(axis, 120, 'vertex')];
    }),
  ];
  // 180 度の回転は、軸の向きを逆にしても同じなので 1 つにまとめる
  return candidates.filter((r, i) => candidates.findIndex((q) => q.faces.join() === r.faces.join()) === i);
})();

/** 塗り方。i 番目の桁が面 i の色 */
export const COLORINGS: readonly number[] = Array.from({length: 64}, (_, i) => i);
export const colorOf = (coloring: number, face: number) => (coloring >> face) & 1;
export const turned = (coloring: number, {faces}: Rotation) => faces.reduce((c, to, from) => c | (colorOf(coloring, from) << to), 0);
/** 回転しても見た目が変わらない塗り方の数 */
export const fixedBy = (r: Rotation) => COLORINGS.filter((c) => turned(c, r) === c).length;
/** 回転で重なるものをまとめたときの代表。塗った面の少ない順 */
export const ESSENTIAL: readonly number[] = COLORINGS.filter((c) => ROTATIONS.every((r) => turned(c, r) >= c)).sort(
  (a, b) => weight(a.toString(2)) - weight(b.toString(2)) || a - b,
);

/* ---------- 鳩の巣：辺の数が同じ面 ---------- */

/** 面の形がばらばらな凸多面体。立方体を斜めの平面で切って作る */
const cutCube = (cuts: readonly (readonly [Vec3, number])[]): Polyhedron =>
  intersect([
    ...NORMALS.map((n): Plane => ({n, d: 1, tag: 0})),
    ...cuts.map(([n, d]): Plane => ({n: unit(n), d, tag: 1})),
  ]);
export const SAMPLES: readonly Polyhedron[] = [
  cutCube([[[1, 1, 1], 1.05]]),
  cutCube([[[-0.4, 0.35, 0.35], 1.25], [[0.65, -0.65, 0.8], 1.25]]),
  cutCube([[[-0.95, -0.9, -0.35], 0.95], [[-0.4, -0.4, 0.2], 0.9], [[0.45, 0.65, -0.5], 1.3]]),
];
export const sidesOfFaces = (p: Polyhedron) => p.faces.map((f) => f.length);

/* ---------- 一筆めぐり ---------- */

/** 菱形十二面体。頂点は (±1,±1,±1) の 8 個と (±2,0,0) 型の 6 個 */
export const RHOMBIC: Polyhedron = intersect(
  AXES.filter((v) => dot(v, v) === 2).map((n): Plane => ({n: unit(n), d: Math.SQRT2, tag: 0})),
);
/** 3 本の辺が集まる頂点か（もう一方の色は 4 本） */
export const isThreefold = (v: Vec3) => v.every((x) => Math.abs(x) > 0.5);

export const neighbors = ({vertices, edges}: Pick<Polyhedron, 'vertices' | 'edges'>): number[][] =>
  vertices.map((_, i) => edges.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));

/** すべての頂点を 1 度ずつ通って戻る道。なければ null */
export const tour = (p: Polyhedron): number[] | null => {
  const next = neighbors(p);
  const path = [0];
  const seen = new Set(path);
  const extend = (): boolean => {
    const last = path[path.length - 1];
    if (path.length === next.length) return next[last].includes(0);
    // 残りの行き先が少ない頂点から試す
    const options = next[last].filter((v) => !seen.has(v)).sort((a, b) => next[a].filter((v) => !seen.has(v)).length - next[b].filter((v) => !seen.has(v)).length);
    for (const v of options) {
      path.push(v);
      seen.add(v);
      if (extend()) return true;
      path.pop();
      seen.delete(v);
    }
    return false;
  };
  return extend() ? path : null;
};

/** 同じ頂点を 2 度通らずに進める、最も長い道 */
export const longestPath = (p: Polyhedron): number[] => {
  const next = neighbors(p);
  let best: number[] = [];
  const walk = (path: number[]) => {
    if (path.length > best.length) best = [...path];
    if (best.length === next.length) return;
    for (const v of next[path[path.length - 1]]) if (!path.includes(v)) walk([...path, v]);
  };
  // 対称性から、出発点は 2 種類の頂点を 1 つずつ試せば足りる
  walk([p.vertices.findIndex(isThreefold)]);
  walk([p.vertices.findIndex((v) => !isThreefold(v))]);
  return best;
};
