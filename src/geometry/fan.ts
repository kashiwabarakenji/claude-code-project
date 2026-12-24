import {cross, dot, sub} from './polyhedra.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';
import {edgeLength} from './platonic.ts';

/**
 * 1 頂点（原点）に集まる正 p 角形の「扇」を、面を変形させずに折り上げる計算。
 *
 * 隣り合う辺の方位角の差を φ とする。面は剛体なので、辺どうしの角は常に内角 α のまま。
 * このとき辺と鉛直軸のなす角 θ は sin θ = sin(α/2) / sin(φ/2) で決まる。
 * φ = α のとき平ら（θ = 90°）、φ = 2π/q のときすき間が閉じて立体の角になる。
 */
export const interiorAngle = (p: number) => Math.PI * (1 - 2 / p);

/** closure: 0 = 平ら, 1 = すき間が閉じた状態 */
export const azimuthStep = (p: number, q: number, closure: number) => {
  const flat = interiorAngle(p);
  return flat + ((2 * Math.PI) / q - flat) * closure;
};

export const edgeDirection = (p: number, step: number, azimuth: number): Vec3 => {
  const sin = Math.min(1, Math.sin(interiorAngle(p) / 2) / Math.sin(step / 2));
  const cos = Math.sqrt(1 - sin * sin);
  return [sin * Math.cos(azimuth), -cos, sin * Math.sin(azimuth)];
};

const combine = (a: number, u: Vec3, b: number, v: Vec3): Vec3 => [
  a * u[0] + b * v[0],
  a * u[1] + b * v[1],
  a * u[2] + b * v[2],
];

/** 単位ベクトル u, v が張る平面で、u から v へ角 t だけ回した単位ベクトル */
export const between = (u: Vec3, v: Vec3, t: number): Vec3 => {
  const c = dot(u, v);
  const s = Math.sqrt(1 - c * c);
  return combine(Math.cos(t) - (Math.sin(t) * c) / s, u, Math.sin(t) / s, v);
};

/** 原点を 1 頂点とし、そこから u, v 方向に辺が出る一辺 side の正 p 角形 */
export const polygonAt = (p: number, side: number, u: Vec3, v: Vec3): Vec3[] => {
  const points: Vec3[] = [[0, 0, 0]];
  for (let k = 0; k < p - 1; k++) {
    points.push(combine(1, points[k], side, between(u, v, (k * 2 * Math.PI) / p)));
  }
  return points;
};

/**
 * 閉じた扇にぴったり重なるように solid を置く変換。
 * v ↦ scale · R (v − v0)。R は列優先の 3×3 回転行列
 */
export const alignToFan = (solid: Polyhedron, p: number, q: number, side: number, azimuth: number) => {
  const step = azimuthStep(p, q, 1);
  const e0 = edgeDirection(p, step, azimuth);
  const e1 = edgeDirection(p, step, azimuth + step);
  const v0 = solid.vertices[0];
  const face = solid.faces.find((f) => f.includes(0))!;
  const at = face.indexOf(0);
  const length = edgeLength(solid);
  const toward = (i: number) => {
    const d = sub(solid.vertices[face[(i + face.length) % face.length]], v0);
    return combine(1 / length, d, 0, d);
  };
  let [u, w] = [toward(at + 1), toward(at - 1)];
  // 扇の軸（上）と立体の外向き (v0) が一致する向きの組を選び、鏡像になるのを避ける
  const up: Vec3 = [0, 1, 0];
  if (dot(cross(u, w), v0) * dot(cross(e0, e1), up) < 0) [u, w] = [w, u];

  const frame = (a: Vec3, b: Vec3): [Vec3, Vec3, Vec3] => {
    const y = between(a, b, Math.PI / 2);
    return [a, y, cross(a, y)];
  };
  const from = frame(u, w);
  const to = frame(e0, e1);
  const column = (j: number): Vec3 => [0, 1, 2].map((r) =>
    to[0][r] * from[0][j] + to[1][r] * from[1][j] + to[2][r] * from[2][j],
  ) as unknown as Vec3;
  return {origin: v0, scale: side / length, columns: [column(0), column(1), column(2)] as const};
};
