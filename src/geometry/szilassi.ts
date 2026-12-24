import {unit} from './halfspaces.ts';
import {cross, dot, edgesFromFaces, sub} from './polyhedra.ts';
import type {Face, Polyhedron, Vec3} from './polyhedra.ts';

/** シラッシの多面体の頂点 */
const VERTICES: readonly Vec3[] = [
  [12, 0, 12], [-12, 0, 12], [0, 12.6, -12], [0, -12.6, -12], [2, -5, -8], [-2, 5, -8], [3.75, 3.75, -3],
  [-3.75, -3.75, -3], [4.5, -2.5, 2], [-4.5, 2.5, 2], [7, 0, 2], [-7, 0, 2], [7, 2.5, 2], [-7, -2.5, 2],
];
const FACES: readonly Face[] = [[0, 1, 13, 8, 7, 4], [12, 9, 6, 5, 1, 0], [0, 4, 3, 2, 10, 12], [1, 5, 2, 3, 11, 13], [2, 5, 6, 7, 8, 10], [3, 4, 7, 6, 9, 11], [13, 11, 9, 12, 10, 8]];
export const SZILASSI: Polyhedron = {vertices: VERTICES, faces: FACES, edges: edgesFromFaces(VERTICES, FACES)};

/** 辺を共有する面の組 */
export const touching = ({faces, edges}: Polyhedron): Map<string, number> => {
  const pairs = new Map<string, number>();
  edges.forEach(([a, b], e) => {
    const on = faces.flatMap((f, i) => (f.some((v, k) => [v, f[(k + 1) % f.length]].every((x) => x === a || x === b)) ? [i] : []));
    pairs.set(on.join('-'), e);
  });
  return pairs;
};

/** へこみのある面を三角形に分ける（耳を切り落とす） */
export const triangulate = (points: readonly Vec3[]): [number, number, number][] => {
  const normal = points.reduce<Vec3>((s, p, i) => {
    const c = cross(p, points[(i + 1) % points.length]);
    return [s[0] + c[0], s[1] + c[1], s[2] + c[2]];
  }, [0, 0, 0]);
  const n = unit(normal);
  const turn = (a: number, b: number, c: number) => dot(cross(sub(points[b], points[a]), sub(points[c], points[b])), n);
  const rest = points.map((_, i) => i);
  const triangles: [number, number, number][] = [];
  while (rest.length > 3) {
    const k = rest.findIndex((b, i) => {
      const [a, c] = [rest[(i + rest.length - 1) % rest.length], rest[(i + 1) % rest.length]];
      if (turn(a, b, c) <= 1e-9) return false;
      return rest.every((p) => p === a || p === b || p === c || !(turn(a, b, p) >= -1e-9 && turn(b, c, p) >= -1e-9 && turn(c, a, p) >= -1e-9));
    });
    if (k < 0) throw new Error('三角形に分けられません');
    triangles.push([rest[(k + rest.length - 1) % rest.length], rest[k], rest[(k + 1) % rest.length]]);
    rest.splice(k, 1);
  }
  return [...triangles, rest as [number, number, number]];
};

/** 面が f 枚で、どの 2 枚も 1 本ずつ辺を共有するとき（各頂点に 3 枚）の数。g は穴の数 */
export const mutual = (f: number) => {
  const E = (f * (f - 1)) / 2;
  const V = (2 * E) / 3;
  return {V, E, g: 1 - (V - E + f) / 2};
};

/** トーラスを 7 色の六角形で塗る。斜交座標 (i, j) のマスの色 */
export const tileColor = (i: number, j: number) => (((i + 3 * j) % 7) + 7) % 7;
