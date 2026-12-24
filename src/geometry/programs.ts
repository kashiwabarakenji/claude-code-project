import {neighbors} from './combinatorics.ts';
import {intersect, unit} from './halfspaces.ts';
import {dot} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';

/** 条件 n·x ≤ d */
export type Constraint = {n: Vec3; d: number};
const length = (v: Vec3) => Math.sqrt(dot(v, v));
const region = (constraints: readonly Constraint[]): Polyhedron => intersect(constraints.map(({n, d}) => ({n: unit(n), d: d / length(n), tag: 0})));

/** 3 つの品物の量 x, y, z ≥ 0 と、材料・時間などの限り */
export const POSITIVE: readonly Constraint[] = [{n: [-1, 0, 0], d: 0}, {n: [0, -1, 0], d: 0}, {n: [0, 0, -1], d: 0}];
export const LIMITS: readonly Constraint[] = [
  {n: [1, 0, 0], d: 4},
  {n: [0, 0, 1], d: 4},
  {n: [1, 2, 0], d: 8},
  {n: [0, 1, 1], d: 5},
  {n: [1, 1, 1], d: 8},
];
export const PROFIT: Vec3 = [3, 5, 4];
export const feasible = (limits: number) => region([...POSITIVE, ...LIMITS.slice(0, limits), {n: [1, 0, 0], d: 6}, {n: [0, 1, 0], d: 6}, {n: [0, 0, 1], d: 6}]);
export const PLAN = feasible(LIMITS.length);

/** 出発点から、利益が最も増える隣の頂点へ進み続ける */
export const climb = (p: Polyhedron, goal: Vec3, start: number): number[] => {
  const next = neighbors(p);
  const value = (i: number) => dot(goal, p.vertices[i]);
  const path = [start];
  for (;;) {
    const here = path[path.length - 1];
    const best = [...next[here]].sort((a, b) => value(b) - value(a))[0];
    if (value(best) <= value(here) + 1e-9) return path;
    path.push(best);
  }
};

/** クレーとミンティの、ゆがんだ立方体。ε ≤ x₁ ≤ 1, εx₁ ≤ x₂ ≤ 1−εx₁, … で、最後の座標を大きくする */
const EPS = 0.22;
export const KLEE_MINTY: Polyhedron = region([
  {n: [-1, 0, 0], d: 0}, {n: [1, 0, 0], d: 1},
  {n: [EPS, -1, 0], d: 0}, {n: [EPS, 1, 0], d: 1},
  {n: [0, EPS, -1], d: 0}, {n: [0, EPS, 1], d: 1},
]);
/** 高さ（最後の座標）が増える辺だけをたどって、8 つの頂点をすべて通る道 */
export const DETOUR: number[] = (() => {
  const next = neighbors(KLEE_MINTY);
  const height = (i: number) => KLEE_MINTY.vertices[i][2];
  let best: number[] = [];
  const walk = (path: number[]) => {
    if (path.length > best.length) best = path;
    next[path[path.length - 1]].filter((v) => height(v) > height(path[path.length - 1]) + 1e-9).forEach((v) => walk([...path, v]));
  };
  KLEE_MINTY.vertices.forEach((_, i) => walk([i]));
  return best;
})();
