import {useCurrentFrame} from 'remotion';
import {neighbors} from '../../geometry/combinatorics';
import {dot} from '../../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../../geometry/polyhedra';
import {climb, DETOUR, feasible, KLEE_MINTY, LIMITS, PLAN, PROFIT} from '../../geometry/programs';
import {Bars, Body, Box, Caption, Dots, middle, mix, mixVec, Panel, pointsOf, ROSE, segmentsOf, Sheet, Stage, Step} from '../../narrated/kit';
import type {Segment} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp, Sup} from '../../narrated/parts';
import {euler, Overlay, Posed, project, Tag} from '../../narrated/space';
import type {Pose} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

/** z を上向きにして、中心を原点へ移す */
const up = ([x, y, z]: Vec3, c = 2): Vec3 => [x - c, z - c, c - y];
const shown = (p: Polyhedron, c = 2): Polyhedron => ({...p, vertices: p.vertices.map((v) => up(v, c))});
const REGIONS = LIMITS.map((_, i) => feasible(i)).concat(PLAN);
const VIEWS = REGIONS.map((p) => shown(p));
const value = (v: Vec3) => dot(PROFIT, v);
const START = PLAN.vertices.findIndex((v) => dot(v, v) < 1e-9);
const PATH = climb(PLAN, PROFIT, START);
const BEST = PATH[PATH.length - 1];
const TOP = value(PLAN.vertices[BEST]);
const SHAPE = VIEWS[VIEWS.length - 1];
const show = (x: number) => (Math.abs(x - Math.round(x)) < 1e-6 ? String(Math.round(x)) : x.toFixed(1));

const AXES = [{to: [1, 0, 0], name: 'x'}, {to: [0, 1, 0], name: 'y'}, {to: [0, 0, 1], name: 'z'}] as const;
const along = (to: Vec3, reach: number) => up([to[0] * reach, to[1] * reach, to[2] * reach]);
const Axes = ({scale, reach = 4.95}: {scale: number; reach?: number}) => <Bars segments={AXES.map(({to}): Segment => [up([0, 0, 0]), along(to, reach)])} radius={0.012 / scale} color={COLORS.muted} />;
const AxisNames = ({pose, reach = 4.95}: {pose: Pose; reach?: number}) => (
  <Overlay>
    {AXES.map(({to, name}) => {
      const {x, y} = project(along(to, reach * 1.06), pose);
      return <text key={name} x={x} y={y + 12} textAnchor="middle" fontSize={38} fontWeight={900} fill={COLORS.muted}>{name}</text>;
    })}
  </Overlay>
);
const view = (frame: number, scale = 0.52): Pose => ({turn: euler(0.42, 0.62 + Math.PI + 0.2 * Math.sin(frame / 80)), scale, position: [0, -0.1, 0]});

const CUTS = ['x ≤ 4', 'z ≤ 4', 'x + 2y ≤ 8', 'y + z ≤ 5', 'x + y + z ≤ 8'];
const Model = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const begin = t('a2') - 6;
  const starts = [t('a2', 0.42), t('a2', 0.62), t('a2', 0.82), t('a3', 0.02), t('a3', 0.2)];
  const n = frame < begin ? LIMITS.length : starts.filter((s) => frame >= s).length;
  const solid = VIEWS[n];
  const fresh = n > 0 && frame >= begin ? 1 - ramp(frame, starts[n - 1] + 14, 24) : 0;
  const cut = n > 0 ? LIMITS[n - 1] : null;
  const isNew = (i: number) => cut !== null && REGIONS[n].faces[i].every((v) => Math.abs(dot(cut.n, REGIONS[n].vertices[v]) - cut.d) < 1e-6);
  const scale = frame < begin ? 0.54 : mix(0.36, 0.54, ramp(frame, starts[2], 50));
  const pose = view(frame, scale);
  // 最初の箱は 1 辺 6。軸の先が箱の外に出るようにする
  const reach = frame >= begin && n < 3 ? 6.8 : 4.95;
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Axes scale={scale} reach={reach} />
          <Body solid={solid} face={(i) => (isNew(i) ? {color: mix(0, 1, fresh) > 0.5 ? COLORS.orange : COLORS.blue, opacity: 0.3 + 0.45 * fresh} : {color: COLORS.blue, opacity: 0.3})} edge={0.02 / scale} dot={0.05 / scale} />
        </Posed>
      </Stage>
      <AxisNames pose={pose} reach={reach} />
      <Panel title="頂点をたどって">
        <Step at={10} top={186} size={72} style={{fontWeight: 900, color: COLORS.yellow}}>最適解へ</Step>
        <Step at={t('a1', 0.55)} top={330} size={44}>利益 = 3x + 5y + 4z → 最大に</Step>
        <Step at={begin + 6} top={416} size={36} style={{fontWeight: 500, color: COLORS.muted}}>条件（x, y, z ≥ 0 のほかに）</Step>
        {CUTS.map((c, i) => (
          <Step key={c} at={starts[i]} top={470 + i * 58} size={42} style={{color: i === n - 1 && fresh > 0.3 ? COLORS.orange : COLORS.text}}>{c}</Step>
        ))}
        <Box at={t('a3', 0.45)} top={782} height={104} size={46}>条件を満たす範囲 = 凸多面体</Box>
      </Panel>
    </>
  );
};

/** 利益が c の平面で切った切り口 */
const slice = (c: number): Vec3[] => {
  const points = PLAN.edges.flatMap(([a, b]): Vec3[] => {
    const [p, q] = [value(PLAN.vertices[a]) - c, value(PLAN.vertices[b]) - c];
    return p * q < 0 ? [mixVec(PLAN.vertices[a], PLAN.vertices[b], p / (p - q))] : [];
  });
  if (points.length < 3) return [];
  const m = middle(points);
  const u: Vec3 = [5, -3, 0];
  const v: Vec3 = [12, 20, -34];
  const angle = (p: Vec3) => {
    const d: Vec3 = [p[0] - m[0], p[1] - m[1], p[2] - m[2]];
    return Math.atan2(dot(d, v) / Math.sqrt(dot(v, v)), dot(d, u) / Math.sqrt(dot(u, u)));
  };
  return points.sort((a, b) => angle(a) - angle(b));
};

const Sweep = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const c = mix(0.8, TOP, ramp(frame, t('b1', 0.12), t('b2', 0.16) - t('b1', 0.12)));
  const reached = ramp(frame, t('b2', 0.14), 14);
  const pose = view(frame, 0.55);
  const cross = slice(Math.min(c, TOP - 0.02) + 1e-4).map((p) => up(p));
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Axes scale={0.55} />
          <Body solid={SHAPE} face={() => ({color: COLORS.blue, opacity: 0.16})} edge={0.028} dot={0.07} />
          <Sheet points={cross} color={COLORS.yellow} opacity={0.72} />
          {cross.length > 2 ? <Bars key={cross.length} segments={cross.map((p, i) => [p, cross[(i + 1) % cross.length]])} radius={0.04} color={COLORS.yellow} glow={0.3} /> : null}
          <Dots points={[SHAPE.vertices[BEST]]} radius={0.2 * reached} color={COLORS.yellow} glow={0.5} />
        </Posed>
      </Stage>
      <AxisNames pose={pose} />
      <Panel title="平面をずらす">
        <Step at={t('b1', 0.05)} top={214} size={44}>3x + 5y + 4z = <span style={{color: COLORS.yellow, fontSize: 60}}>{c.toFixed(1)}</span></Step>
        <Step at={t('b1', 0.2)} top={316} size={42}>同じ利益 → <span style={{color: COLORS.yellow}}>1 枚の平面</span></Step>
        <Step at={t('b2', 0.18)} top={440} size={44}>最後に触れるのは、頂点</Step>
        <Step at={t('b2', 0.26)} top={510} size={40} style={{color: COLORS.cyan}}>(x, y, z) = (3, 2.5, 2.5)</Step>
        <Box at={t('b2', 0.55)} top={630} height={150} size={48}>最大値は、必ず<br />どこかの頂点で取る</Box>
        <Step at={t('b2', 0.65)} top={806} size={32} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>辺や面の全体で最大になることもある</Step>
      </Panel>
    </>
  );
};

const NEXT = neighbors(PLAN);
/** 頂点の列を順にたどる。いまの位置と、通った線 */
const travel = (points: readonly Vec3[], frame: number, starts: readonly number[], move: number) => {
  let step = 0;
  let p = 0;
  starts.forEach((s, i) => {
    if (frame >= s) {
      step = i;
      p = ramp(frame, s, move);
    }
  });
  const here = mixVec(points[step], points[step + 1], p);
  const lines: Segment[] = [...points.slice(0, step).map((q, i): Segment => [q, points[i + 1]]), ...(p > 0.001 ? [[points[step], here] as const] : [])];
  return {here, lines, reached: step + (p >= 1 ? 1 : 0)};
};

const Walk = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const points = PATH.map((i) => SHAPE.vertices[i]);
  const starts = [t('c1', 0.42), t('c1', 0.62), t('c1', 0.82)];
  const {here, lines, reached} = travel(points, frame, starts, 34);
  const pose = view(frame, 0.55);
  const compare = ramp(frame, t('c2', 0.3), 16);
  const tag = (i: number, color: string, opacity: number, size = 34) => {
    const {x, y} = project(SHAPE.vertices[i], pose);
    return <Tag key={`${i}-${color}`} x={x} y={y - 44} color={color} opacity={opacity} size={size}>{show(value(PLAN.vertices[i]))}</Tag>;
  };
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Axes scale={0.55} />
          <Body solid={SHAPE} face={() => ({color: COLORS.blue, opacity: 0.18})} edge={0.028} dot={0.07} />
          <Bars segments={lines} radius={0.075} color={COLORS.yellow} glow={0.4} />
          <Dots points={NEXT[BEST].map((i) => SHAPE.vertices[i])} radius={0.13 * compare} color={COLORS.orange} glow={0.3} />
          <Dots points={[here]} radius={0.18} color={COLORS.yellow} glow={0.5} />
        </Posed>
      </Stage>
      <Overlay>
        {NEXT[BEST].map((i) => tag(i, COLORS.orange, compare))}
        {PATH.slice(0, reached + 1).map((i, k) => tag(i, COLORS.yellow, k === reached ? 1 : 0.55 * (1 - compare)))}
      </Overlay>
      <Panel title="単体法">
        <Step at={t('c1', 0.25)} top={214} size={44}>① 頂点から始める</Step>
        <Step at={t('c1', 0.42)} top={286} size={44}>② 利益が増える辺を進む</Step>
        <Step at={t('c2', 0.05)} top={358} size={44}>③ 増える辺がなければ終わり</Step>
        <Step at={t('c1', 0.42)} top={466} size={48} style={{textAlign: 'center'}}>
          {PATH.map((i, k) => <span key={k} style={{opacity: k <= reached ? 1 : 0.15}}>{k ? ' → ' : ''}<span style={{color: COLORS.yellow}}>{show(value(PLAN.vertices[i]))}</span></span>)}
        </Step>
        <Box at={t('c2', 0.55)} top={590} height={150} size={46}>まわりの頂点より良い<br />⇒ 全体で最も良い</Box>
        <Step at={t('c2', 0.62)} top={768} size={36} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>凸で、利益が 1 次式だから</Step>
      </Panel>
    </>
  );
};

/** ゆがみ e のクレー・ミンティ立方体。頂点 b は (b₁, b₂, b₃) が下か上か */
const EPS = 0.22;
const skewed = (e: number): Vec3[] =>
  Array.from({length: 8}, (_, i) => {
    const x = i & 1 ? 1 : 0;
    const y = i & 2 ? 1 - e * x : e * x;
    const z = i & 4 ? 1 - e * y : e * y;
    return [x, y, z];
  });
const BIT_FACES = [[0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6], [0, 1, 3, 2], [4, 6, 7, 5]];
const BIT_EDGES = Array.from({length: 8}, (_, i) => [1, 2, 4].filter((b) => !(i & b)).map((b) => [i, i | b] as const)).flat();
const cubeAt = (e: number): Polyhedron => shown({vertices: skewed(e), faces: BIT_FACES, edges: BIT_EDGES}, 0.5);
const TOUR = DETOUR.map((v) => KLEE_MINTY.vertices[v].reduce((s, x, k) => s + (x > 0.5 ? 1 << k : 0), 0));

const Worst = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const solid = cubeAt(EPS * ramp(frame, t('d1', 0.6), 44));
  const begin = t('d2', 0.12);
  const slot = 25;
  const points = TOUR.map((i) => solid.vertices[i]);
  const {here, lines, reached} = travel(points, frame, TOUR.slice(1).map((_, i) => begin + i * slot), 20);
  const scale = 2.12;
  const pose: Pose = {turn: euler(0.46, 0.55 + 0.16 * Math.sin(frame / 80)), scale, position: [0, 0.2, 0]};
  const on = ramp(frame, begin - 14, 12);
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Bars segments={segmentsOf(cubeAt(0))} radius={0.004} color="#64748b" />
          <group>{solid.faces.map((_, i) => <Sheet key={i} points={pointsOf(solid, i)} color={COLORS.blue} opacity={0.2} />)}</group>
          <Bars segments={segmentsOf(solid)} radius={0.011} />
          <Dots points={solid.vertices} radius={0.026} />
          <Bars segments={lines} radius={0.024} color={COLORS.yellow} glow={0.4} />
          <Dots points={[here]} radius={0.055 * on} color={COLORS.yellow} glow={0.5} />
        </Posed>
      </Stage>
      <Overlay>
        {TOUR.slice(0, reached + 1).map((v, i) => {
          const {x, y} = project(solid.vertices[v], pose);
          return <Tag key={v} x={x + (x < 576 ? -48 : 48)} y={y} color={COLORS.yellow} opacity={on} size={30}>{String(i + 1)}</Tag>;
        })}
      </Overlay>
      <Caption opacity={ramp(frame, t('d1', 0.7), 14)}>利益 = 高さ</Caption>
      <Panel title="意地悪な立方体">
        <Step at={t('d1', 0.35)} top={214} size={44}>クレーとミンティ（1972）</Step>
        <Step at={t('d2', 0.12)} top={306} size={44}>上がる辺だけで、全頂点を回る</Step>
        <Step at={t('d2', 0.6)} top={400} size={44}>
          <span style={{display: 'inline-block', width: 240}}>3 次元</span>2<Sup>3</Sup> = 8 個</Step>
        <Step at={t('d2', 0.72)} top={466} size={44}>
          <span style={{display: 'inline-block', width: 240}}>10 次元</span>2<Sup>10</Sup> = 1024 個</Step>
        <Step at={t('d2', 0.84)} top={532} size={44}>
          <span style={{display: 'inline-block', width: 240}}>50 次元</span>2<Sup>50</Sup> ≒ <span style={{color: ROSE}}>1126 兆個</span></Step>
        <Box at={t('d3', 0.2)} top={650} size={46}>実際の問題では、とても速い</Box>
        <Step at={t('d3', 0.5)} top={792} size={40} style={{textAlign: 'center'}}>物流、時間割、生産計画 …</Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="simplex" timeline={TIMELINE} views={{model: Model, sweep: Sweep, walk: Walk, worst: Worst}} />;
