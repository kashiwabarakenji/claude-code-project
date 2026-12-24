import {unit} from './halfspaces.ts';
import {cross, dot, sub} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';

export type Turn = {axis: Vec3; /** ラジアン、0〜π */ angle: number; /** 頂点 i が移る先 */ vertices: number[]};
type Matrix = readonly [Vec3, Vec3, Vec3];

export const near = (a: Vec3, b: Vec3, eps = 1e-6) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < eps;
const apply = (m: Matrix, v: Vec3): Vec3 => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const frameOf = (a: Vec3, b: Vec3): Matrix => {
  const x = unit(a);
  const z = unit(cross(a, b));
  return [x, cross(z, x), z];
};
const axisAngle = (m: Matrix): {axis: Vec3; angle: number} => {
  const angle = Math.acos(Math.max(-1, Math.min(1, (m[0][0] + m[1][1] + m[2][2] - 1) / 2)));
  if (angle < 1e-6) return {axis: [0, 1, 0], angle: 0};
  if (Math.PI - angle > 1e-4) return {axis: unit([m[2][1] - m[1][2], m[0][2] - m[2][0], m[1][0] - m[0][1]]), angle};
  // 180 度: (M + I) の、0 でない列が軸の向き
  const columns = [0, 1, 2].map((j) => [0, 1, 2].map((i) => m[i][j] + (i === j ? 1 : 0)) as unknown as Vec3);
  return {axis: unit(columns.sort((a, b) => dot(b, b) - dot(a, a))[0]), angle: Math.PI};
};

/** 立体を自分自身に重ねる回転をすべて求める。頂点 0 とその隣が、どの頂点と隣に移るかで決まる */
export const rotationsOf = ({vertices, edges}: Polyhedron): Turn[] => {
  const pairs = edges.flatMap(([a, b]) => [[a, b], [b, a]]);
  const from = frameOf(vertices[pairs[0][0]], vertices[pairs[0][1]]);
  return pairs.map(([a, b]) => {
    const to = frameOf(vertices[a], vertices[b]);
    const m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => to[0][i] * from[0][j] + to[1][i] * from[1][j] + to[2][i] * from[2][j])) as unknown as Matrix;
    const image = vertices.map((v) => vertices.findIndex((w) => near(w, apply(m, v))));
    if (image.includes(-1)) throw new Error('立体が重なりません');
    return {...axisAngle(m), vertices: image};
  });
};

/** 頂点の集まり（対角線や、内側の立方体）が、回転でどう入れ替わるか */
export const actionOn = (groups: readonly (readonly number[])[], turn: Turn): number[] =>
  groups.map((g) => {
    const image = g.map((v) => turn.vertices[v]);
    return groups.findIndex((h) => image.every((v) => h.includes(v)));
  });

/** 巡回の長さ。長い順 */
export const cycleType = (p: readonly number[]): number[] => {
  const seen = new Set<number>();
  return p
    .flatMap((_, i) => {
      let length = 0;
      for (let k = i; !seen.has(k); k = p[k]) {
        seen.add(k);
        length++;
      }
      return length ? [length] : [];
    })
    .sort((a, b) => b - a);
};
export const isEven = (p: readonly number[]) => cycleType(p).reduce((s, n) => s + n - 1, 0) % 2 === 0;

/** 向かい合う頂点を結ぶ対角線 */
export const diagonalsOf = ({vertices}: Polyhedron): number[][] =>
  vertices.flatMap((v, i) => {
    const j = vertices.findIndex((w) => near(w, [-v[0], -v[1], -v[2]]));
    return i < j ? [[i, j]] : [];
  });

/** 正十二面体の頂点から 8 個を選んでできる立方体。面の対角線が、立方体の辺になる */
export const innerCubes = ({vertices, edges}: Polyhedron): {corners: number[]; edges: [number, number][]}[] => {
  const square = (a: number, b: number) => dot(sub(vertices[a], vertices[b]), sub(vertices[a], vertices[b]));
  const side = square(edges[0][0], edges[0][1]) * ((1 + Math.sqrt(5)) / 2) ** 2;
  const close = vertices.map((_, i) => vertices.flatMap((__, j) => (Math.abs(square(i, j) - side) < 1e-6 ? [j] : [])));
  const found = new Map<string, {corners: number[]; edges: [number, number][]}>();
  vertices.forEach((v, i) => {
    for (const a of close[i]) for (const b of close[i]) for (const c of close[i]) {
      if (!(a < b && b < c)) continue;
      const [p, q, r] = [a, b, c].map((k) => sub(vertices[k], v));
      if (Math.abs(dot(p, q)) + Math.abs(dot(q, r)) + Math.abs(dot(r, p)) > 1e-6) continue;
      const corners = Array.from({length: 8}, (_, bits) =>
        vertices.findIndex((w) => near(w, [0, 1, 2].map((k) => v[k] + (bits & 1 ? p[k] : 0) + (bits & 2 ? q[k] : 0) + (bits & 4 ? r[k] : 0)) as unknown as Vec3)),
      );
      if (corners.includes(-1)) continue;
      const own = corners.flatMap((x, m) => corners.slice(m + 1).flatMap((y) => (close[x].includes(y) ? [[x, y] as [number, number]] : [])));
      found.set([...corners].sort((x, y) => x - y).join(), {corners, edges: own});
    }
  });
  return [...found.values()];
};
