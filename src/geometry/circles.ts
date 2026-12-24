import {unit} from './halfspaces.ts';
import {cross, dot} from './polyhedra.ts';
import type {Vec3} from './polyhedra.ts';

/**
 * 大円の配置。normals[i] が大円 i の面の法線。どの 3 本も 1 点で交わらないものとする。
 * 頂点は交点 ±(nᵢ × nⱼ)、辺は交点の間の弧
 */
export type Arrangement = {
  normals: readonly Vec3[];
  vertices: readonly {at: Vec3; circles: readonly [number, number]}[];
  edges: readonly {ends: readonly [number, number]; circle: number}[];
};

export const arrange = (raw: readonly Vec3[]): Arrangement => {
  const normals = raw.map(unit);
  const vertices = normals.flatMap((n, i) => normals.slice(i + 1).flatMap((m, k) => {
    const p = unit(cross(n, m));
    return [p, [-p[0], -p[1], -p[2]] as Vec3].map((at) => ({at, circles: [i, i + 1 + k] as const}));
  }));
  const edges = normals.flatMap((n, circle) => {
    const [u, w] = frame(n);
    const on = vertices.flatMap((v, i) => (v.circles.includes(circle) ? [i] : []));
    on.sort((a, b) => Math.atan2(dot(vertices[a].at, w), dot(vertices[a].at, u)) - Math.atan2(dot(vertices[b].at, w), dot(vertices[b].at, u)));
    return on.map((v, k) => ({ends: [v, on[(k + 1) % on.length]] as const, circle}));
  });
  return {normals, vertices, edges};
};

/** 法線 n の大円を張る、直交する 2 つの向き */
export const frame = (n: Vec3): [Vec3, Vec3] => {
  const u = unit(cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
  return [u, cross(n, u)];
};
/** 大円の上の点。t は 0〜1 で 1 周 */
export const onCircle = (n: Vec3, t: number): Vec3 => {
  const [u, w] = frame(unit(n));
  const [c, s] = [Math.cos(2 * Math.PI * t), Math.sin(2 * Math.PI * t)];
  return [0, 1, 2].map((i) => u[i] * c + w[i] * s) as unknown as Vec3;
};

type Graph = {count: number; edges: readonly (readonly [number, number])[]};
export const graphOf = ({vertices, edges}: Arrangement): Graph => ({count: vertices.length, edges: edges.map((e) => e.ends)});
export const adjacency = ({count, edges}: Graph): number[][] => {
  const next: Set<number>[] = Array.from({length: count}, () => new Set());
  edges.forEach(([a, b]) => {
    next[a].add(b);
    next[b].add(a);
  });
  return next.map((s) => [...s]);
};

/** 隣どうしが違う色になる塗り方（0〜colors−1）。無ければ null。残りの色が少ない頂点から決める */
export const paint = (graph: Graph, colors = 3): number[] | null => {
  const next = adjacency(graph);
  const color = Array<number>(graph.count).fill(-1);
  const free = (v: number) => Array.from({length: colors}, (_, c) => c).filter((c) => next[v].every((w) => color[w] !== c));
  const go = (left: number, used: number): boolean => {
    if (left === 0) return true;
    let best = -1;
    let options: number[] = [];
    for (let v = 0; v < graph.count; v++) {
      if (color[v] >= 0) continue;
      const f = free(v);
      if (best < 0 || f.length < options.length || (f.length === options.length && next[v].length > next[best].length)) [best, options] = [v, f];
      if (f.length === 0) return false;
    }
    for (const c of options.filter((x) => x <= used)) {
      color[best] = c;
      if (go(left - 1, Math.max(used, c + 1))) return true;
    }
    color[best] = -1;
    return false;
  };
  return go(graph.count, 0) ? color : null;
};
/** order の順に、使える一番小さい番号の色で塗る。行き詰まったらそこで止まる */
export const greedy = (graph: Graph, order: readonly number[], colors = 3): {color: number[]; stuck: number | null} => {
  const next = adjacency(graph);
  const color = Array<number>(graph.count).fill(-1);
  for (const v of order) {
    const c = Array.from({length: colors}, (_, i) => i).find((i) => next[v].every((w) => color[w] !== i));
    if (c === undefined) return {color, stuck: v};
    color[v] = c;
  }
  return {color, stuck: null};
};

/** 球面が大円で分けられた面。頂点番号の輪 */
export const regions = ({vertices, edges}: Arrangement): number[][] => {
  const out: {to: number; angle: number}[][] = vertices.map(() => []);
  const [bases] = [vertices.map((v) => frame(v.at))];
  edges.forEach(({ends: [a, b]}) => {
    for (const [p, q] of [[a, b], [b, a]]) {
      const [u, w] = bases[p];
      out[p].push({to: q, angle: Math.atan2(dot(vertices[q].at, w), dot(vertices[q].at, u))});
    }
  });
  out.forEach((list) => list.sort((x, y) => x.angle - y.angle));
  const seen = new Set<string>();
  const faces: number[][] = [];
  out.forEach((list, start) => list.forEach(({to}) => {
    if (seen.has(`${start}-${to}`)) return;
    const face: number[] = [];
    let [a, b] = [start, to];
    while (!seen.has(`${a}-${b}`)) {
      seen.add(`${a}-${b}`);
      face.push(a);
      const around = out[b];
      const k = around.findIndex((e) => e.to === a);
      [a, b] = [b, around[(k + around.length - 1) % around.length].to];
    }
    faces.push(face);
  }));
  return faces;
};

/** 頂点 v に対応する、ゾーン多面体の面（平行四辺形）。生成ベクトルは大円の法線 */
export const zoneFace = ({normals, vertices}: Arrangement, v: number): Vec3[] => {
  const {at, circles: [i, j]} = vertices[v];
  const center = normals.reduce<Vec3>((s, n, k) => {
    const sign = k === i || k === j ? 0 : Math.sign(dot(n, at));
    return [s[0] + n[0] * sign, s[1] + n[1] * sign, s[2] + n[2] * sign];
  }, [0, 0, 0]);
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [0, 1, 2].map((x) => center[x] + a * normals[i][x] + b * normals[j][x]) as unknown as Vec3);
};

/* ---------- 平面の直線 ---------- */

export type Line = {slope: number; height: number};
/** 直線の配置。頂点は左から順 */
export const lineArrangement = (lines: readonly Line[]) => {
  const vertices = lines
    .flatMap((l, i) => lines.slice(i + 1).map((m, k) => {
      const x = (m.height - l.height) / (l.slope - m.slope);
      return {x, y: l.slope * x + l.height, lines: [i, i + 1 + k] as const};
    }))
    .sort((a, b) => a.x - b.x);
  const edges = lines.flatMap((_, l) => {
    const on = vertices.flatMap((v, i) => (v.lines.includes(l) ? [i] : []));
    return on.slice(1).map((b, k) => [on[k], b] as const);
  });
  return {vertices, edges, count: vertices.length};
};

/* ---------- 大円とは限らない、平面の円 ---------- */

export type Disc = {x: number; y: number; r: number};
export const discArrangement = (discs: readonly Disc[]) => {
  const vertices = discs.flatMap((a, i) => discs.slice(i + 1).flatMap((b, k) => {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const d = Math.hypot(dx, dy);
    if (d >= a.r + b.r || d <= Math.abs(a.r - b.r)) return [];
    const t = (d * d + a.r * a.r - b.r * b.r) / (2 * d);
    const h = Math.sqrt(a.r * a.r - t * t);
    return [1, -1].map((s) => ({x: a.x + (dx * t - s * dy * h) / d, y: a.y + (dy * t + s * dx * h) / d, discs: [i, i + 1 + k] as const}));
  }));
  const edges = discs.flatMap((c, i) => {
    const on = vertices.flatMap((v, k) => (v.discs.includes(i) ? [k] : []));
    on.sort((a, b) => Math.atan2(vertices[a].y - c.y, vertices[a].x - c.x) - Math.atan2(vertices[b].y - c.y, vertices[b].x - c.x));
    return on.length < 2 ? [] : on.map((a, k) => [a, on[(k + 1) % on.length]] as const);
  });
  return {vertices, edges, count: vertices.length};
};

/* ---------- 動画で使う配置 ---------- */

/** 交点どうしが離れるように選んだ 5 本と 7 本 */
export const FIVE: readonly Vec3[] = [[0.56, -0.108, 0.821], [-0.905, 0.426, -0.019], [0.312, 0.366, -0.877], [0.51, 0.853, -0.112], [0.239, -0.881, -0.409]];
export const SEVEN: readonly Vec3[] = [[0.505, -0.215, -0.836], [-0.269, -0.538, 0.799], [-0.74, 0.642, 0.2], [-0.909, 0.045, -0.414], [0.585, 0.81, -0.046], [0.41, -0.167, 0.897], [0.041, -0.931, -0.362]];
/** 3 本：正八面体。4 本：立方八面体。6 本：二十・十二面体 */
export const THREE: readonly Vec3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const FOUR: readonly Vec3[] = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
const G = (1 + Math.sqrt(5)) / 2;
export const SIX: readonly Vec3[] = [[0, 1, G], [0, 1, -G], [1, G, 0], [1, -G, 0], [G, 0, 1], [-G, 0, 1]];
/** 互いに 2 点で交わる 5 つの円。交点 20 個のグラフは 3 色では塗れない */
export const DISCS: readonly Disc[] = [
  {x: 0.257, y: 0.413, r: 1.304}, {x: -0.184, y: 0.921, r: 1.217}, {x: 0.618, y: -0.168, r: 1.232}, {x: -0.732, y: -0.127, r: 1.229}, {x: -0.075, y: -0.157, r: 1.273},
];
export const LINES: readonly Line[] = [
  {slope: 0.665, height: -0.4}, {slope: -1.033, height: -0.244}, {slope: -2.313, height: 1.382}, {slope: 2.243, height: 1.743}, {slope: -0.014, height: 1.039}, {slope: 0.979, height: 0.264},
];
