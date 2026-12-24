import {intersect, truncate, unit} from './halfspaces.ts';
import {ICOSAHEDRON} from './platonic.ts';
import {dot} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';
import {geodesic} from './surfaces.ts';

/** 球面上の点で球に接する平面で囲んだ立体。点が三角形に並んでいれば、各頂点に 3 枚の面が集まる */
const tangentSolid = (points: readonly Vec3[]): Polyhedron => intersect(points.map((p) => ({n: unit(p), d: 1, tag: 0})));

/** 切頂二十面体（サッカーボール、C60） */
export const SOCCER: Polyhedron = truncate(ICOSAHEDRON, 1 / 3);

/** 五角形と六角形だけでできた立体。六角形は 0, 20, 30, 80 枚 */
export const FAMILY: readonly {name: string; solid: Polyhedron}[] = [
  {name: 'C20', solid: tangentSolid(ICOSAHEDRON.vertices)},
  {name: 'C60', solid: SOCCER},
  {name: 'C80', solid: tangentSolid(geodesic(2).vertices)},
  {name: 'C180', solid: tangentSolid(geodesic(3).vertices)},
];
export const countSides = (p: Polyhedron, n: number) => p.faces.filter((f) => f.length === n).length;
export const meanRadius = (p: Polyhedron) => p.vertices.reduce((s, v) => s + Math.sqrt(dot(v, v)), 0) / p.vertices.length;
