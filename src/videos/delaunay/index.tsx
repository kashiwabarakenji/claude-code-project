import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {circumcircle, edgesOfTriangles, flipPath, lift, lowerHull, POINTS, smallestAngle, sweepTriangulation} from '../../geometry/delaunay';
import type {Point, Triangle} from '../../geometry/delaunay';
import type {Vec3} from '../../geometry/polyhedra';
import {Bars, Box, Caption, Dots, mix, mixVec, Panel, ROSE, Sheet, Stage, Step, VIOLET} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp, Sup} from '../../narrated/parts';
import {loop} from '../../narrated/shapes';
import {euler, Overlay, Posed} from '../../narrated/space';
import type {Pose} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const PATH = flipPath(POINTS, sweepTriangulation(POINTS));
const BEST = lowerHull(POINTS);
const HUES = ['#60a5fa', '#22d3ee', '#a78bfa', '#34d399', '#818cf8', '#2dd4bf', '#38bdf8'];
const degrees = (r: number) => (r * 180) / Math.PI;

/* ---------- 真上から見た図 ---------- */
const flat = ([x, y]: Point) => ({x: 576 + x * 355, y: 440 - y * 355});
const Tiles = ({triangles, opacity = 1, thin = 0}: {triangles: readonly Triangle[]; opacity?: number; thin?: number}) => (
  <g opacity={opacity}>
    {triangles.map((t, i) => {
      const bad = degrees(smallestAngle(POINTS, [t])) < 20;
      return <polygon key={i} points={t.map((v) => flat(POINTS[v])).map((p) => `${p.x},${p.y}`).join(' ')} fill={bad && thin > 0.5 ? ROSE : COLORS.blue} fillOpacity={bad ? mix(0.22, 0.6, thin) : 0.22} stroke={COLORS.text} strokeWidth={5} strokeLinejoin="round" />;
    })}
  </g>
);
const Pins = ({lit = () => false}: {lit?: (i: number) => boolean}) => (
  <>{POINTS.map((p, i) => <circle key={i} cx={flat(p).x} cy={flat(p).y} r={lit(i) ? 17 : 13} fill={lit(i) ? COLORS.yellow : COLORS.cyan} stroke={COLORS.bg} strokeWidth={4} />)}</>
);

const Points = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const shows = [0, 5, 8, 6, 0];
  const from = t('a1', 0.3);
  const step = 40;
  const k = Math.min(shows.length - 1, Math.max(0, Math.floor((frame - from) / step)));
  const p = k === 0 ? 1 : ramp(frame, from + k * step, 10);
  const on = ramp(frame, from, 16);
  return (
    <>
      <Overlay>
        {k > 0 && p < 1 ? <Tiles triangles={PATH[shows[k - 1]]} opacity={1 - p} /> : null}
        <Tiles triangles={PATH[shows[k]]} opacity={on * p} thin={ramp(frame, t('a2', 0.5), 18)} />
        <Pins />
      </Overlay>
      <Panel title="点を三角形でつなぐ">
        <Step at={10} top={186} size={72} style={{fontWeight: 900, color: COLORS.yellow}}>どれが良い？</Step>
        <Step at={t('a1', 0.35)} top={356} size={46}>点は同じ、つなぎ方はいろいろ</Step>
        <Step at={t('a2', 0.05)} top={440} size={44}>地形、部品の形、CG の計算</Step>
        <Box at={t('a2', 0.5)} top={554} height={150} size={48} color={ROSE}>細長い三角形は、<br />できるだけ避けたい</Box>
      </Panel>
    </>
  );
};

/* ---------- 放物面 ---------- */
/** 平面の (x, y) を床に、高さを上に */
const place = ([x, y]: Point, h: number): Vec3 => [x, h, -y];
const up = (p: Point) => place(p, lift(p)[2]);
const R = 1.32;
const Bowl = ({opacity}: {opacity: number}) => {
  if (opacity <= 0.005) return null;
  const rows = 26;
  const columns = 72;
  const position: number[] = [];
  const at = (i: number, j: number) => {
    const r = (R * i) / rows;
    const a = (2 * Math.PI * j) / columns;
    return [r * Math.cos(a), r * r, r * Math.sin(a)];
  };
  for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) position.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
  return (
    <>
      <mesh>
        <bufferGeometry onUpdate={(g) => g.computeVertexNormals()}>
          <bufferAttribute attach="attributes-position" args={[new Float32Array(position), 3]} />
        </bufferGeometry>
        <meshBasicMaterial color={VIOLET} transparent opacity={0.16 * opacity} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {[0.44, 0.88, R].map((r) => <Bars key={r} segments={ring([0, 0], r).map(([a, b]) => [up(a), up(b)] as const)} radius={0.007 * opacity} color="#7c6bd6" />)}
    </>
  );
};
const ring = ([cx, cy]: Point, r: number, n = 64): [Point, Point][] => {
  const at = (k: number): Point => [cx + r * Math.cos((2 * Math.PI * k) / n), cy + r * Math.sin((2 * Math.PI * k) / n)];
  return Array.from({length: n}, (_, k) => [at(k), at(k + 1)]);
};
const FLOOR = -0.55;
const floor = (p: Point) => place(p, FLOOR);
const view = (turn: number, tilt = 0.42): Pose => ({turn: euler(tilt, turn), scale: 1.1, position: [0, -0.52, 0]});
const Ground = ({opacity = 1}: {opacity?: number}) => (
  <Sheet points={[[-1.14, FLOOR - 0.01, -1.14], [1.14, FLOOR - 0.01, -1.14], [1.14, FLOOR - 0.01, 1.14], [-1.14, FLOOR - 0.01, 1.14]]} color="#334155" opacity={0.5 * opacity} />
);
const HULL_EDGES = edgesOfTriangles(BEST);

const Lift = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const rise = (i: number) => ramp(frame, t('b1', 0.22) + i * 4, 44);
  const wrap = ramp(frame, t('b2', 0.25), 40);
  const fall = ramp(frame, t('b3', 0.05), 50);
  const face = (k: number) => ramp(frame, t('b2', 0.25) + k * 8, 20);
  const over = ramp(frame, t('b3', 0.2), 70);
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(mix(0.42, 0.92, over), 0.35 + 0.0045 * frame), scale: mix(1.1, 1.02, over), position: [0, mix(-0.52, -0.22, over), 0]}}>
          <Ground />
          <Bowl opacity={ramp(frame, t('b1', 0.5), 30) * (1 - fall)} />
          <Bars segments={POINTS.map((p, i) => [floor(p), mixVec(floor(p), up(p), rise(i))] as const)} radius={0.006 * (1 - fall)} color={COLORS.muted} />
          {BEST.map((tri, k) => (
            <group key={k}>
              <Sheet points={tri.map((v) => up(POINTS[v]))} color={HUES[k % HUES.length]} opacity={0.62 * face(k) * mix(1, 0.4, fall)} />
              <Sheet points={tri.map((v) => mixVec(up(POINTS[v]), floor(POINTS[v]), fall))} color={HUES[k % HUES.length]} opacity={fall > 0 ? 0.6 : 0} />
            </group>
          ))}
          <Bars segments={HULL_EDGES.map(([a, b]) => [up(POINTS[a]), up(POINTS[b])] as const)} radius={0.013 * wrap} />
          {fall > 0 ? <Bars segments={HULL_EDGES.map(([a, b]) => [a, b].map((v) => mixVec(up(POINTS[v]), floor(POINTS[v]), fall)) as [Vec3, Vec3])} radius={0.014} color={COLORS.yellow} glow={0.2} /> : null}
          <Dots points={POINTS.map(floor)} radius={0.03} color={COLORS.cyan} />
          <Dots points={POINTS.map((p, i) => mixVec(floor(p), up(p), rise(i)))} radius={0.042} color={COLORS.orange} glow={0.2} />
        </Posed>
      </Stage>
      <Panel title="点を持ち上げる">
        <Step at={t('b1', 0.35)} top={224} size={48}>高さ = x<Sup>2</Sup> + y<Sup>2</Sup></Step>
        <Step at={t('b1', 0.7)} top={300} size={44}>→ 放物面の上に乗る</Step>
        <Step at={t('b2', 0.1)} top={410} size={44}>包む凸多面体の、<span style={{color: COLORS.cyan}}>下側</span>を見る</Step>
        <Step at={t('b3', 0.1)} top={520} size={44}>まっすぐ平面に落とす</Step>
        <Box at={t('b3', 0.62)} top={620} size={50}>ドロネー三角形分割</Box>
      </Panel>
    </>
  );
};

const PICK = BEST.find((tri) => tri.join() === '9,10,11') ?? BEST[0];
const CIRCLE = circumcircle(POINTS[PICK[0]], POINTS[PICK[1]], POINTS[PICK[2]]);
/** 3 点を通る平面の高さ */
const level = ([x, y]: Point) => 2 * CIRCLE.center[0] * x + 2 * CIRCLE.center[1] * y - (CIRCLE.center[0] ** 2 + CIRCLE.center[1] ** 2 - CIRCLE.radius ** 2);
const RIM = ring(CIRCLE.center, CIRCLE.radius);
const INNER = Array.from({length: 9}, (_, k): Point => {
  const [r, a] = k === 0 ? [0, 0] : [CIRCLE.radius * (k % 2 ? 0.45 : 0.78), k * 0.785];
  return [CIRCLE.center[0] + r * Math.cos(a), CIRCLE.center[1] + r * Math.sin(a)];
});
const Circle = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const cut = ramp(frame, t('c1', 0.32), 26);
  const fall = ramp(frame, t('c1', 0.7), 40);
  const inner = ramp(frame, t('c2', 0.08), 24);
  const free = ramp(frame, t('c2', 0.62), 20);
  const top = ramp(frame, t('c3', 0) - 14, 22);
  const step = 15;
  const k = Math.max(0, Math.min(BEST.length - 1, Math.floor((frame - t('c3', 0.04)) / step)));
  const now = circumcircle(POINTS[BEST[k][0]], POINTS[BEST[k][1]], POINTS[BEST[k][2]]);
  const c = flat(now.center);
  const corner = 0.95;
  const plane = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Point[]).map(([x, y]): Point => [CIRCLE.center[0] + x * corner, CIRCLE.center[1] + y * corner]);
  return (
    <>
      {top < 1 ? (
        <div style={{opacity: 1 - top}}>
          <Stage>
            <Posed pose={view(0.5 + 0.003 * frame, 0.36)}>
              <Ground />
              <Bowl opacity={1} />
              <Sheet points={plane.map((p) => place(p, level(p)))} color={COLORS.yellow} opacity={0.3 * cut} />
              <Bars segments={RIM.map(([a, b]) => [up(a), up(b)] as const)} radius={0.017 * cut} color={COLORS.yellow} glow={0.3} />
              {fall > 0 ? <Bars segments={RIM.map(([a, b]) => [mixVec(up(a), floor(a), fall), mixVec(up(b), floor(b), fall)] as const)} radius={0.017} color={COLORS.yellow} glow={0.3} /> : null}
              <Bars segments={INNER.map((p) => [up(p), floor(p)] as const)} radius={0.005 * inner * (1 - free)} color={COLORS.cyan} />
              <Dots points={INNER.flatMap((p) => [up(p), floor(p)])} radius={0.026 * inner * (1 - free)} color={COLORS.cyan} glow={0.2} />
              <Sheet points={PICK.map((v) => up(POINTS[v]))} color={COLORS.orange} opacity={0.8 * free} />
              <Bars segments={loop(PICK.map((v) => up(POINTS[v])))} radius={0.014 * free} color={COLORS.orange} />
              <Bars segments={loop(PICK.map((v) => floor(POINTS[v])))} radius={0.014 * free} color={COLORS.orange} />
              <Dots points={POINTS.flatMap((p) => [up(p), floor(p)])} radius={0.036 * free} color={COLORS.orange} />
            </Posed>
          </Stage>
        </div>
      ) : null}
      {top > 0 ? (
        <Overlay>
          <g opacity={top}>
            <Tiles triangles={BEST} />
            <polygon points={BEST[k].map((v) => flat(POINTS[v])).map((p) => `${p.x},${p.y}`).join(' ')} fill={COLORS.orange} fillOpacity={0.6} />
            <circle cx={c.x} cy={c.y} r={now.radius * 355} fill={COLORS.yellow} fillOpacity={0.1} stroke={COLORS.yellow} strokeWidth={7} />
            <Pins lit={(i) => BEST[k].includes(i)} />
          </g>
        </Overlay>
      ) : null}
      <Panel title="なぜうまくいく？">
        <Step at={t('c1', 0.3)} top={224} size={44}>放物面を、平面で切る</Step>
        <Step at={t('c1', 0.7)} top={298} size={44}>→ 真上から見ると、<span style={{color: COLORS.yellow}}>円</span></Step>
        <Step at={t('c2', 0.1)} top={410} size={44}>平面より下 ⇔ <span style={{color: COLORS.cyan}}>円の内側</span></Step>
        <Step at={t('c2', 0.62)} top={484} size={44}>多面体の下には、点がない</Step>
        <Box at={t('c3', 0.2)} top={600} height={150} size={48}>どの外接円の中にも、<br />ほかの点がない</Box>
      </Panel>
    </>
  );
};

/** 角度の小さいほうから、その対角線を入れ替える */
const Flip = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const from = t('d1', 0.12);
  const step = 26;
  const k = Math.max(0, Math.min(PATH.length - 1, Math.floor((frame - from) / step)));
  const p = k === 0 ? 1 : ramp(frame, from + k * step, 12);
  const back = ramp(frame, t('d2', 0.05), 26);
  const before = PATH[Math.max(0, k - 1)];
  const angle = degrees(smallestAngle(POINTS, PATH[k]));
  return (
    <>
      {back < 1 ? (
        <Overlay>
          <g opacity={1 - back}>
            {p < 1 ? <Tiles triangles={before} opacity={1 - p} thin={1} /> : null}
            <Tiles triangles={PATH[k]} opacity={p} thin={1} />
            <Pins />
          </g>
        </Overlay>
      ) : null}
      <Caption opacity={ramp(frame, from, 14) * (1 - back)}>一番小さい角 {angle.toFixed(1)}°</Caption>
      {back > 0 ? (
        <div style={{opacity: back}}>
          <Stage>
            <Posed pose={view(0.4 + 0.006 * (frame - t('d2')), 0.42)}>
              <Ground />
              <Bowl opacity={0.6} />
              {BEST.map((tri, i) => (
                <group key={i}>
                  <Sheet points={tri.map((v) => up(POINTS[v]))} color={HUES[i % HUES.length]} opacity={0.6} />
                  <Sheet points={tri.map((v) => floor(POINTS[v]))} color={HUES[i % HUES.length]} opacity={0.4} />
                </group>
              ))}
              <Bars segments={HULL_EDGES.map(([a, b]) => [up(POINTS[a]), up(POINTS[b])] as const)} radius={0.013} />
              <Bars segments={HULL_EDGES.map(([a, b]) => [floor(POINTS[a]), floor(POINTS[b])] as const)} radius={0.011} color={COLORS.yellow} />
              <Bars segments={POINTS.map((q) => [floor(q), up(q)] as const)} radius={0.005} color={COLORS.muted} />
              <Dots points={POINTS.map(up)} radius={0.04} color={COLORS.orange} />
            </Posed>
          </Stage>
        </div>
      ) : null}
      <Panel title="細長い三角形が減る">
        <Step at={t('d1', 0.1)} top={224} size={44}>四角形の対角線を入れ替える</Step>
        <Box at={t('d1', 0.4)} top={320} height={150} size={48}>一番小さい角が、<br />最大になる分け方</Box>
        <Step at={t('d2', 0.1)} top={550} size={46}>平面の問題</Step>
        <Step at={t('d2', 0.2)} top={616} size={46}>→ 1 つ上の次元の<span style={{color: COLORS.yellow}}>多面体</span>へ</Step>
        <Step at={t('d2', 0.65)} top={720} size={44}>地図づくりや CG を支える</Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="delaunay" timeline={TIMELINE} views={{points: Points, lift: Lift, circle: Circle, flip: Flip}} />;
