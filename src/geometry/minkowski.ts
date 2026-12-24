import {intersect, unit} from './halfspaces.ts';
import type {TaggedPolyhedron} from './halfspaces.ts';
import {cross, dot} from './polyhedra.ts';
import type {Vec3} from './polyhedra.ts';
import {volumeOf} from './tilings.ts';

/** 面の向き。どの向きにも偏らないように選んだ 8 本 */
export const NORMALS: readonly Vec3[] = ([
  [0.15, 1, 0.1], [1, 0.25, 0.3], [-0.35, 0.3, 1], [-1, 0.35, -0.2], [0.3, 0.15, -1], [-0.2, -1, -0.15], [0.75, -0.55, 0.8], [-0.7, -0.5, 0.55],
] as Vec3[]).map(unit);

/** 原点から各面までの距離 d で決まる凸多面体。tags が向きの番号 */
export const shapeOf = (d: readonly number[]): TaggedPolyhedron => intersect(NORMALS.map((n, tag) => ({n, d: d[tag], tag})));
export const areaVector = (points: readonly Vec3[]): Vec3 => {
  const s = points.reduce<Vec3>((t, p, i) => {
    const c = cross(p, points[(i + 1) % points.length]);
    return [t[0] + c[0] / 2, t[1] + c[1] / 2, t[2] + c[2] / 2];
  }, [0, 0, 0]);
  return s;
};
/** 向きごとの面積。面が無ければ 0 */
export const areasOf = (p: TaggedPolyhedron, count = NORMALS.length): number[] =>
  Array.from({length: count}, (_, i) => {
    const f = p.tags.indexOf(i);
    const v = f < 0 ? ([0, 0, 0] as Vec3) : areaVector(p.faces[f].map((k) => p.vertices[k]));
    return Math.sqrt(dot(v, v));
  });

/** 中心が原点に来るように d をずらす */
const centered = (d: readonly number[]) => {
  const p = shapeOf(d);
  const c = [0, 1, 2].map((i) => p.vertices.reduce((s, v) => s + v[i], 0) / p.vertices.length) as unknown as Vec3;
  return d.map((x, i) => x - dot(NORMALS[i], c));
};
export const GOAL_D: readonly number[] = centered([0.95, 1.05, 0.95, 1.0, 1.05, 0.9, 1.12, 1.12]);
export const GOAL: readonly number[] = areasOf(shapeOf(GOAL_D));

/** 面積の合わない面を少しずつ動かして、目標の面積に近づける。途中の d をすべて返す */
export const search = (start: readonly number[], steps = 400): number[][] => {
  const total = GOAL.reduce((s, a) => s + a, 0);
  const history = [centered(start)];
  for (let i = 0; i < steps; i++) {
    const d = history[history.length - 1];
    const area = areasOf(shapeOf(d));
    const scale = Math.sqrt(total / area.reduce((s, a) => s + a, 0));
    history.push(centered(d.map((x, k) => (x + 0.12 * (area[k] - GOAL[k] / scale ** 2)) * (1 + 0.5 * (scale - 1)))));
  }
  return history;
};
export const volume = (d: readonly number[]) => volumeOf(shapeOf(d));
