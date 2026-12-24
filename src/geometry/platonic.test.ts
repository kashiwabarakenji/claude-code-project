import assert from 'node:assert/strict';
import {test} from 'node:test';
import {alignToFan, azimuthStep, edgeDirection, interiorAngle, polygonAt} from './fan.ts';
import {PLATONIC, circumradius, edgeLength} from './platonic.ts';
import {centroid, cross, dot, eulerCharacteristic, sub} from './polyhedra.ts';
import type {Vec3} from './polyhedra.ts';

const near = (a: number, b: number, message?: string) => assert.ok(Math.abs(a - b) < 1e-9, message ?? `${a} ≠ ${b}`);
const dist = (a: Vec3, b: Vec3) => Math.sqrt(dot(sub(a, b), sub(a, b)));
const EXPECTED: Record<string, number[]> = {
  正四面体: [4, 6, 4], 立方体: [8, 12, 6], 正八面体: [6, 12, 8], 正十二面体: [20, 30, 12], 正二十面体: [12, 30, 20],
};

for (const {name, p, q, solid} of PLATONIC) {
  test(`${name}: V, E, F と正則性 {${p}, ${q}}`, () => {
    const {vertices, edges, faces} = solid;
    assert.deepEqual([vertices.length, edges.length, faces.length], EXPECTED[name]);
    assert.equal(eulerCharacteristic(solid), 2);
    assert.equal(p * faces.length, 2 * edges.length);
    assert.equal(q * vertices.length, 2 * edges.length);
    near(1 / p + 1 / q, 1 / 2 + 1 / edges.length);
    const L = edgeLength(solid);
    edges.forEach(([a, b]) => near(dist(vertices[a], vertices[b]), L));
    vertices.forEach((v, i) => {
      near(Math.sqrt(dot(v, v)), circumradius(solid));
      assert.equal(faces.filter((f) => f.includes(i)).length, q);
    });
    faces.forEach((f) => {
      assert.equal(f.length, p);
      const c = centroid(f.map((i) => vertices[i]));
      const n = cross(sub(vertices[f[1]], vertices[f[0]]), sub(vertices[f[2]], vertices[f[0]]));
      assert.ok(dot(n, c) > 0, '外向き');
      f.forEach((i, k) => {
        near(dot(n, sub(vertices[i], c)), 0);
        const a = sub(vertices[f[(k + 1) % p]], vertices[i]);
        const b = sub(vertices[f[(k + p - 1) % p]], vertices[i]);
        near(Math.acos(dot(a, b) / (L * L)), interiorAngle(p));
      });
    });
  });

  test(`${name}: 折り上げ中も面は合同な正${p}角形で、閉じると立体の角に一致`, () => {
    for (const closure of [0, 0.3, 0.7, 1]) {
      const step = azimuthStep(p, q, closure);
      for (let k = 0; k < q; k++) {
        const pts = polygonAt(p, 1.3, edgeDirection(p, step, k * step), edgeDirection(p, step, (k + 1) * step));
        pts.forEach((v, i) => near(dist(v, pts[(i + 1) % p]), 1.3));
        const c = centroid(pts);
        pts.forEach((v) => near(dist(v, c), dist(pts[0], c)));
      }
    }
    const {origin, scale, columns} = alignToFan(solid, p, q, 1.3, 0.4);
    near(dot(cross(columns[0], columns[1]), columns[2]), 1);
    const placed = solid.vertices.map((v) => {
      const d = sub(v, origin);
      return [0, 1, 2].map((r) => scale * (columns[0][r] * d[0] + columns[1][r] * d[1] + columns[2][r] * d[2])) as unknown as Vec3;
    });
    const step = azimuthStep(p, q, 1);
    for (let k = 0; k < q; k++) {
      polygonAt(p, 1.3, edgeDirection(p, step, 0.4 + k * step), edgeDirection(p, step, 0.4 + (k + 1) * step))
        .forEach((v) => assert.ok(placed.some((w) => dist(v, w) < 1e-9)));
    }
  });
}

test('(p − 2)(q − 2) < 4 の整数解 (p, q ≥ 3) は 5 組で、PLATONIC と一致', () => {
  const found: string[] = [];
  for (let p = 3; p < 100; p++) for (let q = 3; q < 100; q++) {
    const ok = (p - 2) * (q - 2) < 4;
    assert.equal(ok, 2 * p + 2 * q > p * q); // 1/p + 1/q > 1/2
    if (ok) found.push(`${p},${q}`);
  }
  assert.deepEqual(found.sort(), PLATONIC.map(({p, q}) => `${p},${q}`).sort());
});
