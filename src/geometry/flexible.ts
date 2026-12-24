import {cross, dot, sub} from './polyhedra.ts';
import type {Face, Polyhedron, Vec3} from './polyhedra.ts';
import {edgesOf} from './surfaces.ts';

/**
 * ステッフェンの多面体（9 頂点、14 面）。面の形を変えずに動く多面体。
 *
 * 長さ 11 の見えない軸 AB のまわりに、曲がる八面体（ブリカール）から 2 面を除いたものを
 * 2 つ置き、長さ 17 の辺を持つ 2 枚の三角形でつないだ形をしている。
 */
const AXIS = 11;
const SPAN = 17;
const [SHORT, MID, LONG] = [5, 10, 12];
const A: Vec3 = [0, 0, 0];
const B: Vec3 = [AXIS, 0, 0];

const plus = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const length = (v: Vec3) => Math.sqrt(dot(v, v));

/** A と B からの距離が toA, toB の点を、AB のまわりに angle だけ回した位置 */
const around = (toA: number, toB: number, angle: number): Vec3 => {
  const x = (toA ** 2 - toB ** 2 + AXIS ** 2) / (2 * AXIS);
  const r = Math.sqrt(toA ** 2 - x ** 2);
  return [x, r * Math.cos(angle), r * Math.sin(angle)];
};
/** 3 点からの距離で決まる点。side で、三角形のどちら側かを選ぶ */
const locate = (p: Vec3, q: Vec3, r: Vec3, a: number, b: number, c: number, side: 1 | -1): Vec3 => {
  const d = length(sub(q, p));
  const ex = plus([0, 0, 0], sub(q, p), 1 / d);
  const i = dot(ex, sub(r, p));
  const up = plus(sub(r, p), ex, -i);
  const j = length(up);
  const ey = plus([0, 0, 0], up, 1 / j);
  const x = (a * a - b * b + d * d) / (2 * d);
  const y = (a * a - c * c + i * i + j * j) / (2 * j) - (i / j) * x;
  const z = Math.sqrt(a * a - x * x - y * y);
  return plus(plus(plus(p, ex, x), ey, y), cross(ex, ey), side * z);
};

// 頂点の番号: A, B, C, S, a, b, T, c, d
const FACES: Face[] = [
  [0, 2, 5], [2, 1, 4], [2, 4, 5], [3, 0, 5], [3, 1, 4], [3, 4, 5],
  [0, 2, 8], [2, 1, 7], [2, 7, 8], [6, 0, 8], [6, 1, 7], [6, 7, 8],
  [0, 3, 6], [1, 3, 6],
];

/** となり合う面で、共有する辺をたどる向きが逆になるようにそろえる */
const oriented = (faces: readonly Face[]): Face[] => {
  const result: (Face | null)[] = faces.map((f, i) => (i === 0 ? f : null));
  const directed = (f: Face) => f.map((v, i) => `${v}>${f[(i + 1) % f.length]}`);
  while (result.includes(null)) {
    const used = new Set(result.flatMap((f) => (f ? directed(f) : [])));
    result.forEach((done, i) => {
      if (done) return;
      const f = faces[i];
      const back = [...f].reverse();
      if (directed(back).some((e) => used.has(e.split('>').reverse().join('>')))) result[i] ??= back;
      else if (directed(f).some((e) => used.has(e.split('>').reverse().join('>')))) result[i] ??= f;
    });
  }
  return result as Face[];
};
const ORIENTED = oriented(FACES);
const EDGES = edgesOf(ORIENTED);

/** 面 ABS と ABT のなす角。ST = 17 だから、動かしても変わらない */
const WEDGE = 2 * Math.PI - Math.acos(1 - SPAN ** 2 / (2 * length(sub(around(LONG, LONG, 0), [AXIS / 2, 0, 0])) ** 2));

/** t = 0〜1 で、面どうしがぶつからない範囲を動く */
export const steffen = (t: number): Polyhedron => {
  const angle = WEDGE * (0.458 + 0.084 * t);
  const C = around(MID, MID, 0);
  const wing = (turn: number) => {
    const S = around(LONG, LONG, turn);
    return [S, locate(B, C, S, SHORT, LONG, MID, 1), locate(A, C, S, SHORT, LONG, MID, 1)] as const;
  };
  const [S, a, b] = wing(angle);
  const [T, c, d] = wing(angle - WEDGE);
  const points = [A, B, C, S, a, b, T, c, d];
  const m = [0, 1, 2].map((k) => points.reduce((s, p) => s + p[k], 0) / points.length) as unknown as Vec3;
  return {vertices: points.map((p) => sub(p, m)), faces: ORIENTED, edges: EDGES};
};

const crosses = (p: Vec3, q: Vec3, [a, b, c]: readonly Vec3[]) => {
  const [d, e, f] = [sub(q, p), sub(b, a), sub(c, a)];
  const h = cross(d, f);
  const m = dot(e, h);
  if (Math.abs(m) < 1e-9) return false;
  const s = sub(p, a);
  const u = dot(s, h) / m;
  const k = cross(s, e);
  const v = dot(d, k) / m;
  const w = dot(f, k) / m;
  return u > -1e-7 && v > -1e-7 && u + v < 1 + 1e-7 && w > -1e-7 && w < 1 + 1e-7;
};
/** 面どうしが、共有する辺や頂点のほかで交わらないか */
export const isEmbedded = ({vertices, faces, edges}: Polyhedron) =>
  edges.every(([p, q]) =>
    faces.every((f) => {
      if (f.includes(p) && f.includes(q)) return true;
      const [a, b] = [vertices[p], vertices[q]];
      const from = f.includes(p) ? plus(a, sub(b, a), 1e-3) : a;
      const to = f.includes(q) ? plus(b, sub(a, b), 1e-3) : b;
      return !crosses(from, to, f.map((v) => vertices[v]));
    }),
  );
