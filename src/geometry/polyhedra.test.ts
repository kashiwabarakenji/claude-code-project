import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CUBE, OCTAHEDRON, cross, dot, dualOf, eulerCharacteristic, faceCenter, sub} from './polyhedra.ts';
import type {Polyhedron} from './polyhedra.ts';

const counts = (p: Polyhedron) => [p.vertices.length, p.edges.length, p.faces.length];
const edgeLengthsSquared = (p: Polyhedron) =>
  new Set(p.edges.map(([a, b]) => {
    const d = sub(p.vertices[a], p.vertices[b]);
    return dot(d, d);
  }));
const sorted = (p: readonly (readonly number[])[]) => p.map((v) => v.map((x) => x + 0).join()).sort();

test('立方体: V=8, E=12, F=6、一辺は 2', () => {
  assert.deepEqual(counts(CUBE), [8, 12, 6]);
  assert.deepEqual([...edgeLengthsSquared(CUBE)], [4]);
  assert.equal(eulerCharacteristic(CUBE), 2);
});

test('正八面体: V=6, E=12, F=8、頂点は単位軸ベクトルと厳密一致', () => {
  assert.deepEqual(counts(OCTAHEDRON), [6, 12, 8]);
  assert.deepEqual(
    sorted(OCTAHEDRON.vertices),
    sorted([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]),
  );
  assert.deepEqual([...edgeLengthsSquared(OCTAHEDRON)], [2]);
  assert.equal(eulerCharacteristic(OCTAHEDRON), 2);
});

test('全ての面が平面で、法線は外向き', () => {
  for (const p of [CUBE, OCTAHEDRON]) {
    p.faces.forEach((f, i) => {
      const [a, b, c] = f.map((v) => p.vertices[v]);
      const n = cross(sub(b, a), sub(c, a));
      assert.ok(dot(n, faceCenter(p, i)) > 0);
      f.forEach((v) => assert.equal(dot(n, sub(p.vertices[v], a)) + 0, 0));
    });
  }
});

test('双対の双対は立方体（1/3 に縮小）', () => {
  const dd = dualOf(OCTAHEDRON);
  assert.deepEqual(counts(dd), counts(CUBE));
  dd.vertices.forEach((v, i) => v.forEach((x, k) => assert.equal(x, CUBE.vertices[i][k] / 3)));
});
