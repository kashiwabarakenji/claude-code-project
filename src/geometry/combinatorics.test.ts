import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bitsOf, COLORINGS, ESSENTIAL, fixedBy, isThreefold, longestPath, neighbors, RHOMBIC, ROTATIONS, SAMPLES, sidesOfFaces, tour, turned, weight} from './combinatorics.ts';
import {CUBE_STOPS, truncate} from './halfspaces.ts';
import {DODECAHEDRON} from './platonic.ts';
import {CUBE, dot, eulerCharacteristic} from './polyhedra.ts';

const isTour = (p: Parameters<typeof tour>[0], path: number[]) => {
  const next = neighbors(p);
  return new Set(path).size === p.vertices.length && path.every((v, i) => next[v].includes(path[(i + 1) % path.length]));
};

test('二重数え上げ: 正十二面体は 5×12÷2 = 30 本、5×12÷3 = 20 個', () => {
  assert.equal(sidesOfFaces(DODECAHEDRON).reduce((a, b) => a + b, 0), 60);
  assert.equal(DODECAHEDRON.edges.length, 30);
  assert.equal(DODECAHEDRON.vertices.length, 20);
  assert.ok(neighbors(DODECAHEDRON).every((n) => n.length === 3));
});

test('立方体の頂点は 0/1 の 3 桁と 1 対 1 に対応し、層は 1, 3, 3, 1', () => {
  const bits = CUBE.vertices.map(bitsOf);
  assert.equal(new Set(bits).size, 8);
  assert.deepEqual([0, 1, 2, 3].map((k) => bits.filter((b) => weight(b) === k).length), [1, 3, 3, 1]);
  // 辺でつながる頂点は、ちょうど 1 桁だけ違う
  for (const [a, b] of CUBE.edges) assert.equal([...bits[a]].filter((c, i) => c !== bits[b][i]).length, 1);
  // 対角線 (1,1,1) を縦にすると、層は同じ高さに並ぶ
  CUBE.vertices.forEach((v, i) => assert.equal(dot(v, [1, 1, 1]), 2 * weight(bits[i]) - 3));
});

test('バーンサイドの補題: 2 色の塗り方は 10 種類', () => {
  assert.equal(ROTATIONS.length, 24);
  const expected = {identity: [1, 64], face90: [6, 8], face180: [3, 16], vertex: [8, 4], edge: [6, 8]} as const;
  for (const [kind, [count, fixed]] of Object.entries(expected)) {
    const own = ROTATIONS.filter((r) => r.kind === kind);
    assert.equal(own.length, count);
    own.forEach((r) => assert.equal(fixedBy(r), fixed));
  }
  assert.equal(ROTATIONS.reduce((s, r) => s + fixedBy(r), 0) / 24, 10);
  // 実際にまとめても 10 種類で、64 通りすべてを尽くす
  assert.equal(ESSENTIAL.length, 10);
  assert.equal(new Set(ESSENTIAL.flatMap((c) => ROTATIONS.map((r) => turned(c, r)))).size, COLORINGS.length);
});

test('鳩の巣: 面の辺の数は 3 以上 F−1 以下で、同じ数の面がある', () => {
  for (const p of [...SAMPLES, RHOMBIC, DODECAHEDRON, CUBE]) {
    assert.equal(eulerCharacteristic(p), 2);
    const sides = sidesOfFaces(p);
    assert.ok(sides.every((n) => n >= 3 && n <= sides.length - 1));
    assert.ok(new Set(sides).size < sides.length);
  }
});

test('一筆めぐり: 正十二面体と切頂八面体にはあり、菱形十二面体にはない', () => {
  assert.ok(isTour(DODECAHEDRON, tour(DODECAHEDRON)!));
  assert.deepEqual([RHOMBIC.vertices.length, RHOMBIC.edges.length, RHOMBIC.faces.length], [14, 24, 12]);
  assert.equal(RHOMBIC.vertices.filter(isThreefold).length, 8);
  for (const [a, b] of RHOMBIC.edges) assert.notEqual(isThreefold(RHOMBIC.vertices[a]), isThreefold(RHOMBIC.vertices[b]));
  assert.equal(tour(RHOMBIC), null);
  assert.equal(longestPath(RHOMBIC).length, 13);

  const t = truncate(CUBE, CUBE_STOPS.truncatedOctahedron);
  assert.equal(t.vertices.length, 24);
  assert.ok(neighbors(t).every((n) => n.length === 3) && t.faces.every((f) => f.length % 2 === 0));
  assert.ok(isTour(t, tour(t)!));
});
