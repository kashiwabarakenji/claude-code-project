import {intersect, unit} from './halfspaces.ts';
import type {Plane} from './halfspaces.ts';
import {hull} from './hull.ts';
import {CUBE, cross, dot, faceCenter} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';

/** 一辺 1、中心が原点の立方体の面 */
const SIDES: readonly Plane[] = CUBE.faces.map((_, i) => ({n: faceCenter(CUBE, i), d: 0.5, tag: 0}));

/** 対角線の方向から見た立方体の影（正六角形）に、一番大きく入る正方形の一辺：√6 − √2 */
export const DIAGONAL_LIMIT = Math.sqrt(6) - Math.SQRT2;
/** 通せる立方体の一辺の上限（ニューランド）：3√2/4 */
export const NIEUWLAND = (3 * Math.SQRT2) / 4;
/** その正方形の頂点。立方体 [0,1]³ の辺の上にある */
export const BEST_SQUARE: readonly Vec3[] = [[0.75, 0, 0], [0, 0.75, 0], [0.25, 1, 1], [1, 0.25, 1]];

/** 穴の向きと、正方形の辺の向き。対角線に垂直な平面で、六角形の向かい合う頂点を結ぶ線に沿わせる */
export const AXIS: Vec3 = unit([1, 1, 1]);
export const SPAN: Vec3 = unit([1, 1, -2]);
export const RISE: Vec3 = cross(AXIS, SPAN);

const clip = (polygon: readonly Vec3[], n: Vec3, d: number, inside: boolean): Vec3[] => {
  const h = polygon.map((p) => (dot(n, p) - d) * (inside ? 1 : -1));
  return polygon.flatMap((p, i) => {
    const j = (i + 1) % polygon.length;
    const keep = h[i] <= 1e-9;
    if (keep === h[j] <= 1e-9) return keep ? [p] : [];
    const t = h[i] / (h[i] - h[j]);
    const cut = [0, 1, 2].map((k) => p[k] + (polygon[j][k] - p[k]) * t) as unknown as Vec3;
    return keep ? [p, cut] : [cut];
  });
};

export type Drilled = {/** 外側の面（穴を除いた凸な断片） */ skin: Vec3[][]; walls: Vec3[][]; edges: (readonly [Vec3, Vec3])[]; rims: (readonly [Vec3, Vec3])[]};

/** 一辺 1 の立方体に、一辺 side の正方形の穴を対角線の向きにあける */
export const drill = (side: number): Drilled => {
  const prism: Plane[] = [SPAN, RISE].flatMap((n) => [1, -1].map((s): Plane => ({n: [n[0] * s, n[1] * s, n[2] * s], d: side / 2, tag: 1})));
  const skin = CUBE.faces.flatMap((f) => {
    let rest: Vec3[] = f.map((i) => CUBE.vertices[i].map((x) => x / 2) as unknown as Vec3);
    return prism.flatMap(({n, d}) => {
      const out = clip(rest, n, d, false);
      rest = clip(rest, n, d, true);
      return out.length > 2 ? [out] : [];
    });
  });
  const core = intersect([...SIDES, ...prism]);
  const tagsOf = ([a, b]: readonly [number, number]) => core.faces.flatMap((f, i) => (f.includes(a) && f.includes(b) ? [core.tags[i]] : []));
  const at = ([a, b]: readonly [number, number]) => [core.vertices[a], core.vertices[b]] as const;
  const edges = CUBE.edges.flatMap(([a, b]) => {
    // 辺のうち、穴に入らない部分
    const [p, q] = [a, b].map((i) => CUBE.vertices[i].map((x) => x / 2) as unknown as Vec3);
    let [from, to] = [0, 1];
    for (const {n, d} of prism) {
      const [h, k] = [dot(n, p) - d, dot(n, q) - d];
      if (h > 0 && k > 0) [from, to] = [1, 0];
      else if (h > 0) from = Math.max(from, h / (h - k));
      else if (k > 0) to = Math.min(to, h / (h - k));
    }
    const point = (t: number) => [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * t) as unknown as Vec3;
    if (from >= to) return [[p, q] as const];
    return [[0, from], [to, 1]].filter(([x, y]) => y - x > 1e-9).map(([x, y]) => [point(x), point(y)] as const);
  });
  return {
    skin,
    walls: core.faces.flatMap((f, i) => (core.tags[i] === 1 ? [f.map((v) => core.vertices[v])] : [])),
    edges,
    rims: core.edges.filter((e) => tagsOf(e).includes(1)).map(at),
  };
};

/**
 * ノパーセドロン。自分自身を通せないと証明された最初の凸多面体。
 * 座標は Steininger & Yurkevich, arXiv:2508.18475 §2.1（Lean での形式化 jcreedcmu/Noperthedron と照合）
 */
const SEEDS: readonly Vec3[] = [
  [152024884 / 259375205, 0, 210152163 / 259375205],
  [0.6632738028, 0.6106948881, 0.3980949609],
  [0.8193990033, 0.5298215096, 0.1230614493],
];
export const noperthedron = (): Polyhedron =>
  hull([1, -1].flatMap((s) => SEEDS.flatMap(([x, y, z]) => Array.from({length: 15}, (_, k): Vec3 => {
    const [c, w] = [Math.cos((2 * Math.PI * k) / 15), Math.sin((2 * Math.PI * k) / 15)];
    return [s * (c * x - w * y), s * (w * x + c * y), s * z];
  }))));
