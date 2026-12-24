import type {Edge, Face, Polyhedron, Vec3} from './polyhedra.ts';
import {ICOSAHEDRON} from './platonic.ts';
import {unit} from './halfspaces.ts';

export const edgesOf = (faces: readonly Face[]): Edge[] => {
  const edges = new Map<string, Edge>();
  faces.forEach((f) => f.forEach((a, i) => {
    const b = f[(i + 1) % f.length];
    const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
    if (!edges.has(key)) edges.set(key, [a, b]);
  }));
  return [...edges.values()];
};

/** 点の列で書かれた面から、頂点を共有する多面体を作る */
export const weld = (polygons: readonly (readonly Vec3[])[]): Polyhedron => {
  const vertices: Vec3[] = [];
  const index = new Map<string, number>();
  const faces = polygons.map((p) => p.map((v) => {
    const key = v.map((x) => Math.round(x * 1e6)).join();
    if (!index.has(key)) index.set(key, vertices.push(v) - 1);
    return index.get(key)!;
  }));
  return {vertices, faces, edges: edgesOf(faces)};
};

/** 厚さ 1 の板から正方形のマスを抜いた立体の表面。rows の '#' が中身、'.' が穴 */
export const plate = (rows: readonly string[]): Polyhedron => {
  const w = rows[0].length;
  const h = rows.length;
  const full = (x: number, z: number) => rows[z]?.[x] === '#';
  const quads: Vec3[][] = [];
  const p = (x: number, y: number, z: number): Vec3 => [x - w / 2, y - 0.5, z - h / 2];
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    if (!full(x, z)) continue;
    quads.push([p(x, 1, z), p(x, 1, z + 1), p(x + 1, 1, z + 1), p(x + 1, 1, z)]);
    quads.push([p(x, 0, z), p(x + 1, 0, z), p(x + 1, 0, z + 1), p(x, 0, z + 1)]);
    if (!full(x + 1, z)) quads.push([p(x + 1, 0, z), p(x + 1, 1, z), p(x + 1, 1, z + 1), p(x + 1, 0, z + 1)]);
    if (!full(x - 1, z)) quads.push([p(x, 0, z), p(x, 0, z + 1), p(x, 1, z + 1), p(x, 1, z)]);
    if (!full(x, z + 1)) quads.push([p(x, 0, z + 1), p(x + 1, 0, z + 1), p(x + 1, 1, z + 1), p(x, 1, z + 1)]);
    if (!full(x, z - 1)) quads.push([p(x, 0, z), p(x, 1, z), p(x + 1, 1, z), p(x + 1, 0, z)]);
  }
  return weld(quads);
};

/** 正方形の周（L∞ ノルム 1、u = 0 が角）と円周のあいだを round で補間する */
const loop = (u: number, round: number): [number, number] => {
  const s = (((u % 1) + 1) % 1) * 4;
  const side = Math.floor(s);
  const f = s - side;
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const [a, b] = [corners[side], corners[(side + 1) % 4]];
  const angle = Math.PI / 4 + u * 2 * Math.PI;
  const mix = (x: number, y: number) => x + (y - x) * round;
  return [
    mix(a[0] + (b[0] - a[0]) * f, Math.cos(angle) * 1.2),
    mix(a[1] + (b[1] - a[1]) * f, Math.sin(angle) * 1.2),
  ];
};

/**
 * 輪の方向に m 個、断面の方向に n 個の頂点を持つトーラス。
 * m = n = 4, round = 0 で「額縁」（V=16, E=32, F=16）、round = 1 でなめらかなドーナツ
 */
export const torus = (m: number, n: number, round: number, {ring = 1.25, width = 0.45, height = 0.42} = {}): Polyhedron => {
  const vertices: Vec3[] = [];
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const [x, z] = loop(i / m, round);
    const [r, y] = loop(j / n, round);
    const k = ring + width * r;
    vertices.push([x * k, y * height, z * k]);
  }
  const id = (i: number, j: number) => (i % m) * n + (j % n);
  const faces: Face[] = [];
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    faces.push([id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)]);
  }
  return {vertices, faces, edges: edgesOf(faces)};
};

/** 正二十面体の各面を n² 個に分け、頂点を球面へ押し出したもの */
export const geodesic = (n: number): Polyhedron => {
  const triangles: Vec3[][] = [];
  for (const f of ICOSAHEDRON.faces) {
    const [a, b, c] = f.map((i) => ICOSAHEDRON.vertices[i]);
    const at = (i: number, j: number) =>
      unit([0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i + (c[k] - a[k]) * j) / n) as unknown as Vec3);
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      triangles.push([at(i, j), at(i + 1, j), at(i, j + 1)]);
      if (i + j < n - 1) triangles.push([at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
    }
  }
  return weld(triangles);
};
