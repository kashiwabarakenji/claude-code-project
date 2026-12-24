import {unit} from '../geometry/halfspaces';
import {dot, sub} from '../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../geometry/polyhedra';
import {middle, segmentsOf, Bars, pointsOf, Sheet} from './kit';
import {COLORS} from '../theme';

/** 1 本の辺を z 軸に、片方の面を x 軸の向きに置いた立体と、その辺での二面角 */
export const onEdge = (solid: Polyhedron, edge = 0): {solid: Polyhedron; angle: number; reach: number} => {
  const [a, b] = solid.edges[edge].map((i) => solid.vertices[i]);
  const m = middle([a, b]);
  const u = unit(sub(b, a));
  const inward = solid.faces
    .filter((f) => f.includes(solid.edges[edge][0]) && f.includes(solid.edges[edge][1]))
    .map((f) => {
      const d = sub(middle(f.map((i) => solid.vertices[i])), m);
      const k = dot(d, u);
      return unit([d[0] - u[0] * k, d[1] - u[1] * k, d[2] - u[2] * k]);
    });
  const [x, other] = inward;
  const c = dot(x, other);
  const y = unit([other[0] - x[0] * c, other[1] - x[1] * c, other[2] - x[2] * c]);
  const vertices = solid.vertices.map((v): Vec3 => {
    const d = sub(v, m);
    return [dot(d, x), dot(d, y), dot(d, u)];
  });
  return {solid: {...solid, vertices}, angle: Math.acos(c), reach: Math.max(...vertices.map((v) => Math.hypot(v[0], v[1])))};
};

/** 1 本の辺のまわりに、同じ立体を順に並べる。grow は出てくる度合い（0〜count） */
export const Around = ({placed, count, colors, grow = count, scale, opacity = 0.42}: {placed: ReturnType<typeof onEdge>; count: number; colors: readonly string[]; grow?: number; scale: number; opacity?: number}) => (
  <>
    {Array.from({length: count}, (_, i) => {
      const p = Math.max(0, Math.min(1, grow - i));
      if (p <= 0.01) return null;
      return (
        <group key={i} rotation={[0, 0, placed.angle * (i - 1 + p)]}>
          {placed.solid.faces.map((_f, k) => <Sheet key={k} points={pointsOf(placed.solid, k)} color={colors[i % colors.length]} opacity={opacity * p} />)}
          <Bars segments={segmentsOf(placed.solid)} radius={(0.018 * p) / scale} color={COLORS.text} />
        </group>
      );
    })}
    <Bars segments={[[[0, 0, Math.min(...placed.solid.vertices.map((v) => v[2]))], [0, 0, Math.max(...placed.solid.vertices.map((v) => v[2]))]]]} radius={0.04 / scale} color={COLORS.yellow} glow={0.3} />
  </>
);
