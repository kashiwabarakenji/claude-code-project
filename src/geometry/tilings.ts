import {CUBE_STOPS, truncate, unit} from './halfspaces.ts';
import {CUBE, cross, dot, faceCenter, sub} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';

/** 辺ごとの、立体の内側で測った二面角（ラジアン） */
export const dihedralAngles = (p: Polyhedron): number[] =>
  p.edges.map(([a, b]) => {
    const normals = p.faces.flatMap((f, i) => (f.includes(a) && f.includes(b) ? [unit(cross(sub(p.vertices[f[1]], p.vertices[f[0]]), sub(p.vertices[f[2]], p.vertices[f[1]]))) as Vec3] : [])).slice(0, 2);
    return Math.PI - Math.acos(Math.max(-1, Math.min(1, dot(normals[0], normals[1]))));
  });

export const volumeOf = (p: Polyhedron) =>
  p.faces.reduce((s, f) => s + f.slice(2).reduce((t, _, i) => t + dot(p.vertices[f[0]], cross(p.vertices[f[i + 1]], p.vertices[f[i + 2]])), 0), 0) / 6;

const scaled = (p: Polyhedron, k: number): Polyhedron => ({...p, vertices: p.vertices.map(([x, y, z]) => [x * k, y * k, z * k])});
/** 頂点が (0, ±1, ±2) の並べ替えになる大きさの切頂八面体 */
export const TRUNCATED_OCTAHEDRON = (() => {
  const t = truncate(CUBE, CUBE_STOPS.truncatedOctahedron);
  return scaled(t, Math.sqrt(5) / Math.sqrt(dot(t.vertices[0], t.vertices[0])));
})();

const range = (n: number) => Array.from({length: 2 * n + 1}, (_, i) => i - n);
const grid = (n: number, keep: (x: number, y: number, z: number) => boolean): Vec3[] =>
  range(n).flatMap((x) => range(n).flatMap((y) => range(n).flatMap((z): Vec3[] => (keep(x, y, z) ? [[2 * x, 2 * y, 2 * z]] : []))));
const byDistance = (a: Vec3, b: Vec3) => dot(a, a) - dot(b, b);
/** 切頂八面体の置き場所：体心立方格子。座標の偶奇がそろう点 */
export const BODY_CENTERED = grid(3, (x, y, z) => (x - y) % 2 === 0 && (y - z) % 2 === 0).sort(byDistance);
/** 菱形十二面体の置き場所：面心立方格子。座標の和が偶数の点 */
export const FACE_CENTERED = grid(3, (x, y, z) => (x + y + z) % 2 === 0).sort(byDistance);

/** 1 辺 2 の立方体を、中心を頂点とする 6 つの四角すいに割る。底面は面 i */
export const PYRAMIDS = CUBE.faces.map((f, i) => ({base: f.map((v) => CUBE.vertices[v]), normal: faceCenter(CUBE, i)}));
