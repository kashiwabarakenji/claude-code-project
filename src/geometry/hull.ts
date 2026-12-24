import {unit} from './halfspaces.ts';
import {centroid, cross, dot, edgesFromFaces, sub} from './polyhedra.ts';
import type {Face, Polyhedron, Vec3} from './polyhedra.ts';

/** 平面 n 上の点を、n の先から見て反時計回りに並べる */
export const around = (points: readonly Vec3[], ids: readonly number[], n: Vec3): number[] => {
  const c = centroid(ids.map((i) => points[i]));
  const u = unit(sub(points[ids[0]], c));
  const w = cross(unit(n), u);
  const angle = (i: number) => Math.atan2(dot(sub(points[i], c), w), dot(sub(points[i], c), u));
  return [...ids].sort((a, b) => angle(a) - angle(b));
};

/** 点の凸包。同じ平面に乗る点は 1 つの面にまとめる（どの点も頂点になる場合に使う） */
export const hull = (points: readonly Vec3[]): Polyhedron => {
  const faces = new Map<string, Face>();
  const count = points.length;
  for (let i = 0; i < count; i++)
    for (let j = i + 1; j < count; j++)
      for (let k = j + 1; k < count; k++) {
        const raw = cross(sub(points[j], points[i]), sub(points[k], points[i]));
        if (dot(raw, raw) < 1e-12) continue;
        const n = unit(raw);
        const d = dot(n, points[i]);
        let side = 0;
        const on: number[] = [];
        let supporting = true;
        for (let v = 0; v < count && supporting; v++) {
          const h = dot(n, points[v]) - d;
          if (Math.abs(h) < 1e-7) on.push(v);
          else if (side === 0) side = Math.sign(h);
          else supporting = Math.sign(h) === side;
        }
        if (supporting && !faces.has(on.join())) faces.set(on.join(), around(points, on, side < 0 ? n : [-n[0], -n[1], -n[2]]));
      }
  const list = [...faces.values()];
  return {vertices: points, faces: list, edges: edgesFromFaces(points, list)};
};
