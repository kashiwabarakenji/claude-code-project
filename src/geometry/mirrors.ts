import {unit} from './halfspaces.ts';
import {around} from './hull.ts';
import {cross, dot, edgesFromFaces} from './polyhedra.ts';
import type {Face, Polyhedron, Vec3} from './polyhedra.ts';

type Matrix = readonly Vec3[];
const apply = (m: Matrix, v: Vec3): Vec3 => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const times = (a: Matrix, b: Matrix): Matrix => {
  const columns = [0, 1, 2].map((j) => apply(a, [b[0][j], b[1][j], b[2][j]]));
  return [0, 1, 2].map((i): Vec3 => [columns[0][i], columns[1][i], columns[2][i]]);
};
const reflection = (n: Vec3): Matrix => [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0) - 2 * n[i] * n[j]) as unknown as Vec3);
const keyOf = (v: readonly number[]) => v.map((x) => Math.round(x * 1e5) + 0).join();

export type Kaleidoscope = {
  /** 鏡の法線（内側向き）。鏡 0 と 1 の角度は 180°/p、1 と 2 は 60°、0 と 2 は 90° */
  mirrors: readonly Vec3[];
  /** 3 つの角の向き。k 番目は、鏡 k 以外の 2 枚が交わる線 */
  corners: readonly Vec3[];
  group: readonly Matrix[];
};

export const kaleidoscope = (p: number): Kaleidoscope => {
  const c = Math.cos(Math.PI / p);
  const m0: Vec3 = [1, 0, 0];
  const m2: Vec3 = [0, 1, 0];
  const m1: Vec3 = [-c, -0.5, Math.sqrt(0.75 - c * c)];
  const mirrors = [m0, m1, m2];
  const corners = mirrors.map((m, k) => {
    const [a, b] = mirrors.filter((_, i) => i !== k);
    const r = unit(cross(a, b));
    return dot(r, m) > 0 ? r : ([-r[0], -r[1], -r[2]] as Vec3);
  });
  const generators = mirrors.map(reflection);
  const group: Matrix[] = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]]];
  const seen = new Set(group.map((m) => keyOf(m.flat())));
  for (let i = 0; i < group.length; i++) {
    for (const g of generators) {
      const m = times(g, group[i]);
      const key = keyOf(m.flat());
      if (!seen.has(key)) {
        seen.add(key);
        group.push(m);
      }
    }
  }
  return {mirrors, corners, group};
};

const unique = (points: readonly Vec3[]): Vec3[] => {
  const seen = new Set<string>();
  return points.filter((v) => !seen.has(keyOf(v)) && seen.add(keyOf(v)));
};
export const orbit = ({group}: Kaleidoscope, v: Vec3): Vec3[] => unique(group.map((m) => apply(m, v)));

/** 3 つの角の間の点。weights は各角の重み */
export const inside = ({corners}: Kaleidoscope, weights: readonly number[]): Vec3 =>
  unit([0, 1, 2].map((i) => corners.reduce((s, c, k) => s + c[i] * weights[k], 0)) as unknown as Vec3);

/** 鏡に映った点すべてを頂点とする多面体。tags は面が向く角の種類 */
export const reflected = (k: Kaleidoscope, p: Vec3): Polyhedron & {tags: number[]} => {
  const vertices = orbit(k, p);
  const faces: Face[] = [];
  const tags: number[] = [];
  k.corners.forEach((corner, tag) => {
    const d = dot(corner, p);
    for (const n of orbit(k, corner)) {
      const on = vertices.flatMap((v, i) => (Math.abs(dot(v, n) - d) < 1e-6 ? [i] : []));
      if (on.length > 2) {
        faces.push(around(vertices, on, n));
        tags.push(tag);
      }
    }
  });
  return {vertices, faces, tags, edges: edgesFromFaces(vertices, faces)};
};

/** 球を鏡で分けた三角形 */
export const chambers = ({group, corners}: Kaleidoscope): Vec3[][] => group.map((m) => corners.map((c) => apply(m, c)));
/** すべての鏡の法線（向きは区別しない） */
export const allMirrors = (k: Kaleidoscope): Vec3[] => {
  const all = k.mirrors.flatMap((m) => orbit(k, m));
  return unique(all).filter((v, i, list) => !list.slice(0, i).some((w) => dot(v, w) < -1 + 1e-6));
};

/** 三角形の重みで決まる、立方体の仲間 */
export const wythoff = (k: Kaleidoscope) => {
  const [a, b, c] = k.corners;
  // 3 枚の鏡から等しい距離の点は、辺の長さがそろう
  const [m0, m1, m2] = k.mirrors;
  const solve = (x: number, y: number, z: number): Vec3 =>
    unit([0, 1, 2].map((i) => (a[i] * x) / dot(a, m0) + (b[i] * y) / dot(b, m1) + (c[i] * z) / dot(c, m2)) as unknown as Vec3);
  return solve;
};
