import {intersect, unit} from './halfspaces.ts';
import type {Plane, TaggedPolyhedron} from './halfspaces.ts';
import {areaVector} from './minkowski.ts';
import {CUBE, dot, sub} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';
import {TETRAHEDRON} from './platonic.ts';

const planesOf = (p: Polyhedron): Plane[] =>
  p.faces.map((f) => {
    const points = f.map((i) => p.vertices[i]);
    const n = unit(areaVector(points));
    return {n, d: dot(n, points[0]), tag: 0};
  });
/** 凸多面体を、平面 n·x = d で 2 つに切る。tag 1 が切り口 */
export const split = (p: Polyhedron, n: Vec3, d: number): [TaggedPolyhedron, TaggedPolyhedron] => {
  const u = unit(n);
  const k = d / Math.sqrt(dot(n, n));
  return [
    intersect([...planesOf(p), {n: u, d: k, tag: 1}]),
    intersect([...planesOf(p), {n: [-u[0], -u[1], -u[2]], d: -k, tag: 1}]),
  ];
};
export const CUBE_AND_TETRA = {cube: CUBE, tetra: TETRAHEDRON};

export type Ridge = {length: number; angle: number};
/** すべての辺の長さと二面角 */
export const ridges = ({vertices, faces, edges}: Polyhedron): Ridge[] =>
  edges.map(([a, b]) => {
    const [n, m] = faces.filter((f) => f.includes(a) && f.includes(b)).map((f) => {
      const [p, q, r] = f.map((i) => vertices[i]);
      const [u, v] = [sub(q, p), sub(r, p)];
      return unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
    });
    const d = sub(vertices[a], vertices[b]);
    return {length: Math.sqrt(dot(d, d)), angle: Math.PI - Math.acos(Math.max(-1, Math.min(1, dot(n, m))))};
  });

/** cos θ = 1/3 のときの cos nθ = 分子 / 3ⁿ。分子は 3 で割り切れない */
export const cosines = (count: number): {n: number; top: number; bottom: number}[] => {
  const tops = [1, 1];
  while (tops.length <= count) tops.push(2 * tops[tops.length - 1] - 9 * tops[tops.length - 2]);
  return Array.from({length: count}, (_, i) => ({n: i + 1, top: tops[i + 1], bottom: 3 ** (i + 1)}));
};

/* ---------- 平面：三角形 → 長方形 → 正方形 ---------- */

export type Flat = readonly [number, number];
/** もとの位置の多角形と、移し方（中心のまわりに turn ラジアン回して shift だけずらす） */
export type Move = {points: readonly Flat[]; pivot: Flat; turn: number; shift: Flat};
export const WIDTH = 3.2;
export const HEIGHT = 1.25;
export const SIDE = Math.sqrt(WIDTH * HEIGHT);
export const APEX = 1.25;
export const moved = ({points, pivot, turn, shift}: Move, t: number): Flat[] => {
  const [c, s] = [Math.cos(turn * t), Math.sin(turn * t)];
  return points.map(([x, y]) => [pivot[0] + (x - pivot[0]) * c - (y - pivot[1]) * s + shift[0] * t, pivot[1] + (x - pivot[0]) * s + (y - pivot[1]) * c + shift[1] * t]);
};
/** 底辺 WIDTH、高さ 2·HEIGHT の三角形を、同じ底辺で半分の高さの長方形に */
export const TO_RECTANGLE: readonly Move[] = [
  {points: [[0, 0], [WIDTH, 0], [(APEX + WIDTH) / 2, HEIGHT], [APEX / 2, HEIGHT]], pivot: [0, 0], turn: 0, shift: [0, 0]},
  {points: [[APEX / 2, HEIGHT], [APEX, HEIGHT], [APEX, 2 * HEIGHT]], pivot: [APEX / 2, HEIGHT], turn: Math.PI, shift: [0, 0]},
  {points: [[APEX, HEIGHT], [(APEX + WIDTH) / 2, HEIGHT], [APEX, 2 * HEIGHT]], pivot: [(APEX + WIDTH) / 2, HEIGHT], turn: -Math.PI, shift: [0, 0]},
];
/** その長方形を、同じ面積の正方形に。どの断片も平行移動だけ */
export const TO_SQUARE: readonly Move[] = [
  {points: [[0, 0], [SIDE, 0], [SIDE, SIDE - HEIGHT], [WIDTH - SIDE, HEIGHT], [0, HEIGHT]], pivot: [0, 0], turn: 0, shift: [0, 0]},
  {points: [[SIDE, 0], [WIDTH, 0], [SIDE, SIDE - HEIGHT]], pivot: [0, 0], turn: 0, shift: [-SIDE, HEIGHT]},
  {points: [[WIDTH - SIDE, HEIGHT], [WIDTH, 0], [WIDTH, HEIGHT]], pivot: [0, 0], turn: 0, shift: [SIDE - WIDTH, SIDE - HEIGHT]},
];
export const flatArea = (p: readonly Flat[]) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - y * p[(i + 1) % p.length][0], 0)) / 2;
