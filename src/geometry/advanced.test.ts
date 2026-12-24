import assert from 'node:assert/strict';
import {test} from 'node:test';
import {neighbors, RHOMBIC} from './combinatorics.ts';
import {isEmbedded, steffen} from './flexible.ts';
import {countSides, FAMILY} from './fullerenes.ts';
import {intersect, unit} from './halfspaces.ts';
import {latticePoints, polygonArea, polygonPoints, reeve, UNIT_CUBE} from './lattice.ts';
import {DODECAHEDRON, ICOSAHEDRON, TETRAHEDRON} from './platonic.ts';
import {dot4, POLYCHORA, rotate4, slice} from './polychora.ts';
import {CUBE, dot, eulerCharacteristic, OCTAHEDRON, sub} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';
import {climb, DETOUR, KLEE_MINTY, PLAN, PROFIT} from './programs.ts';
import {FLY, openRoom, ROUTES, routeThrough, SPIDER} from './room.ts';
import type {Wall} from './room.ts';
import {actionOn, cycleType, diagonalsOf, innerCubes, isEven, rotationsOf} from './rotations.ts';
import {BODY_CENTERED, dihedralAngles, FACE_CENTERED, TRUNCATED_OCTAHEDRON, volumeOf} from './tilings.ts';

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const DEG = 180 / Math.PI;
const tally = (list: string[]) => Object.fromEntries([...new Set(list)].sort().map((k) => [k, list.filter((x) => x === k).length]));

test('立方体の 24 の回転は、4 本の対角線の 24 通りの並べ替えと一致する', () => {
  const turns = rotationsOf(CUBE);
  const diagonals = diagonalsOf(CUBE);
  assert.equal(diagonals.length, 4);
  const actions = turns.map((t) => actionOn(diagonals, t));
  assert.equal(new Set(actions.map(String)).size, 24);
  // 積の構造まで一致する
  for (const [i, a] of turns.entries()) for (const [j, b] of turns.entries()) {
    const both = {...a, vertices: a.vertices.map((v) => b.vertices[v])};
    assert.deepEqual(actionOn(diagonals, both), actions[i].map((k) => actions[j][k]));
  }
  assert.deepEqual(tally(turns.map((t, i) => `${Math.round(t.angle * DEG)}:${cycleType(actions[i]).join('')}`)), {
    '0:1111': 1, '120:31': 8, '180:211': 6, '180:22': 3, '90:4': 6,
  });
});

test('正十二面体の 60 の回転は、5 つの立方体の偶置換と一致する', () => {
  const cubes = innerCubes(DODECAHEDRON);
  assert.equal(cubes.length, 5);
  cubes.forEach((c) => assert.equal(c.edges.length, 12));
  const actions = rotationsOf(DODECAHEDRON).map((t) => actionOn(cubes.map((c) => c.corners), t));
  assert.equal(actions.length, 60);
  assert.equal(new Set(actions.map(String)).size, 60);
  assert.ok(actions.every(isEven));
});

test('五角形と六角形だけで、頂点に 3 枚ずつ集まる立体の五角形は 12 枚', () => {
  assert.deepEqual(FAMILY.map(({solid}) => solid.vertices.length), [20, 60, 80, 180]);
  assert.deepEqual(FAMILY.map(({solid}) => countSides(solid, 6)), [0, 20, 30, 80]);
  for (const {solid} of FAMILY) {
    assert.equal(countSides(solid, 5), 12);
    assert.equal(countSides(solid, 5) + countSides(solid, 6), solid.faces.length);
    assert.equal(eulerCharacteristic(solid), 2);
    assert.ok(neighbors(solid).every((n) => n.length === 3));
  }
});

test('4 次元の正多胞体の頂点・辺の数と、辺のまわりの角度', () => {
  assert.deepEqual(POLYCHORA.map((p) => [p.vertices.length, p.edges.length]), [[5, 10], [16, 32], [8, 24], [24, 96], [600, 1200], [120, 720]]);
  for (const p of POLYCHORA) p.vertices.forEach((v) => near(dot4(v, v), 1));
  near(dot4(rotate4([1, 2, 3, 4], 0, 3, 1), rotate4([1, 2, 3, 4], 0, 3, 1)), 30);
  // 二面角 × 個数 < 360 度 となる組は 6 つ
  const angles = [TETRAHEDRON, CUBE, OCTAHEDRON, DODECAHEDRON, ICOSAHEDRON].map((s) => dihedralAngles(s)[0] * DEG);
  [70.53, 90, 109.47, 116.57, 138.19].forEach((x, i) => near(angles[i], x, 0.01));
  assert.deepEqual(angles.map((a) => [3, 4, 5, 6].filter((r) => a * r < 360 - 1e-6)), [[3, 4, 5], [3], [3], [3], []]);
});

test('超立方体の断面は、四面体から八面体へ変わる', () => {
  assert.equal(slice(-3).length, 4);
  assert.equal(slice(-2).length, 4);
  assert.equal(slice(-1).length, 12);
  const middle = slice(0);
  assert.equal(middle.length, 6);
  middle.forEach((v) => near(dot(v, v), 4));
});

/** 格子の各点に最も近い領域（ボロノイ領域） */
const territory = (sites: readonly Vec3[]) =>
  intersect(sites.filter((s) => dot(s, s) > 0 && dot(s, s) <= 16).map((s) => ({n: unit(s), d: Math.sqrt(dot(s, s)) / 2, tag: 0})));
const same = (a: Polyhedron, b: Polyhedron) => {
  assert.equal(a.vertices.length, b.vertices.length);
  a.vertices.forEach((v) => assert.ok(b.vertices.some((w) => dot(sub(v, w), sub(v, w)) < 1e-6)));
};

test('切頂八面体と菱形十二面体は、格子の縄張りとして空間を埋める', () => {
  same(TRUNCATED_OCTAHEDRON, territory(BODY_CENTERED));
  same(RHOMBIC, territory(FACE_CENTERED));
  near(volumeOf(TRUNCATED_OCTAHEDRON), 32);
  near(volumeOf(RHOMBIC), 16);
  dihedralAngles(RHOMBIC).forEach((a) => near(a * DEG, 120));
  const [small, large] = [Math.acos(-1 / 3) * DEG, Math.acos(-1 / Math.sqrt(3)) * DEG];
  near(small + 2 * large, 360);
  dihedralAngles(TRUNCATED_OCTAHEDRON).forEach((a) => assert.ok(Math.abs(a * DEG - small) < 1e-6 || Math.abs(a * DEG - large) < 1e-6));
  near(360 - 5 * dihedralAngles(TETRAHEDRON)[0] * DEG, 7.356, 1e-3);
});

test('ステッフェンの多面体は、面の形も体積も変えずに動く', () => {
  const first = steffen(0);
  assert.deepEqual([first.vertices.length, first.edges.length, first.faces.length], [9, 21, 14]);
  assert.equal(eulerCharacteristic(first), 2);
  const lengths = (p: Polyhedron) => p.edges.map(([a, b]) => Math.sqrt(dot(sub(p.vertices[a], p.vertices[b]), sub(p.vertices[a], p.vertices[b]))));
  assert.deepEqual(tally(lengths(first).map((x) => x.toFixed(6))), {'10.000000': 6, '11.000000': 2, '12.000000': 8, '17.000000': 1, '5.000000': 4});
  for (let i = 0; i <= 40; i++) {
    const p = steffen(i / 40);
    lengths(p).forEach((x, k) => near(x, lengths(first)[k]));
    near(volumeOf(p), volumeOf(first), 1e-6);
    assert.ok(isEmbedded(p), `t = ${i / 40}`);
  }
  const move = Math.max(...first.vertices.map((v, i) => Math.sqrt(dot(sub(v, steffen(1).vertices[i]), sub(v, steffen(1).vertices[i])))));
  assert.ok(move > 2, `動く量 ${move}`);
});

test('クモとハエの道は 42、約 40.7、40 で、40 が最短', () => {
  near(ROUTES[0].length, 42);
  near(ROUTES[1].length ** 2, 37 ** 2 + 17 ** 2);
  near(ROUTES[2].length, 40);
  for (const r of ROUTES) {
    assert.ok(r.valid);
    // 部屋の中で折れ線の長さを測っても同じ
    const points = [SPIDER, ...r.bends, FLY];
    near(points.slice(1).reduce((s, p, i) => s + Math.sqrt(dot(sub(p, points[i]), sub(p, points[i]))), 0), r.length);
  }
  const all: number[] = [];
  const walk = (walls: Wall[]) => {
    const r = routeThrough([...walls, 'end']);
    if (r.valid) all.push(r.length);
    (['ceiling', 'side', 'floor'] as const).filter((w) => !walls.includes(w) && !(walls.at(-1) === 'ceiling' && w === 'floor') && !(walls.at(-1) === 'floor' && w === 'ceiling')).forEach((w) => walk([...walls, w]));
  };
  (['ceiling', 'side', 'floor'] as const).forEach((w) => walk(['start', w]));
  near(Math.min(...all), 40);
});

test('線形計画: 上り続けた頂点が最大で、クレー・ミンティの道は 8 頂点を通る', () => {
  const value = (v: Vec3) => dot(PROFIT, v);
  const start = PLAN.vertices.findIndex((v) => dot(v, v) < 1e-9);
  const path = climb(PLAN, PROFIT, start);
  assert.ok(path.length >= 4);
  near(value(PLAN.vertices[path.at(-1)!]), Math.max(...PLAN.vertices.map(value)));
  assert.equal(KLEE_MINTY.vertices.length, 8);
  assert.equal(new Set(DETOUR).size, 8);
  assert.equal(2 ** 50, 1125899906842624);
});

test('格子点: ピックの定理、リーブの四面体、エルハート多項式', () => {
  const {inner, border} = polygonPoints();
  near(polygonArea(), inner.length + border.length / 2 - 1);
  for (const r of [1, 2, 5, 9]) {
    assert.equal(latticePoints(reeve(r)).length, 4);
    near(volumeOf(reeve(r)), r / 6);
  }
  for (const n of [1, 2, 3, 4]) {
    const cube = latticePoints(UNIT_CUBE, n);
    const octahedron = latticePoints(OCTAHEDRON, n);
    assert.equal(cube.length, (n + 1) ** 3);
    assert.equal(cube.filter((p) => p.inner).length, (n - 1) ** 3);
    const f = (k: number) => (4 * k ** 3 + 6 * k ** 2 + 8 * k + 3) / 3;
    assert.equal(octahedron.length, f(n));
    near(octahedron.filter((p) => p.inner).length, -f(-n));
  }
  near(volumeOf(OCTAHEDRON), 4 / 3);
});

test('部屋を開くと平らになり、道はまっすぐになる', () => {
  for (const r of ROUTES) {
    const flat = openRoom(r, 1);
    flat.walls.forEach((w) => w.points.forEach((p) => near(p[0], 0)));
    const [from, to] = [flat.path[0], flat.path.at(-1)!];
    near(Math.sqrt(dot(sub(to, from), sub(to, from))), r.length);
    for (const open of [0, 0.4, 1]) {
      const {path} = openRoom(r, open);
      near(path.slice(1).reduce((s, p, i) => s + Math.sqrt(dot(sub(p, path[i]), sub(p, path[i]))), 0), r.length);
    }
  }
});
