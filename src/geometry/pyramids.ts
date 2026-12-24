import {cross, dot, sub} from './polyhedra.ts';
import type {Vec3} from './polyhedra.ts';
import {unit} from './halfspaces.ts';

/** 単位立方体の、原点を含まない面 x_k = 1。原点と結ぶと、立方体を 3 等分する四角すいになる */
export const baseOf = (k: number): Vec3[] =>
  [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => {
    const v = [0, 0, 0];
    v[k] = 1;
    v[(k + 1) % 3] = a;
    v[(k + 2) % 3] = b;
    return v as unknown as Vec3;
  });

/** 底面（直角二等辺三角形）と高さが等しい 2 つの四面体。前者だけが立方体と分割合同 */
export const HILL: readonly Vec3[] = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [1, 1, 1]];
export const CORNER: readonly Vec3[] = [[0, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]];

/** 四面体の 6 本の辺の、長さと二面角（ラジアン） */
export const dihedrals = (t: readonly Vec3[]): {length: number; angle: number}[] =>
  [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2], [1, 2, 0, 3], [1, 3, 0, 2], [2, 3, 0, 1]].map(([a, b, c, d]) => {
    const e = sub(t[b], t[a]);
    const n = unit(cross(e, sub(t[c], t[a])));
    const m = unit(cross(e, sub(t[d], t[a])));
    return {length: Math.sqrt(dot(e, e)), angle: Math.acos(Math.max(-1, Math.min(1, dot(n, m))))};
  });
