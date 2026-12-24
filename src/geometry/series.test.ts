import assert from 'node:assert/strict';
import {test} from 'node:test';
import {countOf, DIAGONALS, FLAT, OPEN_FACES, REMOVAL, sidesOf, TREE_COTREE, TRIANGLES} from './cauchy.ts';
import {crossLength, isShortSide, linkOf, rectangleCorners, RECTANGLES} from './golden.ts';
import {CUBE_STOPS, CUT_TAG, deficits, FACE_TAG, intersect, truncate, unit} from './halfspaces.ts';
import {canonical, cubeNets, fold, foldsToCube, polyominoes, spanningTrees} from './nets.ts';
import {baseOf, CORNER, dihedrals, HILL} from './pyramids.ts';
import {DODECAHEDRON, ICOSAHEDRON, PHI, PLATONIC} from './platonic.ts';
import {cross, CUBE, dot, eulerCharacteristic, sub} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';
import {geodesic, plate, torus} from './surfaces.ts';

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const dist = (a: Vec3, b: Vec3) => Math.sqrt(dot(sub(a, b), sub(a, b)));
const counts = (p: Polyhedron) => [p.vertices.length, p.edges.length, p.faces.length];
const lengths = (p: Polyhedron) => p.edges.map(([a, b]) => dist(p.vertices[a], p.vertices[b]));

test('切頂: 立方体から正八面体まで、個数と等辺性', () => {
  const cases: [number, number[]][] = [
    [0, [8, 12, 6]], [0.15, [24, 36, 14]], [CUBE_STOPS.truncatedCube, [24, 36, 14]], [0.5, [12, 24, 14]],
    [CUBE_STOPS.truncatedOctahedron, [24, 36, 14]], [0.9, [24, 36, 14]], [1, [6, 12, 8]],
  ];
  for (const [cut, expected] of cases) {
    const p = truncate(CUBE, cut);
    assert.deepEqual(counts(p), expected, `cut=${cut}`);
    assert.equal(eulerCharacteristic(p), 2);
  }
  for (const cut of Object.values(CUBE_STOPS)) {
    const l = lengths(truncate(CUBE, cut));
    near(Math.max(...l), Math.min(...l));
  }
});

test('切頂二十面体: 60, 90, 32、五角形 12・六角形 20、全辺が等しい', () => {
  const p = truncate(ICOSAHEDRON, 1 / 3);
  assert.deepEqual(counts(p), [60, 90, 32]);
  assert.ok(p.faces.every((f, i) => f.length === (p.tags[i] === CUT_TAG ? 5 : 6)));
  assert.equal(p.tags.filter((t) => t === FACE_TAG).length, 20);
  const l = lengths(p);
  near(Math.max(...l), Math.min(...l));
});

test('浅い切頂では V′=2E, E′=3E, F′=V+F', () => {
  for (const {solid} of PLATONIC) {
    const [V, E, F] = counts(solid);
    assert.deepEqual(counts(truncate(solid, 0.2)), [2 * E, 3 * E, V + F]);
  }
});

test('不足角の合計は 4π（正多面体・いびつな凸多面体・測地線球）、トーラスは 0', () => {
  const sum = (p: Polyhedron) => deficits(p).reduce((a, b) => a + b, 0);
  const expected: Record<string, number> = {正四面体: 180, 立方体: 90, 正八面体: 120, 正十二面体: 36, 正二十面体: 60};
  for (const {name, solid} of PLATONIC) {
    deficits(solid).forEach((d) => near((d * 180) / Math.PI, expected[name]));
    near(sum(solid), 4 * Math.PI);
  }
  const odd = intersect([[1, 0.2, 0], [-1, 0.1, 0.3], [0, 1, 0.2], [0.1, -1, 0], [0.2, 0, 1], [0, 0.3, -1], [1, 1, 1]].map(
    (n, i) => ({n: unit(n as unknown as Vec3), d: 1 + i * 0.05, tag: 0})));
  assert.equal(eulerCharacteristic(odd), 2);
  near(sum(odd), 4 * Math.PI);
  for (const n of [1, 2, 3, 5]) near(sum(geodesic(n)), 4 * Math.PI);
  near(sum(torus(4, 4, 0)), 0);
  near(sum(truncate(DODECAHEDRON, 0.3)), 4 * Math.PI);
});

test('穴のある立体: V − E + F = 2 − 2g', () => {
  assert.deepEqual(counts(torus(4, 4, 0)), [16, 32, 16]);
  for (const [m, n, r] of [[8, 8, 0], [16, 12, 0.5], [32, 16, 1]]) assert.equal(eulerCharacteristic(torus(m, n, r)), 0);
  const plates: [string[], number][] = [[['###', '###', '###'], 0], [['###', '#.#', '###'], 1],
    [['#####', '#.#.#', '#####'], 2], [['#######', '#.#.#.#', '#######'], 3]];
  for (const [rows, g] of plates) assert.equal(eulerCharacteristic(plate(rows)), 2 - 2 * g);
});

test('展開図: 全域木 384、展開図 11、ヘキソミノ 35', () => {
  assert.equal(spanningTrees().length, 384);
  const nets = cubeNets();
  assert.equal(nets.length, 11);
  assert.equal(nets.reduce((s, n) => s + n.trees, 0), 384);
  nets.forEach((n) => assert.ok(48 % n.trees === 0 && foldsToCube(n.cells)));
  const six = polyominoes(6);
  assert.equal(six.length, 35);
  const id = (c: readonly (readonly number[])[]) => canonical(c as never).join(' ');
  assert.deepEqual(six.filter(foldsToCube).map(id).sort(), nets.map((n) => id(n.cells)).sort());
  // 折っている途中も各面は単位正方形で、親とは辺を共有する
  for (const {cells} of nets) for (const a of [0, 0.6, Math.PI / 2]) {
    const f = fold(cells, 2, a);
    f.forEach(({corners, parent}) => {
      corners.forEach((c, i) => { near(dist(c, corners[(i + 1) % 4]), 1); near(dist(c, corners[(i + 2) % 4]), Math.SQRT2); });
      if (parent >= 0) assert.equal(corners.filter((c) => f[parent].corners.some((d) => dist(c, d) < 1e-9)).length, 2);
    });
  }
});

test('コーシーの証明: どの段階でも V − E + F = 1', () => {
  const chi = (c: {V: number; E: number; F: number}) => c.V - c.E + c.F;
  assert.deepEqual(countOf(OPEN_FACES), {V: 8, E: 12, F: 5});
  let rest = TRIANGLES.map((t) => t.face);
  assert.deepEqual(countOf(rest), {V: 8, E: 12 + DIAGONALS.length, F: 10});
  assert.equal(REMOVAL.length, 9);
  for (const i of REMOVAL) {
    const before = countOf(rest);
    rest = rest.filter((f) => f !== TRIANGLES[i].face);
    const after = countOf(rest);
    assert.equal(chi(after), 1);
    assert.ok([[0, 1, 1], [1, 2, 1]].some((d) => d.join() === [before.V - after.V, before.E - after.E, before.F - after.F].join()));
  }
  assert.deepEqual(countOf(rest), {V: 3, E: 3, F: 1});
  FLAT.forEach((v) => near(v[1], 0));
});

test('木と双対の木: 7 + 5 = 12', () => {
  const {tree, cotree} = TREE_COTREE;
  assert.equal(tree.length, 7);
  assert.equal(cotree.length, 5);
  const reach = new Set([0]);
  for (let k = 0; k < 6; k++) cotree.forEach((e) => { const [f, g] = sidesOf(e); if (reach.has(f) || reach.has(g)) { reach.add(f); reach.add(g); } });
  assert.equal(reach.size, 6);
});

test('黄金比: x = φ で正二十面体、長辺は五角形の対角線', () => {
  rectangleCorners(PHI).forEach((v, i) => near(dist(v, ICOSAHEDRON.vertices[i]), 0));
  near(crossLength(PHI), 2);
  assert.equal(ICOSAHEDRON.edges.filter(isShortSide).length, 6);
  const at = rectangleCorners(1.3);
  ICOSAHEDRON.edges.forEach((e) => near(dist(at[e[0]], at[e[1]]), isShortSide(e) ? 2 : crossLength(1.3)));
  RECTANGLES.forEach((r) => {
    near(dist(at[r[0]], at[r[1]]), 2.6); near(dist(at[r[1]], at[r[2]]), 2);
    near(dist(at[r[0]], at[r[2]]), Math.hypot(2, 2.6));
  });
  const V = ICOSAHEDRON.vertices;
  for (let v = 0; v < 12; v++) {
    const ring = linkOf(v);
    ring.forEach((a, i) => { near(dist(V[a], V[ring[(i + 1) % 5]]), 2); near(dist(V[a], V[ring[(i + 2) % 5]]), 2 * PHI); });
  }
  // 各長方形の長辺は、ある頂点のまわりの五角形の対角線
  assert.ok([...Array(12).keys()].some((v) => { const r = linkOf(v); return r.some((a, i) => a === 0 && r[(i + 2) % 5] === 3 || a === 3 && r[(i + 2) % 5] === 0); }));
});

test('角すい: 立方体の 3 等分と、デーン不変量', () => {
  const det = (a: Vec3, b: Vec3, c: Vec3) => Math.abs(dot(cross(a, b), c)) / 6;
  for (const k of [0, 1, 2]) {
    const [a, b, c, d] = baseOf(k);
    near(det(a, b, c) + det(a, c, d), 1 / 3);
    // 対角線まわりの 120° 回転 (x, y, z) → (z, x, y) で次の角すいに移る
    const turned = baseOf(k).map(([x, y, z]) => [z, x, y].join()).sort();
    assert.deepEqual(turned, baseOf((k + 1) % 3).map((v) => v.join()).sort());
  }
  for (const t of [HILL, CORNER]) {
    near(det(t[1], t[2], t[3]), 1 / 6);
    near(det(t[1], t[2], [0, 1, 0]), 1 / 6); // 底面積 1/2
    near(t[3][1], 1); // 高さ 1
  }
  // 左: 二面角がすべて π の有理数倍 → 不変量 0
  dihedrals(HILL).forEach(({angle}) => assert.ok([2, 3, 4].some((k) => Math.abs(angle - Math.PI / k) < 1e-9)));
  // 右: 直角 3 本と、長さ √2・二面角 arccos(1/√3) が 3 本
  const odd = dihedrals(CORNER).filter(({angle}) => Math.abs(angle - Math.PI / 2) > 1e-9);
  assert.equal(odd.length, 3);
  odd.forEach(({length, angle}) => { near(length, Math.SQRT2); near(angle, Math.acos(1 / Math.sqrt(3))); });
});
