import {ICOSAHEDRON} from './platonic.ts';
import type {Vec3} from './polyhedra.ts';

/** 直交する 3 枚の 2 × 2x 長方形の 12 個の角。x = φ のとき正二十面体の頂点（ICOSAHEDRON と同じ順） */
export const rectangleCorners = (x: number): Vec3[] =>
  [1, -1].flatMap((s) => [x, -x].flatMap((t): Vec3[] => [[0, s, t], [s, t, 0], [t, 0, s]]));

/** 3 枚の長方形の頂点番号（周の順） */
export const RECTANGLES = [0, 1, 2].map((k) => [k, k + 3, k + 9, k + 6]);

/** 長方形の短い辺になっている 6 本。残りの 24 本は長方形どうしを結ぶ */
export const isShortSide = ([a, b]: readonly [number, number]) => a % 3 === b % 3;

/** 短い辺でない方の三角形の辺の長さ: √(1 + (x − 1)² + x²) */
export const crossLength = (x: number) => Math.sqrt(1 + (x - 1) ** 2 + x ** 2);

/** 頂点 v に隣り合う 5 頂点を、周の順に並べたもの */
export const linkOf = (v: number): number[] => {
  const around = ICOSAHEDRON.faces.filter((f) => f.includes(v)).map((f) => f.filter((i) => i !== v));
  const ring = [around[0][0]];
  while (ring.length < 5) {
    const last = ring[ring.length - 1];
    ring.push(around.filter((e) => e.includes(last)).map((e) => e.find((i) => i !== last)!).find((i) => !ring.includes(i))!);
  }
  return ring;
};
