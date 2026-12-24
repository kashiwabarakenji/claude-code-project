import assert from 'node:assert/strict';
import {test} from 'node:test';
import {adjacency, arrange, discArrangement, DISCS, FIVE, FOUR, graphOf, greedy, lineArrangement, LINES, paint, regions, SEVEN, SIX, THREE, zoneFace} from './circles.ts';
import {areaVector} from './minkowski.ts';
import {cross, dot, sub} from './polyhedra.ts';
import type {Vec3} from './polyhedra.ts';

const proper = (edges: readonly (readonly [number, number])[], color: readonly number[]) => edges.every(([a, b]) => color[a] !== color[b] && color[a] >= 0 && color[b] >= 0);

test('大円 n 本の配置：頂点 n(n−1)、辺 2n(n−1)、面 n(n−1)+2 で、3 色で塗れる', () => {
  for (const normals of [THREE, FOUR, FIVE, SIX, SEVEN]) {
    const a = arrange(normals);
    const n = normals.length;
    const faces = regions(a);
    assert.deepEqual([a.vertices.length, a.edges.length, faces.length], [n * (n - 1), 2 * n * (n - 1), n * (n - 1) + 2]);
    adjacency(graphOf(a)).forEach((list) => assert.equal(list.length, 4));
    // オイラーの定理から、三角形は 8 枚以上
    assert.equal(faces.reduce((s, f) => s + 4 - f.length, 0), 8);
    assert.ok(faces.filter((f) => f.length === 3).length >= 8);
    assert.equal(paint(graphOf(a), 2), null);
    const color = paint(graphOf(a));
    assert.ok(color && proper(graphOf(a).edges, color));
    // どの 3 本も 1 点で交わらない
    a.vertices.forEach(({at, circles}) => normals.forEach((m, k) => assert.ok(circles.includes(k) || Math.abs(dot(m, at)) > 1e-3)));
  }
});

test('ランダムな大円の配置も 3 色で塗れる', () => {
  let seed = 11;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647 - 0.5;
  for (let i = 0; i < 60; i++) {
    const a = arrange(Array.from({length: 4 + (i % 8)}, (): Vec3 => [random(), random(), random()]));
    const color = paint(graphOf(a));
    assert.ok(color && proper(graphOf(a).edges, color));
  }
});

test('ゾーン多面体の面は交点と対応し、弧で結ばれた交点の面は辺を共有する', () => {
  const a = arrange(FIVE);
  const faces = a.vertices.map((_, v) => zoneFace(a, v));
  const near = (p: Vec3, q: Vec3) => dot(sub(p, q), sub(p, q)) < 1e-12;
  a.edges.forEach(({ends: [v, w]}) => assert.equal(faces[v].filter((p) => faces[w].some((q) => near(p, q))).length, 2));
  // 面は外を向き、表面が閉じている
  const total = faces.reduce<Vec3>((s, f, v) => {
    const n = areaVector(f);
    const k = Math.sign(dot(n, a.vertices[v].at));
    assert.ok(Math.abs(dot(cross(n, a.vertices[v].at), [1, 1, 1])) < 1e-9);
    return [s[0] + n[0] * k, s[1] + n[1] * k, s[2] + n[2] * k];
  }, [0, 0, 0]);
  assert.ok(Math.hypot(...total) < 1e-9);
});

test('平面の直線は、左から順に塗れば必ず 3 色で足りる', () => {
  const g = lineArrangement(LINES);
  assert.equal(g.count, 15);
  const next = adjacency(g);
  next.forEach((list, v) => assert.ok(list.filter((w) => w < v).length <= 2));
  assert.equal(greedy(g, g.vertices.map((_, i) => i)).stuck, null);
});

test('球面では、上から順に塗ると行き詰まることがある', () => {
  const a = arrange(SEVEN);
  const order = a.vertices.map((_, i) => i).sort((i, j) => a.vertices[j].at[1] - a.vertices[i].at[1]);
  const {color, stuck} = greedy(graphOf(a), order);
  assert.ok(stuck !== null && order.indexOf(stuck) > 25);
  assert.equal(new Set(adjacency(graphOf(a))[stuck].map((v) => color[v]).filter((c) => c >= 0)).size, 3);
});

test('大円でない 5 つの円には、4 色必要な配置がある', () => {
  const g = discArrangement(DISCS);
  assert.equal(g.count, 20);
  assert.equal(paint(g, 3), null);
  const four = paint(g, 4);
  assert.ok(four && proper(g.edges, four));
});
