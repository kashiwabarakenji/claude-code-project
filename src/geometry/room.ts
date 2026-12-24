import type {Vec3} from './polyhedra.ts';

/** 長さ 30、幅 12、高さ 12 の部屋。クモは手前の壁の上から 1、ハエは奥の壁の下から 1 にいる */
export const ROOM = {length: 30, side: 12};
const [L, W] = [ROOM.length, ROOM.side];
export const SPIDER: Vec3 = [0, 11, 6];
export const FLY: Vec3 = [L, 1, 6];

/** 壁。x は長さ、y は高さ、z は幅。corners は順にたどった四隅 */
export type Wall = 'start' | 'end' | 'ceiling' | 'floor' | 'side';
export const WALLS: Record<Wall, readonly Vec3[]> = {
  start: [[0, 0, 0], [0, W, 0], [0, W, W], [0, 0, W]],
  end: [[L, 0, 0], [L, W, 0], [L, W, W], [L, 0, W]],
  ceiling: [[0, W, 0], [L, W, 0], [L, W, W], [0, W, W]],
  floor: [[0, 0, 0], [L, 0, 0], [L, 0, W], [0, 0, W]],
  side: [[0, 0, W], [L, 0, W], [L, W, W], [0, W, W]],
};

export type Flat = readonly [number, number];
type Placed = {wall: Wall; /** 平面での四隅 */ flat: Flat[]};
const eq = (a: Vec3, b: Vec3) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);

/** 四角形の壁の中の点を、四隅の位置から線形に求める */
const inWall = (wall: Wall, corners: readonly (readonly number[])[], p: Vec3): number[] => {
  const [a, b, , d] = WALLS[wall];
  const coordinate = (to: Vec3) => {
    const e = to.map((x, i) => x - a[i]);
    const s = e.reduce((t, x) => t + x * x, 0);
    return e.reduce((t, x, i) => t + x * (p[i] - a[i]), 0) / s;
  };
  const [u, v] = [coordinate(b), coordinate(d)];
  return corners[0].map((x, i) => x + (corners[1][i] - x) * u + (corners[3][i] - x) * v);
};

/** 壁を順に、共有する辺でつないで平面に広げる */
export const unroll = (walls: readonly Wall[]): Placed[] => {
  const placed: Placed[] = [{wall: walls[0], flat: [[0, 0], [0, W], [-W, W], [-W, 0]]}];
  walls.slice(1).forEach((wall) => {
    const last = placed[placed.length - 1];
    const before = WALLS[last.wall];
    const now = WALLS[wall];
    const shared = now.filter((p) => before.some((q) => eq(p, q)));
    const [p, q] = shared.map((s) => last.flat[before.findIndex((x) => eq(x, s))]);
    const size = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const along = [(q[0] - p[0]) / size, (q[1] - p[1]) / size];
    let normal = [-along[1], along[0]];
    const center = [0, 1].map((k) => last.flat.reduce((s, c) => s + c[k], 0) / 4);
    if ((center[0] - p[0]) * normal[0] + (center[1] - p[1]) * normal[1] > 0) normal = [-normal[0], -normal[1]];
    const axis = shared[1].map((x, i) => (x - shared[0][i]) / size);
    placed.push({
      wall,
      flat: now.map((c): Flat => {
        const r = c.map((x, i) => x - shared[0][i]);
        const u = r.reduce((s, x, i) => s + x * axis[i], 0);
        const v = Math.sqrt(Math.max(0, r.reduce((s, x) => s + x * x, 0) - u * u));
        return [p[0] + along[0] * u + normal[0] * v, p[1] + along[1] * u + normal[1] * v];
      }),
    });
  });
  return placed;
};

export type Route = {walls: readonly Wall[]; placed: Placed[]; from: Flat; to: Flat; length: number; /** 壁の境目で折れる、部屋の中の点 */ bends: Vec3[]; /** 直線が実際に各壁を通るか */ valid: boolean};

/** 広げた平面で、クモとハエを直線で結ぶ */
export const routeThrough = (walls: readonly Wall[]): Route => {
  const placed = unroll(walls);
  const from = inWall(walls[0], placed[0].flat, SPIDER) as unknown as Flat;
  const to = inWall(walls[walls.length - 1], placed[placed.length - 1].flat, FLY) as unknown as Flat;
  const d = [to[0] - from[0], to[1] - from[1]];
  let valid = true;
  const bends = placed.slice(1).map(({wall, flat}, i): Vec3 => {
    const before = placed[i];
    const shared = WALLS[wall].flatMap((c, k) => (WALLS[before.wall].some((x) => eq(x, c)) ? [k] : []));
    const [p, q] = shared.map((k) => flat[k]);
    const e = [q[0] - p[0], q[1] - p[1]];
    const det = d[0] * -e[1] + e[0] * d[1];
    const s = (d[0] * (p[1] - from[1]) - d[1] * (p[0] - from[0])) / det;
    if (!(s >= -1e-9 && s <= 1 + 1e-9)) valid = false;
    const [a, b] = shared.map((k) => WALLS[wall][k]);
    return a.map((x, k) => x + (b[k] - x) * s) as unknown as Vec3;
  });
  return {walls, placed, from, to, length: Math.hypot(d[0], d[1]), bends, valid};
};

/** 天井だけ、天井と横の壁、天井・横の壁・床を通る道 */
export const ROUTES = [
  routeThrough(['start', 'ceiling', 'end']),
  routeThrough(['start', 'ceiling', 'side', 'end']),
  routeThrough(['start', 'ceiling', 'side', 'floor', 'end']),
];

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const size = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);
/** p を、点 o を通る向き k（単位ベクトル）の軸のまわりに回す */
const revolve = (p: Vec3, o: Vec3, k: Vec3, angle: number): Vec3 => {
  const v = minus(p, o);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const d = (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]) * (1 - c);
  const x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [0, 1, 2].map((i) => o[i] + v[i] * c + x[i] * s + k[i] * d) as unknown as Vec3;
};
const center = (points: readonly Vec3[]): Vec3 => [0, 1, 2].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length) as unknown as Vec3;

/** 部屋の壁を、境目をちょうつがいにして開く。open = 0 で部屋、1 で平ら（start の壁の平面） */
export const openRoom = ({walls, bends}: Route, open: number): {walls: {wall: Wall; points: Vec3[]}[]; path: Vec3[]} => {
  const hinges = walls.slice(1).map((wall, i) => {
    const [a, b] = WALLS[wall].filter((p) => WALLS[walls[i]].some((q) => eq(p, q)));
    const length = size(minus(b, a));
    const axis = minus(b, a).map((x) => x / length) as unknown as Vec3;
    const [own, before] = [center(WALLS[wall]), center(WALLS[walls[i]])];
    const reach = (sign: number) => size(minus(revolve(own, a, axis, (sign * Math.PI) / 2), before));
    return {o: a, axis, angle: ((reach(1) > reach(-1) ? 1 : -1) * Math.PI) / 2};
  });
  // k 番目の壁は、自分より手前のちょうつがいすべてで回る
  const move = (p: Vec3, k: number) => hinges.slice(0, k).reduceRight((q, h) => revolve(q, h.o, h.axis, h.angle * open), p);
  const last = walls.length - 1;
  return {
    walls: walls.map((wall, k) => ({wall, points: WALLS[wall].map((p) => move(p, k))})),
    path: [SPIDER, ...bends.map((p, k) => move(p, k + 1)), move(FLY, last)],
  };
};
