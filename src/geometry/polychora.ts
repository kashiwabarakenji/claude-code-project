import type {Vec3} from './polyhedra.ts';

export type Vec4 = readonly [number, number, number, number];
export type Polychoron = {name: string; cells: number; cell: string; vertices: readonly Vec4[]; edges: readonly (readonly [number, number])[]};

export const dot4 = (a: Vec4, b: Vec4) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
const unit4 = (v: Vec4): Vec4 => {
  const l = Math.sqrt(dot4(v, v));
  return [v[0] / l, v[1] / l, v[2] / l, v[3] / l];
};
const gap = (a: Vec4, b: Vec4) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2;

/** 最も近い頂点どうしを結ぶ */
const edgesOf = (vertices: readonly Vec4[]) => {
  let min = Infinity;
  for (let i = 1; i < vertices.length; i++) min = Math.min(min, gap(vertices[0], vertices[i]));
  const edges: [number, number][] = [];
  vertices.forEach((a, i) => {
    for (let j = i + 1; j < vertices.length; j++) if (gap(a, vertices[j]) < min + 1e-6) edges.push([i, j]);
  });
  return edges;
};
const make = (name: string, cells: number, cell: string, points: readonly Vec4[]): Polychoron => {
  const vertices = points.map(unit4);
  return {name, cells, cell, vertices, edges: edgesOf(vertices)};
};

const signs = (n: number): number[][] => (n === 0 ? [[]] : signs(n - 1).flatMap((s) => [[...s, 1], [...s, -1]]));
const PHI = (1 + Math.sqrt(5)) / 2;
const AXES = [0, 1, 2, 3].flatMap((i) => [1, -1].map((s) => [0, 1, 2, 3].map((k) => (k === i ? s : 0)) as unknown as Vec4));
const CORNERS = signs(4) as unknown as Vec4[];

const PERMUTATIONS = (() => {
  const all: number[][] = [];
  const grow = (p: number[]) => {
    if (p.length === 4) all.push(p);
    else [0, 1, 2, 3].filter((k) => !p.includes(k)).forEach((k) => grow([...p, k]));
  };
  grow([]);
  return all;
})();
const isEven = (p: number[]) => p.flatMap((a, i) => p.slice(i + 1).filter((b) => b < a)).length % 2 === 0;

const SIMPLEX = [[1, 1, 1, -1 / Math.sqrt(5)], [1, -1, -1, -1 / Math.sqrt(5)], [-1, 1, -1, -1 / Math.sqrt(5)], [-1, -1, 1, -1 / Math.sqrt(5)], [0, 0, 0, 4 / Math.sqrt(5)]] as unknown as Vec4[];
const C24 = [0, 1, 2, 3].flatMap((i) =>
  [0, 1, 2, 3].filter((j) => j > i).flatMap((j) => signs(2).map(([s, t]) => [0, 1, 2, 3].map((k) => (k === i ? s : k === j ? t : 0)) as unknown as Vec4)),
);
const C600 = [
  ...AXES,
  ...CORNERS.map((v) => v.map((x) => x / 2) as unknown as Vec4),
  ...PERMUTATIONS.filter(isEven).flatMap((p) =>
    signs(3).map(([a, b, c]) => {
      const base = [(a * PHI) / 2, b / 2, c / (2 * PHI), 0];
      return [0, 1, 2, 3].map((k) => base[p[k]]) as unknown as Vec4;
    }),
  ),
];

/** 正六百胞体の胞（互いに隣り合う 4 頂点）の中心が、正百二十胞体の頂点になる */
const cellCenters = ({vertices, edges}: Polychoron): Vec4[] => {
  const next = vertices.map(() => new Set<number>());
  edges.forEach(([a, b]) => {
    next[a].add(b);
    next[b].add(a);
  });
  return edges.flatMap(([a, b]) => {
    const both = [...next[a]].filter((c) => c > b && next[b].has(c));
    return both.flatMap((c) =>
      both.filter((d) => d > c && next[c].has(d)).map((d) => [0, 1, 2, 3].map((k) => vertices[a][k] + vertices[b][k] + vertices[c][k] + vertices[d][k]) as unknown as Vec4),
    );
  });
};
const HEXACOSI = make('正六百胞体', 600, '正四面体', C600);

export const POLYCHORA: readonly Polychoron[] = [
  make('正五胞体', 5, '正四面体', SIMPLEX),
  make('正八胞体', 8, '立方体', CORNERS),
  make('正十六胞体', 16, '正四面体', AXES),
  make('正二十四胞体', 24, '正八面体', C24),
  make('正百二十胞体', 120, '正十二面体', cellCenters(HEXACOSI)),
  HEXACOSI,
];

/** 4 次元での回転。平面 (i, j) の中で回す */
export const rotate4 = (v: Vec4, i: number, j: number, angle: number): Vec4 => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return v.map((x, k) => (k === i ? v[i] * c - v[j] * s : k === j ? v[i] * s + v[j] * c : x)) as unknown as Vec4;
};
/** 4 番目の座標が大きい点ほど大きく見える透視投影（影） */
export const shadow = (v: Vec4, distance = 2.4): Vec3 => {
  const k = distance / (distance - v[3]);
  return [v[0] * k, v[1] * k, v[2] * k];
};

/** 1 辺 2 の超立方体を x+y+z+w = s で切った断面の頂点。座標は断面の中の直交座標で表す */
export const slice = (s: number): Vec3[] => {
  const e = [[0.5, 0.5, -0.5, -0.5], [0.5, -0.5, 0.5, -0.5], [0.5, -0.5, -0.5, 0.5]] as unknown as Vec4[];
  const points: Vec3[] = [];
  const add = (v: Vec4) => {
    const p: Vec3 = [dot4(v, e[0]), dot4(v, e[1]), dot4(v, e[2])];
    if (!points.some((q) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) + Math.abs(q[2] - p[2]) < 1e-6)) points.push(p);
  };
  for (const v of CORNERS) {
    const sum = v[0] + v[1] + v[2] + v[3];
    if (Math.abs(sum - s) < 1e-9) add(v);
    [0, 1, 2, 3].forEach((k) => {
      if (v[k] === -1 && sum < s - 1e-9 && sum + 2 > s + 1e-9) add(v.map((x, i) => (i === k ? x + s - sum : x)) as unknown as Vec4);
    });
  }
  return points;
};
