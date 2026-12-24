/**
 * 多面体の厳密な幾何データ。
 *
 * 立方体の頂点と面だけを定義として与え、辺と双対（正八面体）はそこから導出する。
 * 使う演算は ±1 の和と 4 での除算だけなので、浮動小数点でも誤差は生じない。
 */
export type Vec3 = readonly [number, number, number];
export type Edge = readonly [number, number];
/** 外側から見て反時計回りの頂点インデックス列 */
export type Face = readonly number[];

export type Polyhedron = {
  readonly vertices: readonly Vec3[];
  readonly edges: readonly Edge[];
  readonly faces: readonly Face[];
};

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const centroid = (points: readonly Vec3[]): Vec3 => {
  const s = points.reduce<Vec3>((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]);
  return [s[0] / points.length, s[1] / points.length, s[2] / points.length];
};

export const faceCenter = (p: Polyhedron, faceIndex: number): Vec3 =>
  centroid(p.faces[faceIndex].map((i) => p.vertices[i]));

/** V - E + F */
export const eulerCharacteristic = (p: Polyhedron) =>
  p.vertices.length - p.edges.length + p.faces.length;

/** 面の境界から重複のない辺を取り出し、上から下の順に並べる */
export const edgesFromFaces = (vertices: readonly Vec3[], faces: readonly Face[]): Edge[] => {
  const seen = new Map<string, Edge>();
  for (const face of faces) {
    face.forEach((a, i) => {
      const b = face[(i + 1) % face.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!seen.has(key)) seen.set(key, [a, b]);
    });
  }
  const height = ([a, b]: Edge) => vertices[a][1] + vertices[b][1];
  return [...seen.values()].sort((e, f) => height(f) - height(e));
};

/** 双対多面体：面の中心 → 頂点、頂点 → 面 */
export const dualOf = (p: Polyhedron): Polyhedron => {
  const vertices = p.faces.map((_, i) => faceCenter(p, i));
  const faces = p.vertices.map((axis, v): Face => {
    // 頂点 v を囲む面を、v の外側から見て反時計回りにたどる
    const around = p.faces.flatMap((f, i) => (f.includes(v) ? [i] : []));
    const ordered = [around[0]];
    while (ordered.length < around.length) {
      const current = ordered[ordered.length - 1];
      const next = around.find((candidate) => {
        if (ordered.includes(candidate)) return false;
        const shared = p.faces[current].filter((i) => p.faces[candidate].includes(i));
        const adjacent = shared.length === 2;
        return adjacent && dot(cross(vertices[current], vertices[candidate]), axis) > 0;
      });
      if (next === undefined) throw new Error('双対の面を構成できません');
      ordered.push(next);
    }
    return ordered;
  });
  return {vertices, faces, edges: edgesFromFaces(vertices, faces)};
};

const CUBE_VERTICES: readonly Vec3[] = [
  [-1, 1, 1],
  [1, 1, 1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, -1, -1],
  [-1, -1, -1],
];

const CUBE_FACES: readonly Face[] = [
  [0, 1, 2, 3], // +Y
  [4, 5, 1, 0], // +Z
  [5, 6, 2, 1], // +X
  [6, 7, 3, 2], // -Z
  [7, 4, 0, 3], // -X
  [7, 6, 5, 4], // -Y
];

/** 立方体：一辺 2、中心は原点。V=8, E=12, F=6 */
export const CUBE: Polyhedron = {
  vertices: CUBE_VERTICES,
  faces: CUBE_FACES,
  edges: edgesFromFaces(CUBE_VERTICES, CUBE_FACES),
};

/** 正八面体：立方体の各面の中心 (±1,0,0), (0,±1,0), (0,0,±1)。V=6, E=12, F=8 */
export const OCTAHEDRON: Polyhedron = dualOf(CUBE);
