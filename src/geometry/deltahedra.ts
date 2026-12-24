import {hull} from './hull.ts';
import {ICOSAHEDRON, TETRAHEDRON} from './platonic.ts';
import {OCTAHEDRON, sub, dot} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';

const ring = (n: number, y: number, turn = 0): Vec3[] =>
  Array.from({length: n}, (_, i): Vec3 => {
    const a = (2 * Math.PI * (i + turn)) / n;
    const r = 0.5 / Math.sin(Math.PI / n);
    return [r * Math.cos(a), y, r * Math.sin(a)];
  });
/** 辺の長さを 1、頂点の平均を原点にそろえる */
const normalized = (p: Polyhedron): Polyhedron => {
  const [a, b] = p.edges[0].map((i) => p.vertices[i]);
  const l = Math.sqrt(dot(sub(a, b), sub(a, b)));
  const c = [0, 1, 2].map((i) => p.vertices.reduce((s, v) => s + v[i], 0) / p.vertices.length);
  return {...p, vertices: p.vertices.map((v): Vec3 => [(v[0] - c[0]) / l, (v[1] - c[1]) / l, (v[2] - c[2]) / l])};
};
const bipyramid = (n: number) => {
  const h = Math.sqrt(1 - 0.25 / Math.sin(Math.PI / n) ** 2);
  return hull([[0, h, 0], ...ring(n, 0), [0, -h, 0]]);
};

const snubDisphenoid = () => {
  // 2q³ + 11q² + 4q − 1 = 0 の正の解
  let q = 0.169;
  for (let i = 0; i < 20; i++) q -= (2 * q ** 3 + 11 * q ** 2 + 4 * q - 1) / (6 * q ** 2 + 22 * q + 4);
  const r = Math.sqrt(q);
  const s = Math.sqrt((1 - q) / (2 * q));
  const t = 2 * r * s;
  return hull([[t, r, 0], [-t, r, 0], [0, -r, t], [0, -r, -t], [1, -s, 0], [-1, -s, 0], [0, s, 1], [0, s, -1]]);
};
const augmentedPrism = () => {
  const reach = 0.5 / Math.sqrt(3) + Math.SQRT1_2;
  const caps = Array.from({length: 3}, (_, i): Vec3 => {
    const a = (2 * Math.PI * (i + 0.5)) / 3;
    return [reach * Math.cos(a), 0, reach * Math.sin(a)];
  });
  return hull([...ring(3, 0.5), ...ring(3, -0.5), ...caps]);
};
/** 頂点の順：上の頂点、上の輪 4 個、下の輪 4 個、下の頂点 */
const antiprismCapped = () => {
  const h = 2 ** -0.25 / 2;
  return hull([[0, h + Math.SQRT1_2, 0], ...ring(4, h), ...ring(4, -h, 0.5), [0, -h - Math.SQRT1_2, 0]]);
};

export const DELTAHEDRA: readonly {faces: number; name: string; solid: Polyhedron}[] = [
  {faces: 4, name: '正四面体', solid: TETRAHEDRON},
  {faces: 6, name: '双三角すい', solid: bipyramid(3)},
  {faces: 8, name: '正八面体', solid: OCTAHEDRON},
  {faces: 10, name: '双五角すい', solid: bipyramid(5)},
  {faces: 12, name: '変形双五角すい', solid: snubDisphenoid()},
  {faces: 14, name: '三角柱 + 四角すい 3 個', solid: augmentedPrism()},
  {faces: 16, name: 'ねじれ四角柱 + 四角すい 2 個', solid: antiprismCapped()},
  {faces: 20, name: '正二十面体', solid: ICOSAHEDRON},
].map((d) => ({...d, solid: normalized(d.solid)}));

export const degrees = ({vertices, edges}: Polyhedron) => vertices.map((_, i) => edges.filter((e) => e.includes(i)).length);
/** 3, 4, 5 本の頂点の数で、3v₃ + 2v₄ + v₅ = 12 と V = F/2 + 2 を満たすもの */
export const degreeCounts = (faces: number): [number, number, number][] => {
  const V = faces / 2 + 2;
  const found: [number, number, number][] = [];
  for (let a = 0; a <= 4; a++) for (let b = 0; b <= 6; b++) {
    const c = 12 - 3 * a - 2 * b;
    if (c >= 0 && a + b + c === V) found.push([a, b, c]);
  }
  return found;
};
