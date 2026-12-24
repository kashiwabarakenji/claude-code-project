import {cross, dot, sub} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';

const span = (values: number[]) => {
  const [a, b] = [Math.min(...values), Math.max(...values)];
  return Array.from({length: Math.floor(b + 1e-9) - Math.ceil(a - 1e-9) + 1}, (_, i) => Math.ceil(a - 1e-9) + i);
};

/** 原点を中心に n 倍した凸多面体に含まれる格子点。inner は内部、それ以外は表面 */
export const latticePoints = ({vertices, faces}: Pick<Polyhedron, 'vertices' | 'faces'>, n = 1): {point: Vec3; inner: boolean}[] => {
  const planes = faces.map((f) => {
    const [a, b, c] = f.map((i) => vertices[i]);
    const normal = cross(sub(b, a), sub(c, a));
    return {normal, d: dot(normal, a) * n};
  });
  const [xs, ys, zs] = [0, 1, 2].map((k) => span(vertices.map((v) => v[k] * n)));
  return xs.flatMap((x) => ys.flatMap((y) => zs.flatMap((z) => {
    const point: Vec3 = [x, y, z];
    const room = planes.map(({normal, d}) => d - dot(normal, point));
    return room.every((r) => r > -1e-9) ? [{point, inner: room.every((r) => r > 1e-9)}] : [];
  })));
};

/** リーブの四面体。r を大きくしても、格子点は 4 つの頂点だけ */
export const reeve = (r: number): Polyhedron => ({
  vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, r]],
  faces: [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]],
  edges: [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [2, 3]],
});

/** 1 辺 1 の立方体（頂点は 0 か 1） */
export const UNIT_CUBE: Polyhedron = {
  vertices: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
  faces: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]],
  edges: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]],
};

/** ピックの定理の例。内部の格子点を持つ多角形 */
export const POLYGON: readonly (readonly [number, number])[] = [[0, 1], [3, 0], [6, 2], [5, 5], [2, 4]];
export const polygonPoints = () => {
  const side = (x: number, y: number) =>
    POLYGON.map(([ax, ay], i) => {
      const [bx, by] = POLYGON[(i + 1) % POLYGON.length];
      return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    });
  const all = Array.from({length: 49}, (_, i) => [i % 7, Math.floor(i / 7)] as const);
  return {
    inner: all.filter(([x, y]) => side(x, y).every((s) => s > 0)),
    border: all.filter(([x, y]) => side(x, y).every((s) => s >= 0) && side(x, y).includes(0)),
  };
};
export const polygonArea = () =>
  POLYGON.reduce((s, [ax, ay], i) => {
    const [bx, by] = POLYGON[(i + 1) % POLYGON.length];
    return s + ax * by - bx * ay;
  }, 0) / 2;
