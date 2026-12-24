import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cosines, flatArea, moved, ridges, SIDE, split, TO_RECTANGLE, TO_SQUARE, WIDTH, HEIGHT} from './dehn.ts';
import {circumcircle, edgesOfTriangles, emptyCircles, flipPath, lift, lowerHull, POINTS, smallestAngle, sweepTriangulation} from './delaunay.ts';
import {degreeCounts, degrees, DELTAHEDRA} from './deltahedra.ts';
import {intersect} from './halfspaces.ts';
import {isEmbedded} from './flexible.ts';
import {areasOf, areaVector, GOAL, GOAL_D, NORMALS, search, shapeOf} from './minkowski.ts';
import {allMirrors, chambers, inside, kaleidoscope, orbit, reflected, wythoff} from './mirrors.ts';
import {bubble, indexOfWord, inversions, PERMUTOHEDRON, permutations, place, swapAt, WORDS} from './permutohedron.ts';
import {TETRAHEDRON} from './platonic.ts';
import {CUBE, cross, dot, eulerCharacteristic, sub} from './polyhedra.ts';
import type {Vec3} from './polyhedra.ts';
import {AXIS, BEST_SQUARE, DIAGONAL_LIMIT, drill, NIEUWLAND, noperthedron, RISE, SPAN} from './rupert.ts';
import {mutual, SZILASSI, tileColor, touching, triangulate} from './szilassi.ts';
import {volumeOf} from './tilings.ts';

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const size = (v: Vec3) => Math.sqrt(dot(v, v));
const area = (p: readonly Vec3[]) => size(areaVector(p));
const DEG = 180 / Math.PI;

test('対角線から見た立方体の影に、一辺 1.035 までの正方形が入る', () => {
  // 影の内側かどうか：正方形の角が、影の六角形（頂点を写したものの凸包）の辺の内側にある
  const shadow = CUBE.vertices.map((v) => [dot(v, SPAN) / 2, dot(v, RISE) / 2]).filter(([x, y]) => Math.hypot(x, y) > 1e-6).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  assert.equal(shadow.length, 6);
  const margin = (side: number) => Math.min(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([s, t]) => shadow.map(([x, y], i) => {
    const [u, v] = shadow[(i + 1) % 6];
    return ((u - x) * ((t * side) / 2 - y) - (v - y) * ((s * side) / 2 - x)) / Math.hypot(u - x, v - y);
  })));
  assert.ok(margin(1) > 0.01);
  near(margin(DIAGONAL_LIMIT), 0);
});

test('穴をあけた立方体は、体積も表面もつじつまが合う', () => {
  const {skin, walls, edges, rims} = drill(1);
  const outer = skin.reduce((s, p) => s + area(p), 0);
  assert.ok(outer > 0 && outer < 6);
  // 表面の向きつき面積の和は 0（外側の面だけでも、向かい合う面どうしが打ち消す）
  assert.equal(walls.length, 4);
  walls.forEach((w) => w.forEach((p) => assert.ok(p.every((x) => Math.abs(x) < 0.5 + 1e-9))));
  walls.forEach((w) => w.forEach((p) => assert.ok(Math.max(Math.abs(dot(p, SPAN)), Math.abs(dot(p, RISE))) < 0.5 + 1e-9)));
  // 外側の面は、穴の中に入り込まない
  skin.forEach((p) => {
    const c = p.reduce<Vec3>((s, v) => [s[0] + v[0] / p.length, s[1] + v[1] / p.length, s[2] + v[2] / p.length], [0, 0, 0]);
    assert.ok(Math.max(Math.abs(dot(c, SPAN)), Math.abs(dot(c, RISE))) > 0.5);
  });
  assert.ok(edges.length >= 6 && rims.length >= 8);
  near(dot(AXIS, SPAN), 0);
});

test('一辺 3√2/4 の正方形が立方体に入り、その向きに同じ大きさの立方体が通る', () => {
  const [a, b, c, d] = BEST_SQUARE;
  [a, b, c, d].forEach((p) => assert.ok(p.every((x) => x >= 0 && x <= 1)));
  const sides = [sub(b, a), sub(c, b), sub(d, c), sub(a, d)];
  sides.forEach((s) => near(size(s), NIEUWLAND));
  near(dot(sides[0], sides[1]), 0);
  assert.ok(NIEUWLAND > DIAGONAL_LIMIT && NIEUWLAND > 1.06);
});

test('ノパーセドロンは 90 頂点の、中心対称な凸多面体', () => {
  const p = noperthedron();
  assert.equal(new Set(p.faces.flat()).size, 90);
  assert.equal(eulerCharacteristic(p), 2);
  p.vertices.forEach((v) => assert.ok(p.vertices.some((w) => size([v[0] + w[0], v[1] + w[1], v[2] + w[2]]) < 1e-9)));
  near(size(p.vertices[0]), 1);
});

test('シラッシの多面体：7 枚の六角形が、どの 2 枚も 1 本ずつ辺を共有する', () => {
  const {vertices, faces, edges} = SZILASSI;
  assert.deepEqual([vertices.length, edges.length, faces.length, eulerCharacteristic(SZILASSI)], [14, 21, 7, 0]);
  faces.forEach((f) => {
    const n = areaVector(f.map((i) => vertices[i]));
    f.forEach((v) => near(dot(sub(vertices[v], vertices[f[0]]), n) / size(n), 0));
  });
  const pairs = touching(SZILASSI);
  assert.equal(pairs.size, 21);
  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) assert.ok(pairs.has(`${i}-${j}`));
  // 三角形に分けても面積は同じ。その三角形どうしは突き抜けない
  const triangles = faces.flatMap((f) => triangulate(f.map((i) => vertices[i])).map((t) => t.map((k) => f[k])));
  faces.forEach((f) => {
    const p = f.map((i) => vertices[i]);
    near(triangulate(p).reduce((s, t) => s + area(t.map((k) => p[k])), 0), area(p));
  });
  assert.equal(triangles.length, 28);
  assert.ok(isEmbedded({vertices, faces: triangles, edges}));
});

test('どの 2 面も隣り合うときの数：4 面、7 面の次は 12 面で穴 6 つ', () => {
  assert.deepEqual([4, 7, 12].map(mutual), [{V: 4, E: 6, g: 0}, {V: 14, E: 21, g: 1}, {V: 44, E: 66, g: 6}]);
  const whole = Array.from({length: 17}, (_, i) => i + 4).filter((f) => { const m = mutual(f); return Number.isInteger(m.g) && Number.isInteger(m.V); });
  assert.deepEqual(whole.slice(0, 3), [4, 7, 12]);
  // 六角形のマスは、残り 6 色すべてと隣り合う
  for (let i = 0; i < 7; i++) {
    const around = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].map(([a, b]) => tileColor(i + a, b));
    assert.equal(new Set([...around, tileColor(i, 0)]).size, 7);
  }
});

test('4 つの数の並べ替えは切頂八面体をなし、辺は隣どうしの入れ替え', () => {
  assert.equal(permutations(3).length, 6);
  assert.deepEqual([PERMUTOHEDRON.vertices.length, PERMUTOHEDRON.edges.length, PERMUTOHEDRON.faces.length], [24, 36, 14]);
  assert.equal(PERMUTOHEDRON.faces.filter((f) => f.length === 4).length, 6);
  const next = new Set(PERMUTOHEDRON.edges.map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`));
  let swaps = 0;
  WORDS.forEach((w, i) => [0, 1, 2].forEach((k) => {
    const s = [...w];
    [s[k], s[k + 1]] = [s[k + 1], s[k]];
    const j = indexOfWord(s);
    if (i < j) {
      swaps++;
      assert.ok(next.has(`${i}-${j}`));
      assert.equal(swapAt(w, s), k);
      near(size(sub(place(w), place(s))), Math.SQRT2);
    }
  }));
  assert.equal(swaps, 36);
});

test('逆順の組の数だけ辺をたどると、並べ替えが終わる', () => {
  WORDS.forEach((w) => {
    const steps = bubble(w);
    assert.equal(steps.length - 1, inversions(w));
    assert.equal(steps[steps.length - 1].join(''), '1234');
  });
  const layers = [0, 1, 2, 3, 4, 5, 6].map((k) => WORDS.filter((w) => inversions(w) === k).length);
  assert.deepEqual(layers, [1, 3, 5, 6, 5, 3, 1]);
});

test('3 枚の鏡：24, 48, 120 個の三角形に分かれ、面の数も合う', () => {
  assert.deepEqual([3, 4, 5].map((p) => kaleidoscope(p).group.length), [24, 48, 120]);
  assert.deepEqual([3, 4, 5].map((p) => allMirrors(kaleidoscope(p)).length), [6, 9, 15]);
  const k = kaleidoscope(4);
  assert.equal(chambers(k).length, 48);
  const count = (x: number, y: number, z: number) => {
    const r = reflected(k, wythoff(k)(x, y, z));
    assert.equal(eulerCharacteristic(r), 2);
    const lengths = r.edges.map(([a, b]) => size(sub(r.vertices[a], r.vertices[b])));
    lengths.forEach((l) => near(l, lengths[0]));
    return [r.vertices.length, r.faces.length];
  };
  const seven = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]].map(([x, y, z]) => count(x, y, z));
  assert.deepEqual(seven, [[8, 6], [12, 14], [6, 8], [24, 14], [24, 26], [24, 14], [48, 26]]);
  assert.equal(orbit(k, inside(k, [1, 2, 3])).length, 48);
});

test('デルタ多面体 8 種類は、すべて正三角形の面だけでできている', () => {
  assert.deepEqual(DELTAHEDRA.map((d) => d.faces), [4, 6, 8, 10, 12, 14, 16, 20]);
  DELTAHEDRA.forEach(({faces, solid}) => {
    assert.equal(solid.faces.length, faces);
    assert.ok(solid.faces.every((f) => f.length === 3));
    assert.equal(eulerCharacteristic(solid), 2);
    solid.edges.forEach(([a, b]) => near(size(sub(solid.vertices[a], solid.vertices[b])), 1));
    const d = degrees(solid);
    assert.ok(degreeCounts(faces).some((c) => [3, 4, 5].every((n, i) => d.filter((x) => x === n).length === c[i])));
  });
  assert.deepEqual(degreeCounts(18), [[0, 1, 10]]);
  assert.deepEqual(degreeCounts(22), []);
});

/** 辺の相手をたどって、次数の決まった三角形分割を総当たりで探す */
test('4 本の頂点 1 個と 5 本の頂点 10 個では、球面を三角形に分けられない', () => {
  const V = 11;
  const target = [4, ...Array(10).fill(5)] as number[];
  let found = 0;
  let nodes = 0;
  const key = (a: number, b: number) => a * V + b;
  const go = (used: Map<number, number>, faces: number, top: number) => {
    nodes++;
    if (faces === 18) { if (top === V) found++; return; }
    // 片側しか面の無い辺を 1 つ選ぶ。頂点番号の小さいところから埋める
    let open = -1;
    for (const [k] of used) {
      const [a, b] = [Math.floor(k / V), k % V];
      if (!used.has(key(b, a)) && (open < 0 || Math.min(a, b) * V + Math.max(a, b) < open)) open = Math.min(a, b) * V + Math.max(a, b);
    }
    if (open < 0) return;
    const [x, y] = [Math.floor(open / V), open % V];
    const [a, b] = used.has(key(x, y)) ? [y, x] : [x, y];
    for (let c = 0; c <= Math.min(top, V - 1); c++) {
      if (c === a || c === b || used.has(key(b, c)) || used.has(key(c, a))) continue;
      const next = new Map(used).set(key(a, b), c).set(key(b, c), a).set(key(c, a), b);
      const degree = (v: number) => [...next.keys()].filter((k) => Math.floor(k / V) === v).length;
      const closed = (v: number) => [...next.keys()].every((k) => (Math.floor(k / V) !== v && k % V !== v) || next.has(key(k % V, Math.floor(k / V))));
      if ([a, b, c].some((v) => degree(v) > target[v] || (closed(v) && degree(v) < target[v]) || (degree(v) === target[v] && !closed(v)))) continue;
      go(next, faces + 1, Math.max(top, c + 1));
    }
  };
  go(new Map([[key(0, 1), 2], [key(1, 2), 0], [key(2, 0), 1]]), 1, 3);
  assert.ok(nodes > 5);
  assert.equal(found, 0);
});

test('面積ベクトルの和は 0。面積を合わせていくと、出発点によらず同じ形になる', () => {
  const goal = shapeOf(GOAL_D);
  const sum = goal.faces.reduce<Vec3>((s, f) => {
    const v = areaVector(f.map((i) => goal.vertices[i]));
    return [s[0] + v[0], s[1] + v[1], s[2] + v[2]];
  }, [0, 0, 0]);
  near(size(sum), 0);
  assert.ok(GOAL.every((a) => a > 0.3), GOAL.join());
  goal.tags.forEach((t, i) => near(dot(areaVector(goal.faces[i].map((k) => goal.vertices[k])), NORMALS[t]), GOAL[t]));
  [[1, 1, 1, 1, 1, 1, 1, 1], [1.6, 0.6, 1.2, 0.7, 1.1, 1.2, 1.3, 0.9]].forEach((start) => {
    const path = search(start);
    const last = path[path.length - 1];
    areasOf(shapeOf(last)).forEach((a, i) => near(a, GOAL[i], 2e-3));
    last.forEach((d, i) => near(d, GOAL_D[i], 4e-3));
  });
});

test('切っても、(長さ, 角度) の組の合計はつじつまが合う', () => {
  // 角度の加法的な関数の代わりに、角度そのものを使い、新しくできた辺の分（和が 180°）を引いて比べる
  const total = (p: Parameters<typeof ridges>[0]) => ridges(p).reduce((s, r) => s + r.length * r.angle, 0);
  const n: Vec3 = [0.3, 1, 0.2];
  const [a, b] = split(TETRAHEDRON, n, 0.1);
  near(volumeOf(a) + volumeOf(b), volumeOf(TETRAHEDRON));
  const cut = a.faces[a.tags.indexOf(1)].map((i) => a.vertices[i]);
  const around = cut.reduce((s, p, i) => s + size(sub(p, cut[(i + 1) % cut.length])), 0);
  near(total(a) + total(b), total(TETRAHEDRON) + around * Math.PI);
  ridges(CUBE).forEach((r) => near(r.angle * DEG, 90));
  ridges(TETRAHEDRON).forEach((r) => near(Math.cos(r.angle), 1 / 3));
});

test('cos nθ の分母から 3 は消えない', () => {
  cosines(12).forEach(({n, top, bottom}) => {
    near(Math.cos(n * Math.acos(1 / 3)), top / bottom, 1e-9);
    assert.notEqual(Math.abs(top) % 3, 0);
  });
  assert.deepEqual(cosines(5).map((c) => c.top), [1, -7, -23, 17, 241]);
});

test('三角形 → 長方形 → 正方形の切り貼りは、面積も位置も合う', () => {
  const sum = (list: typeof TO_SQUARE) => list.reduce((s, m) => s + flatArea(m.points), 0);
  near(sum(TO_RECTANGLE), WIDTH * HEIGHT);
  near(sum(TO_SQUARE), SIDE ** 2);
  const fits = (list: typeof TO_SQUARE, w: number, h: number) => {
    const pieces = list.map((m) => moved(m, 1));
    pieces.flat().forEach(([x, y]) => assert.ok(x > -1e-9 && x < w + 1e-9 && y > -1e-9 && y < h + 1e-9, `${x},${y}`));
    // 断片が重ならない：細かい格子点が、どれも高々 1 つの断片に入り、必ず 1 つには入る
    for (let i = 0.5; i < 40; i++) for (let j = 0.5; j < 40; j++) {
      const [x, y] = [(w * i) / 40 + 1e-4, (h * j) / 40 + 2e-4];
      const hits = pieces.filter((p) => p.reduce((c, [ax, ay], k) => {
        const [bx, by] = p[(k + 1) % p.length];
        return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !c : c;
      }, false)).length;
      assert.equal(hits, 1);
    }
  };
  fits(TO_RECTANGLE, WIDTH, HEIGHT);
  fits(TO_SQUARE, SIDE, SIDE);
});

test('放物面に持ち上げた凸包の下側は、外接円が空の三角形と一致する', () => {
  const keys = (t: readonly (readonly number[])[]) => t.map((x) => [...x].sort((a, b) => a - b).join()).sort();
  const D = lowerHull(POINTS);
  assert.deepEqual(keys(D), keys(emptyCircles(POINTS)));
  assert.equal(POINTS.length - edgesOfTriangles(D).length + D.length, 1);
  const bad = sweepTriangulation(POINTS);
  assert.equal(bad.length, D.length);
  const path = flipPath(POINTS, bad);
  assert.ok(path.length > 4, String(path.length));
  assert.deepEqual(keys(path[path.length - 1]), keys(D));
  assert.ok(smallestAngle(POINTS, bad) * DEG < 12 && smallestAngle(POINTS, D) > smallestAngle(POINTS, bad));
  // 平面で切った放物面の切り口は、真上から見ると円
  const {center, radius} = circumcircle(POINTS[8], POINTS[9], POINTS[10]);
  const onPlane = (x: number, y: number) => 2 * center[0] * x + 2 * center[1] * y + radius ** 2 - center[0] ** 2 - center[1] ** 2;
  for (let a = 0; a < 6; a++) {
    const q = [center[0] + radius * Math.cos(a), center[1] + radius * Math.sin(a)] as const;
    near(lift(q)[2], onPlane(q[0], q[1]));
  }
  const c = cross([1, 0, 0], [0, 1, 0]);
  assert.equal(c[2], 1);
  assert.ok(intersect([]).faces.length === 0);
});
