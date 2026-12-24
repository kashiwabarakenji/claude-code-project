import type {Vec3} from './polyhedra.ts';

export type Cell = readonly [number, number];
const DIRECTIONS: readonly Cell[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = ([x, y]: Cell) => `${x},${y}`;

/** 平行移動・回転・裏返しで重なる形に共通の代表 */
export const canonical = (cells: readonly Cell[]): Cell[] => {
  const maps: ((c: Cell) => Cell)[] = [
    ([x, y]) => [x, y], ([x, y]) => [-y, x], ([x, y]) => [-x, -y], ([x, y]) => [y, -x],
    ([x, y]) => [-x, y], ([x, y]) => [-y, -x], ([x, y]) => [x, -y], ([x, y]) => [y, x],
  ];
  const forms = maps.map((m) => {
    const moved = cells.map(m);
    const x0 = Math.min(...moved.map((c) => c[0]));
    const y0 = Math.min(...moved.map((c) => c[1]));
    return moved.map(([x, y]): Cell => [x - x0, y - y0]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  });
  // 横長で、文字列として最小のものを選ぶ
  const wide = forms.filter((f) => Math.max(...f.map((c) => c[0])) >= Math.max(...f.map((c) => c[1])));
  return wide.sort((a, b) => (a.map(key).join(' ') < b.map(key).join(' ') ? -1 : 1))[0];
};
const signature = (cells: readonly Cell[]) => canonical(cells).map(key).join(' ');

/** n 個の正方形をつないだ形（回転・裏返しは同一視） */
export const polyominoes = (n: number): Cell[][] => {
  let level = new Map<string, Cell[]>([['', [[0, 0]]]]);
  for (let size = 1; size < n; size++) {
    const next = new Map<string, Cell[]>();
    for (const cells of level.values()) {
      const taken = new Set(cells.map(key));
      for (const [x, y] of cells) for (const [dx, dy] of DIRECTIONS) {
        const cell: Cell = [x + dx, y + dy];
        if (taken.has(key(cell))) continue;
        const grown = canonical([...cells, cell]);
        next.set(grown.map(key).join(' '), grown);
      }
    }
    level = next;
  }
  return [...level.values()];
};

type Frame = {o: Vec3; x: Vec3; y: Vec3; n: Vec3};
const lin = (...terms: [number, Vec3][]): Vec3 =>
  [0, 1, 2].map((i) => terms.reduce((s, [k, v]) => s + k * v[i], 0)) as unknown as Vec3;

const hinge = ({o, x, y, n}: Frame, [dx, dy]: Cell, angle: number): Frame => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const out = lin([dx, x], [dy, y]);
  const turned = lin([c, out], [s, n]);
  const normal = lin([c, n], [-s, out]);
  if (dx !== 0) return {o: dx > 0 ? lin([1, o], [1, x]) : lin([1, o], [1, turned]), x: lin([dx, turned]), y, n: normal};
  return {o: dy > 0 ? lin([1, o], [1, y]) : lin([1, o], [1, turned]), x, y: lin([dy, turned]), n: normal};
};

export type FoldedCell = {corners: Vec3[]; normal: Vec3; parent: number};

/** 展開図を、root のマスを固定して、全ての折り目を同じ角度 angle だけ折る */
export const fold = (cells: readonly Cell[], root: number, angle: number): FoldedCell[] => {
  const frames: (Frame | undefined)[] = cells.map(() => undefined);
  const parents = cells.map(() => -1);
  const [rx, ry] = cells[root];
  frames[root] = {o: [rx, 0, ry], x: [1, 0, 0], y: [0, 0, 1], n: [0, 1, 0]};
  const queue = [root];
  while (queue.length) {
    const i = queue.shift()!;
    for (const d of DIRECTIONS) {
      const j = cells.findIndex((c) => c[0] === cells[i][0] + d[0] && c[1] === cells[i][1] + d[1]);
      if (j < 0 || frames[j]) continue;
      frames[j] = hinge(frames[i]!, d, angle);
      parents[j] = i;
      queue.push(j);
    }
  }
  return frames.map((f, i) => {
    const {o, x, y, n} = f!;
    return {corners: [o, lin([1, o], [1, x]), lin([1, o], [1, x], [1, y]), lin([1, o], [1, y])], normal: n, parent: parents[i]};
  });
};

/** 90° 折ったときに 6 枚が別々の向きを向けば、立方体になる */
export const foldsToCube = (cells: readonly Cell[]) => {
  const normals = fold(cells, 0, Math.PI / 2).map((f) => f.normal.map((v) => Math.round(v) + 0).join());
  return new Set(normals).size === 6;
};

/** 立方体の面を 0..5 とし、i と 5 − i が向かい合うとする。隣り合う面の組は 12 個 */
export const FACE_PAIRS: readonly Cell[] = [0, 1, 2, 3, 4, 5].flatMap((i) =>
  [0, 1, 2, 3, 4, 5].filter((j) => j > i && i + j !== 5).map((j): Cell => [i, j]),
);

/** 隣接グラフ（正八面体のグラフ）の全域木をすべて列挙する */
export const spanningTrees = (): Cell[][] => {
  const trees: Cell[][] = [];
  const choose = (from: number, picked: Cell[]) => {
    if (picked.length === 5) {
      const group = [0, 1, 2, 3, 4, 5];
      const find = (i: number): number => (group[i] === i ? i : find(group[i]));
      if (picked.every(([a, b]) => {
        const [x, y] = [find(a), find(b)];
        group[x] = y;
        return x !== y;
      })) trees.push(picked);
      return;
    }
    for (let i = from; i < FACE_PAIRS.length; i++) choose(i + 1, [...picked, FACE_PAIRS[i]]);
  };
  choose(0, []);
  return trees;
};

/** 面 0..5 の外向き法線 */
export const NORMALS: readonly Vec3[] = [[0, -1, 0], [1, 0, 0], [0, 0, 1], [0, 0, -1], [-1, 0, 0], [0, 1, 0]];

/** 全域木に沿って立方体を開いたときの平面図形 */
export const unfold = (tree: readonly Cell[]): Cell[] => {
  const cells: Cell[] = [];
  const neg = (v: Vec3) => lin([-1, v]);
  const same = (a: Vec3, b: Vec3) => a.every((v, i) => v === b[i] || v + b[i] === 0 && v === 0);
  const visit = (face: number, from: number, at: Cell, right: Vec3, up: Vec3) => {
    cells.push(at);
    for (const [a, b] of tree) {
      const next = a === face ? b : b === face ? a : -1;
      if (next < 0 || next === from) continue;
      const n = NORMALS[next];
      const here = NORMALS[face];
      // 隣の面へ転がすと、進む向きの軸は「裏返しの今の法線」に変わる
      if (same(n, right)) visit(next, face, [at[0] + 1, at[1]], neg(here), up);
      else if (same(n, neg(right))) visit(next, face, [at[0] - 1, at[1]], here, up);
      else if (same(n, up)) visit(next, face, [at[0], at[1] + 1], right, neg(here));
      else visit(next, face, [at[0], at[1] - 1], right, here);
    }
  };
  visit(0, -1, [0, 0], [1, 0, 0], [0, 0, 1]);
  return cells;
};

/** 11 種類の展開図と、それぞれを生む全域木の本数 */
export const cubeNets = (): {cells: Cell[]; trees: number}[] => {
  const found = new Map<string, {cells: Cell[]; trees: number}>();
  for (const tree of spanningTrees()) {
    const cells = canonical(unfold(tree));
    const id = signature(cells);
    const entry = found.get(id);
    if (entry) entry.trees++;
    else found.set(id, {cells, trees: 1});
  }
  return [...found.values()];
};
