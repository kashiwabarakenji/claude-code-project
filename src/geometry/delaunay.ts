import {cross, dot, sub} from './polyhedra.ts';
import type {Vec3} from './polyhedra.ts';

export type Point = readonly [number, number];
export type Triangle = readonly [number, number, number];

/** 平面に散らばる点（中心付近が原点） */
export const POINTS: readonly Point[] = [
  [-1.02, -0.58], [-0.38, -0.92], [0.42, -0.86], [1.0, -0.42], [1.05, 0.36], [0.5, 0.9], [-0.28, 0.98], [-0.95, 0.52],
  [-0.46, -0.24], [0.3, -0.3], [0.44, 0.3], [-0.24, 0.36],
];
/** 放物面 z = x² + y² の上に持ち上げる */
export const lift = ([x, y]: Point): Vec3 => [x, y, x * x + y * y];

const orient = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const all = <T,>(n: number, f: (t: Triangle) => T | null): T[] => {
  const out: T[] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const r = f([i, j, k]);
    if (r !== null) out.push(r);
  }
  return out;
};
const ccw = (p: readonly Point[], [a, b, c]: Triangle): Triangle => (orient(p[a], p[b], p[c]) > 0 ? [a, b, c] : [a, c, b]);

export const circumcircle = ([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point): {center: Point; radius: number} => {
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  const [a, b, c] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
  const center: Point = [(a * (by - cy) + b * (cy - ay) + c * (ay - by)) / d, (a * (cx - bx) + b * (ax - cx) + c * (bx - ax)) / d];
  return {center, radius: Math.hypot(center[0] - ax, center[1] - ay)};
};

/** 持ち上げた点の凸包のうち、下を向いた面 */
export const lowerHull = (points: readonly Point[]): Triangle[] =>
  all(points.length, (t) => {
    const [a, b, c] = ccw(points, t);
    const [p, q, r] = [a, b, c].map((i) => lift(points[i]));
    const n = cross(sub(q, p), sub(r, p));
    return points.every((s) => dot(n, sub(lift(s), p)) > -1e-9) ? [a, b, c] as Triangle : null;
  });
/** 外接円の中に他の点が無い三角形 */
export const emptyCircles = (points: readonly Point[]): Triangle[] =>
  all(points.length, (t) => {
    const {center, radius} = circumcircle(points[t[0]], points[t[1]], points[t[2]]);
    return points.every((s) => Math.hypot(s[0] - center[0], s[1] - center[1]) > radius - 1e-9) ? ccw(points, t) : null;
  });

export const edgesOfTriangles = (triangles: readonly Triangle[]): [number, number][] => {
  const seen = new Map<string, [number, number]>();
  triangles.forEach((t) => t.forEach((a, i) => {
    const b = t[(i + 1) % 3];
    seen.set(`${Math.min(a, b)}-${Math.max(a, b)}`, [Math.min(a, b), Math.max(a, b)]);
  }));
  return [...seen.values()];
};
export const smallestAngle = (points: readonly Point[], triangles: readonly Triangle[]) =>
  Math.min(...triangles.flatMap((t) => t.map((a, i) => {
    const [p, q, r] = [points[a], points[t[(i + 1) % 3]], points[t[(i + 2) % 3]]];
    const [u, v] = [[q[0] - p[0], q[1] - p[1]], [r[0] - p[0], r[1] - p[1]]];
    return Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1])));
  })));

/** 対角線の入れ替えだけで作った、細長い三角形の多い分け方。flips はドロネー分割へ戻す順の途中経過 */
export const flipPath = (points: readonly Point[], start: readonly Triangle[]): Triangle[][] => {
  const path = [start.map((t) => ccw(points, t))];
  for (;;) {
    const now = path[path.length - 1];
    const next = (() => {
      for (const [a, b] of edgesOfTriangles(now)) {
        const sides = now.filter((t) => t.includes(a) && t.includes(b));
        if (sides.length < 2) continue;
        const [c, d] = sides.map((t) => t.find((v) => v !== a && v !== b)!);
        const {center, radius} = circumcircle(points[a], points[b], points[c]);
        if (Math.hypot(points[d][0] - center[0], points[d][1] - center[1]) < radius - 1e-9)
          return [...now.filter((t) => !sides.includes(t)), ccw(points, [c, d, a]), ccw(points, [c, d, b])];
      }
      return null;
    })();
    if (!next) return path;
    path.push(next);
  }
};
/** 1 点ずつ左から足してつないだ、ただの三角形分割 */
export const sweepTriangulation = (points: readonly Point[]): Triangle[] => {
  const order = points.map((_, i) => i).sort((a, b) => points[a][0] - points[b][0]);
  let rim = [...ccw(points, [order[0], order[1], order[2]])];
  const triangles: Triangle[] = [ccw(points, [order[0], order[1], order[2]])];
  for (const v of order.slice(3)) {
    const visible = rim.map((a, i) => orient(points[a], points[rim[(i + 1) % rim.length]], points[v]) < 0);
    const first = visible.findIndex((s, i) => s && !visible[(i + rim.length - 1) % rim.length]);
    const count = visible.filter(Boolean).length;
    for (let i = 0; i < count; i++) triangles.push(ccw(points, [rim[(first + i) % rim.length], rim[(first + i + 1) % rim.length], v]));
    rim = [v, ...Array.from({length: rim.length - count + 1}, (_, i) => rim[(first + count + i) % rim.length])];
  }
  return triangles;
};
