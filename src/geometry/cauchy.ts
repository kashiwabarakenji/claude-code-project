import {CUBE} from './polyhedra.ts';
import type {Edge, Face, Vec3} from './polyhedra.ts';
import {edgesOf} from './surfaces.ts';

/** 立方体の上面（頂点 0〜3）を外し、真上の点から底面へ投影した平面図（シュレーゲル図） */
const EYE = 3;
export const FLAT: readonly Vec3[] = CUBE.vertices.map(([x, y, z]) => {
  const k = (EYE + 1) / (EYE - y);
  return [x * k, 0, z * k];
});

export const OPEN_FACES: readonly Face[] = CUBE.faces.slice(1);

/** 四角形 5 枚を対角線で分けた三角形 10 枚。quad は元の面の番号 */
export const TRIANGLES: readonly {face: Face; quad: number}[] = OPEN_FACES.flatMap(([a, b, c, d], quad) => [
  {face: [a, b, c], quad},
  {face: [a, c, d], quad},
]);
export const DIAGONALS: readonly Edge[] = OPEN_FACES.map(([a, , c]) => [a, c]);

export type Counts = {V: number; E: number; F: number};
export const countOf = (faces: readonly Face[]): Counts => ({
  V: new Set(faces.flat()).size,
  E: edgesOf(faces).length,
  F: faces.length,
});

/** 残りが常に穴のない 1 枚の円板になるように、外側から取り除く順番 */
export const REMOVAL: readonly number[] = (() => {
  const order: number[] = [];
  let rest = TRIANGLES.map((_, i) => i);
  const uses = (ids: number[], a: number, b: number) =>
    ids.filter((i) => TRIANGLES[i].face.includes(a) && TRIANGLES[i].face.includes(b)).length;
  while (rest.length > 1) {
    const next = rest.find((i) => {
      const [a, b, c] = TRIANGLES[i].face;
      const sides = [[a, b, c], [b, c, a], [c, a, b]];
      const boundary = sides.filter(([p, q]) => uses(rest, p, q) === 1);
      const onBoundary = (v: number) =>
        rest.some((j) => TRIANGLES[j].face.includes(v) &&
          TRIANGLES[j].face.some((w) => w !== v && uses(rest, v, w) === 1));
      if (boundary.length === 1) return !onBoundary(boundary[0][2]);
      if (boundary.length === 2) {
        const tip = [a, b, c].find((v) => boundary.every(([p, q]) => p === v || q === v))!;
        return rest.filter((j) => TRIANGLES[j].face.includes(tip)).length === 1;
      }
      return false;
    });
    if (next === undefined) throw new Error('取り除ける三角形がありません');
    order.push(next);
    rest = rest.filter((i) => i !== next);
  }
  return order;
})();

/** 立方体の辺を、頂点をつなぐ木 (V − 1 本) と、面をつなぐ木 (F − 1 本) に分ける */
export const TREE_COTREE = (() => {
  const connect = (count: number) => {
    const group = Array.from({length: count}, (_, i) => i);
    const find = (i: number): number => (group[i] === i ? i : find(group[i]));
    return (a: number, b: number) => {
      const [x, y] = [find(a), find(b)];
      group[x] = y;
      return x !== y;
    };
  };
  const joinVertices = connect(CUBE.vertices.length);
  // 見やすいように、縦の辺・上の辺・下の辺が混ざる順で選ぶ
  const priority = [4, 0, 6, 9, 2, 11, 7, 1, 5, 8, 3, 10];
  const tree = priority.filter((e) => joinVertices(...(CUBE.edges[e] as [number, number])));
  const cotree = priority.filter((e) => !tree.includes(e));
  return {tree, cotree};
})();

/** 辺 e の両側の面 */
export const sidesOf = (e: number): [number, number] => {
  const [a, b] = CUBE.edges[e];
  const [f, g] = CUBE.faces.flatMap((face, i) => (face.includes(a) && face.includes(b) ? [i] : []));
  return [f, g];
};
