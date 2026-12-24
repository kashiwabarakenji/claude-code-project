import {cross, dot, faceCenter, sub} from './polyhedra.ts';
import type {Edge, Face, Polyhedron, Vec3} from './polyhedra.ts';

/** 半空間 n·x ≤ d。tag はどの面に由来するかの目印 */
export type Plane = {n: Vec3; d: number; tag: number};
export type TaggedPolyhedron = Polyhedron & {tags: number[]};

const EPS = 1e-7;
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const unit = (v: Vec3): Vec3 => {
  const l = Math.sqrt(dot(v, v));
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** 半空間の共通部分として凸多面体を求める。各平面上の大きな正方形を、他の平面で順に切る */
export const intersect = (planes: readonly Plane[]): TaggedPolyhedron => {
  const vertices: Vec3[] = [];
  const indexOf = (p: Vec3) => {
    const found = vertices.findIndex((v) => Math.abs(v[0] - p[0]) + Math.abs(v[1] - p[1]) + Math.abs(v[2] - p[2]) < 1e-5);
    return found >= 0 ? found : vertices.push(p) - 1;
  };
  const faces: Face[] = [];
  const tags: number[] = [];
  planes.forEach(({n, d, tag}, self) => {
    const k = 1 / dot(n, n);
    const u = unit(cross(n, Math.abs(n[0]) < 0.9 * Math.sqrt(dot(n, n)) ? [1, 0, 0] : [0, 1, 0]));
    const w = unit(cross(n, u));
    const at = (a: number, b: number): Vec3 => [0, 1, 2].map((i) => n[i] * d * k + u[i] * a + w[i] * b) as unknown as Vec3;
    let polygon: Vec3[] = [at(50, 50), at(-50, 50), at(-50, -50), at(50, -50)];
    planes.forEach((other, i) => {
      if (i === self) return;
      const height = polygon.map((p) => dot(other.n, p) - other.d);
      polygon = polygon.flatMap((p, j) => {
        const next = (j + 1) % polygon.length;
        const keep = height[j] <= EPS;
        const crosses = keep !== height[next] <= EPS;
        const cut = crosses ? [mix(p, polygon[next], height[j] / (height[j] - height[next]))] : [];
        return keep ? [p, ...cut] : cut;
      });
    });
    const face = polygon.map(indexOf).filter((v, i, all) => v !== all[(i + 1) % all.length]);
    if (new Set(face).size < 3) return;
    const [a, b, c] = face.map((i) => vertices[i]);
    faces.push(dot(cross(sub(b, a), sub(c, a)), n) > 0 ? face : [...face].reverse());
    tags.push(tag);
  });
  // 面に使われない頂点（計算途中の点）を除いて番号を詰める
  const used = [...new Set(faces.flat())];
  const renumbered = faces.map((f) => f.map((i) => used.indexOf(i)));
  const edges = new Map<string, Edge>();
  renumbered.forEach((f) => f.forEach((a, i) => {
    const b = f[(i + 1) % f.length];
    edges.set(`${Math.min(a, b)}-${Math.max(a, b)}`, [a, b]);
  }));
  return {vertices: used.map((i) => vertices[i]), faces: renumbered, edges: [...edges.values()], tags};
};

export const FACE_TAG = 0;
export const CUT_TAG = 1;

/**
 * 正多面体の角を切る。cut は切る深さで、0 = もとの立体、
 * 0〜0.5 = 辺のその割合の点まで、0.5 = 辺の中点、1 = 切り口が面の中心に達して双対になる
 */
export const truncate = (solid: Polyhedron, cut: number): TaggedPolyhedron => {
  const v = solid.vertices[0];
  const [a, b] = solid.edges.find((e) => e.includes(0))!;
  const w = solid.vertices[a === 0 ? b : a];
  const n = unit(v);
  const face = solid.faces.findIndex((f) => f.includes(0));
  const middle = dot(n, mix(v, w, 0.5));
  const end = dot(n, faceCenter(solid, face));
  const depth = cut <= 0.5 ? dot(n, mix(v, w, cut)) : middle + (end - middle) * (cut - 0.5) * 2;
  return intersect([
    ...solid.faces.map((_, i): Plane => {
      const c = faceCenter(solid, i);
      return {n: unit(c), d: Math.sqrt(dot(c, c)), tag: FACE_TAG};
    }),
    ...solid.vertices.map((p): Plane => ({n: unit(p), d: depth, tag: CUT_TAG})),
  ]);
};

/** 立方体から作る半正多面体の、ちょうどの切り込み量 */
export const CUBE_STOPS = {
  /** 面が正八角形になる: 1 − √2/2 */
  truncatedCube: 1 - Math.SQRT1_2,
  cuboctahedron: 0.5,
  /** 切り口が正六角形になる */
  truncatedOctahedron: 0.75,
  octahedron: 1,
} as const;

/** 各頂点の不足角（ラジアン）: 2π − その頂点に集まる内角の和 */
export const deficits = ({vertices, faces}: Polyhedron): number[] => {
  const result = vertices.map(() => 2 * Math.PI);
  for (const f of faces) {
    f.forEach((v, i) => {
      const a = unit(sub(vertices[f[(i + 1) % f.length]], vertices[v]));
      const b = unit(sub(vertices[f[(i + f.length - 1) % f.length]], vertices[v]));
      result[v] -= Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
    });
  }
  return result;
};
