import {CUBE, OCTAHEDRON, centroid, cross, dot, dualOf, edgesFromFaces, sub} from './polyhedra.ts';
import type {Face, Polyhedron, Vec3} from './polyhedra.ts';

/** 黄金比 φ = (1 + √5) / 2 */
export const PHI = (1 + Math.sqrt(5)) / 2;

/** 原点中心の凸多面体の三角形を、外側から見て反時計回りに揃える */
const outward = (vertices: readonly Vec3[], [a, b, c]: readonly [number, number, number]): Face => {
  const [A, B, C] = [vertices[a], vertices[b], vertices[c]];
  return dot(cross(sub(B, A), sub(C, A)), centroid([A, B, C])) > 0 ? [a, b, c] : [a, c, b];
};

/** 互いに距離 √edgeSquared にある 3 頂点の組をすべて面とする（面が正三角形の立体用） */
const deltahedron = (vertices: readonly Vec3[], edgeSquared: number): Polyhedron => {
  const near = (i: number, j: number) => {
    const d = sub(vertices[i], vertices[j]);
    return Math.abs(dot(d, d) - edgeSquared) < 1e-9;
  };
  const faces: Face[] = [];
  for (let i = 0; i < vertices.length; i++)
    for (let j = i + 1; j < vertices.length; j++)
      for (let k = j + 1; k < vertices.length; k++)
        if (near(i, j) && near(j, k) && near(i, k)) faces.push(outward(vertices, [i, j, k]));
  return {vertices, faces, edges: edgesFromFaces(vertices, faces)};
};

/** 立方体の頂点を 1 つおきに選んだもの。辺の長さは 2√2 */
export const TETRAHEDRON = deltahedron([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], 8);

/** (0, ±1, ±φ) とその巡回置換。辺の長さは 2 */
export const ICOSAHEDRON = deltahedron(
  [1, -1].flatMap((s) =>
    [PHI, -PHI].flatMap((t): Vec3[] => [[0, s, t], [s, t, 0], [t, 0, s]]),
  ),
  4,
);

/** 正二十面体の双対 */
export const DODECAHEDRON = dualOf(ICOSAHEDRON);

export type Regular = {name: string; p: number; q: number; solid: Polyhedron};

export const PLATONIC: readonly Regular[] = [
  {name: '正四面体', p: 3, q: 3, solid: TETRAHEDRON},
  {name: '立方体', p: 4, q: 3, solid: CUBE},
  {name: '正八面体', p: 3, q: 4, solid: OCTAHEDRON},
  {name: '正十二面体', p: 5, q: 3, solid: DODECAHEDRON},
  {name: '正二十面体', p: 3, q: 5, solid: ICOSAHEDRON},
];

const norm = (v: Vec3) => Math.sqrt(dot(v, v));
export const circumradius = (s: Polyhedron) => norm(s.vertices[0]);
export const edgeLength = (s: Polyhedron) => norm(sub(s.vertices[s.edges[0][0]], s.vertices[s.edges[0][1]]));
