import {useCurrentFrame} from 'remotion';
import {unit} from '../../geometry/halfspaces';
import type {TaggedPolyhedron} from '../../geometry/halfspaces';
import {areasOf, GOAL, GOAL_D, NORMALS, search, shapeOf} from '../../geometry/minkowski';
import {cross, dot} from '../../geometry/polyhedra';
import type {Vec3} from '../../geometry/polyhedra';
import {Ball} from '../../narrated/globe';
import {Bars, Box, Caption, middle, mix, mixVec, Panel, pointsOf, ROSE, segmentsOf, Sheet, Stage, Step} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp} from '../../narrated/parts';
import {add, Arrow, times} from '../../narrated/shapes';
import {euler, Overlay, Posed} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const HUES = ['#facc15', '#fb923c', '#fb7185', '#e879f9', '#a78bfa', '#60a5fa', '#22d3ee', '#34d399'];
const SHAPE = shapeOf(GOAL_D);
const LONG = 0.42;
const VECTORS = NORMALS.map((n, i) => times(n, GOAL[i] * LONG));
const CENTERS = NORMALS.map((_, i) => middle(pointsOf(SHAPE, SHAPE.tags.indexOf(i))));
/** つないだときに輪に見える順（1 つの軸のまわりの角度順）と、その始点 */
const RING = (() => {
  const axis = unit([0.35, 0.4, 1]);
  const u = unit(cross([0, 1, 0], axis));
  const v = cross(axis, u);
  const angle = (i: number) => Math.atan2(dot(VECTORS[i], v), dot(VECTORS[i], u));
  const order = NORMALS.map((_, i) => i).sort((a, b) => angle(a) - angle(b));
  const starts: Vec3[] = [];
  let at: Vec3 = [0, 0, 0];
  order.forEach((i) => { starts[i] = at; at = add(at, VECTORS[i]); });
  const c = middle(starts);
  return {order, starts: starts.map((s) => add(s, c, -1))};
})();

const Tinted = ({solid, opacity, edge = 0.018}: {solid: TaggedPolyhedron; opacity: number; edge?: number}) => (
  <>
    {solid.faces.map((_, i) => <Sheet key={i} points={pointsOf(solid, i)} color={HUES[solid.tags[i]]} opacity={opacity} />)}
    <Bars segments={segmentsOf(solid)} radius={edge * Math.min(1, opacity * 2.5)} />
  </>
);

const Sum = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const fade = ramp(frame, t('a2', 0.0), 30);
  const total = ramp(frame, t('a2', 0.72), 16);
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.25, 0.5 * Math.sin(frame / 95)), scale: 0.72, position: [0, 0.08, 0]}}>
          <Tinted solid={SHAPE} opacity={0.62 * (1 - fade)} />
          {NORMALS.map((_, i) => {
            const grow = ramp(frame, t('a1', 0.2) + i * 9, 20);
            const go = ramp(frame, t('a2', 0.04) + RING.order.indexOf(i) * 10, 26);
            const from = mixVec(CENTERS[i], RING.starts[i], go);
            return grow < 0.02 ? null : <Arrow key={i} from={from} to={add(from, VECTORS[i], grow)} radius={0.034} color={HUES[i]} />;
          })}
        </Posed>
      </Stage>
      <Caption opacity={total}>つなぐと、もとの場所に戻る</Caption>
      <Panel title="面の向きと面積だけで">
        <Step at={10} top={186} size={72} style={{fontWeight: 900, color: COLORS.yellow}}>形が決まる</Step>
        <Step at={t('a1', 0.2)} top={356} size={46}>矢印の向き = 面に垂直</Step>
        <Step at={t('a1', 0.65)} top={428} size={46}>矢印の長さ = 面積</Step>
        <Box at={t('a2', 0.65)} top={550} size={52}>矢印の和 = 0</Box>
      </Panel>
    </>
  );
};

const UPWARD = SHAPE.faces.flatMap((_, i) => (NORMALS[SHAPE.tags[i]][1] > 0 ? [i] : []));
const DOWNWARD = SHAPE.faces.flatMap((_, i) => (NORMALS[SHAPE.tags[i]][1] > 0 ? [] : [i]));
const shadowArea = (i: number) => GOAL[SHAPE.tags[i]] * Math.abs(NORMALS[SHAPE.tags[i]][1]);
const Shadow = ({faces, x, y, size, color, opacity, fill}: {faces: readonly number[]; x: number; y: number; size: number; color: string; opacity: number; fill: number}) => (
  <g opacity={opacity}>
    {faces.map((i) => <polygon key={i} points={pointsOf(SHAPE, i).map((p) => `${x + p[0] * size},${y + p[2] * size}`).join(' ')} fill={color} fillOpacity={fill} stroke={color} strokeWidth={5} strokeLinejoin="round" />)}
  </g>
);
const Why = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const drop = ramp(frame, t('b1', 0.35), 26);
  const meet = ramp(frame, t('b1', 0.72), 36);
  const down = ramp(frame, t('b1', 0.55), 20);
  // 真上から見下ろす。影と同じ向きに並ぶ
  const look = ramp(frame, t('b1', 0.15), 36);
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(mix(0.35, 0.75, look), 0), scale: 0.62, position: [0, 0.92, 0]}}>
          {SHAPE.faces.map((_, i) => <Sheet key={i} points={pointsOf(SHAPE, i)} color={UPWARD.includes(i) ? COLORS.orange : COLORS.cyan} opacity={0.6} />)}
          <Bars segments={segmentsOf(SHAPE)} radius={0.02} />
        </Posed>
      </Stage>
      <Overlay>
        <Shadow faces={DOWNWARD} x={mix(850, 576, meet)} y={660} size={106} color={COLORS.cyan} opacity={down} fill={0.25} />
        <Shadow faces={UPWARD} x={mix(302, 576, meet)} y={660} size={106} color={COLORS.orange} opacity={drop} fill={mix(0.25, 0.12, meet)} />
        <text x={302} y={908} textAnchor="middle" fontSize={34} fontWeight={700} fill={COLORS.orange} opacity={drop * (1 - meet)}>上向きの面の影</text>
        <text x={850} y={908} textAnchor="middle" fontSize={34} fontWeight={700} fill={COLORS.cyan} opacity={down * (1 - meet)}>下向きの面の影</text>
        <text x={576} y={908} textAnchor="middle" fontSize={36} fontWeight={900} fill={COLORS.text} opacity={ramp(meet, 0.8, 0.2)}>同じ形の影が、ぴったり重なる</text>
      </Overlay>
      <Panel title="和が 0 になる理由">
        <Step at={t('b1', 0.4)} top={224} size={44}><span style={{color: COLORS.orange}}>上向きの影</span> … 面積 {UPWARD.reduce((s, i) => s + shadowArea(i), 0).toFixed(2)}</Step>
        <Step at={t('b1', 0.6)} top={296} size={44}><span style={{color: COLORS.cyan}}>下向きの影</span> … 面積 {DOWNWARD.reduce((s, i) => s + shadowArea(i), 0).toFixed(2)}</Step>
        <Step at={t('b2', 0.02)} top={410} size={44}>影の面積 = 矢印の高さの分</Step>
        <Box at={t('b2', 0.35)} top={504} height={150} size={48}>矢印の高さを足すと、<br />上下で打ち消し合う</Box>
        <Step at={t('b2', 0.75)} top={700} size={44}>どの方向から見ても同じ → 和は 0</Step>
      </Panel>
    </>
  );
};

const Converse = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const form = ramp(frame, t('c2', 0.02), 40);
  const ask = ramp(frame, t('c1', 0.62), 16) * (1 - ramp(frame, t('c2', 0) - 10, 14));
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.3, 0.3 + frame / 120), scale: 0.78, position: [0, 0.08, 0]}}>
          <Tinted solid={SHAPE} opacity={0.6 * form} />
          {NORMALS.map((_, i) => {
            const grow = ramp(frame, 6 + i * 7, 18);
            const from = times(CENTERS[i], form);
            return grow < 0.02 ? null : <Arrow key={i} from={from} to={add(from, VECTORS[i], grow)} radius={0.034} color={HUES[i]} />;
          })}
        </Posed>
      </Stage>
      <Caption opacity={ask}>この矢印に合う多面体は？</Caption>
      <Panel title="逆にたどれるか">
        <Step at={t('c1', 0.05)} top={224} size={46}>和が 0 の矢印だけを決める</Step>
        <Step at={t('c1', 0.6)} top={298} size={46}>→ 形は決まる？</Step>
        <Box at={t('c2', 0.05)} top={420} height={150} size={50}>合う凸多面体は、<br />ただ 1 つ</Box>
        <Step at={t('c2', 0.2)} top={606} size={36} style={{fontWeight: 500, color: COLORS.muted}}>条件：矢印が 1 つの平面に乗らない</Step>
        <Step at={t('c2', 0.36)} top={656} size={36} style={{fontWeight: 500, color: COLORS.muted}}>（平行移動したものは、同じとみなす）</Step>
        <Step at={t('c2', 0.72)} top={748} size={46} style={{color: COLORS.yellow}}>ミンコフスキーの定理</Step>
      </Panel>
    </>
  );
};

const RUNS = [[0.65, 1.35, 0.8, 1.35, 0.75, 1.15, 1.5, 0.95], [1.6, 0.6, 1.2, 0.7, 1.1, 1.2, 1.3, 0.9]].map((s) => search(s, 60));
const shapeAt = (run: number, at: number) => {
  const k = Math.min(59, Math.floor(at));
  return shapeOf(RUNS[run][k].map((x, i) => mix(x, RUNS[run][k + 1][i], Math.min(1, at - k))));
};
const Search = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const p = Math.max(0, Math.min(1, (frame - t('d2', 0.12)) / (t('d2') + 290 - t('d2', 0.12))));
  const at = 14 * p ** 1.4;
  const solids = [0, 1].map((k) => shapeAt(k, at));
  const tint = ramp(frame, t('d2', 0.02), 14) * (1 - ramp(p, 0.8, 0.18));
  return (
    <>
      <Stage>
        {solids.map((solid, k) => (
          <Posed key={k} pose={{turn: euler(0.3, 0.3 + frame / 120), scale: 0.62, position: [k === 0 ? -1.27 : 1.27, 0.35, 0]}}>
            {solid.faces.map((_, i) => {
              const tag = solid.tags[i];
              const gap = areasOf(solid)[tag] - GOAL[tag];
              const wrong = tint * Math.min(1, Math.abs(gap) / 0.12);
              return (
                <group key={tag}>
                  <Sheet points={pointsOf(solid, i)} color={COLORS.blue} opacity={0.5 * (1 - wrong)} />
                  <Sheet points={pointsOf(solid, i)} color={gap > 0 ? ROSE : COLORS.cyan} opacity={0.62 * wrong} />
                </group>
              );
            })}
            <Bars segments={segmentsOf(solid)} radius={0.026} />
          </Posed>
        ))}
      </Stage>
      <Overlay>
        {solids.map((solid, k) => {
          const area = areasOf(solid);
          return (
            <g key={k} transform={`translate(${k === 0 ? 302 : 850} 690)`}>
              {area.map((a, i) => (
                <g key={i} transform={`translate(${(i - 3.5) * 58} 0)`}>
                  <rect x={-20} y={150 - Math.min(170, a * 30)} width={40} height={Math.min(170, a * 30)} fill={COLORS.blue} opacity={0.85} />
                  <line x1={-27} x2={27} y1={150 - GOAL[i] * 30} y2={150 - GOAL[i] * 30} stroke={COLORS.yellow} strokeWidth={7} />
                </g>
              ))}
            </g>
          );
        })}
        <text x={576} y={900} textAnchor="middle" fontSize={34} fontWeight={700} fill={COLORS.text}>8 つの面の面積（<tspan fill={COLORS.yellow}>━</tspan> 目標）</text>
      </Overlay>
      <Panel title="形を探してみる">
        <Step at={t('d1', 0.3)} top={224} size={44}>面の向きだけが同じ、2 つの形</Step>
        <Step at={t('d2', 0.03)} top={330} size={46}><span style={{color: ROSE}}>大きすぎる面</span> → 外へ</Step>
        <Step at={t('d2', 0.25)} top={404} size={46}><span style={{color: COLORS.cyan}}>小さすぎる面</span> → 中へ</Step>
        <Box at={t('d2') + 270} top={530} height={150} size={50}>どちらも、<br />同じ形に近づく</Box>
      </Panel>
    </>
  );
};

const Use = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const swap = ramp(frame, t('e2', 0.02), 30);
  const turn = euler(0.35 + swap * 0.5 * Math.sin((frame - t('e2')) / 40), 0.3 + frame / 90);
  return (
    <>
      <Stage>
        <Posed pose={{turn, scale: mix(0.86, 0.6, swap), position: [mix(0, -1.28, swap), 0.12, 0]}}>
          <Tinted solid={SHAPE} opacity={0.75} edge={mix(0.02, 0.026, swap)} />
        </Posed>
        {swap > 0.01 ? (
          <Posed pose={{turn, scale: 0.62 * swap, position: [1.28, 0.12, 0]}}>
            <Ball radius={1} opacity={0.8} />
            {NORMALS.map((n, i) => <Arrow key={i} from={n} to={add(n, VECTORS[i], 0.62)} radius={0.036} color={HUES[i]} />)}
          </Posed>
        ) : null}
      </Stage>
      <Overlay>
        <text x={302} y={810} textAnchor="middle" fontSize={40} fontWeight={900} fill={COLORS.text} opacity={swap}>物体</text>
        <text x={850} y={810} textAnchor="middle" fontSize={40} fontWeight={900} fill={COLORS.text} opacity={swap}>向きと面積</text>
      </Overlay>
      <Panel title="向きと面積で足りる">
        <Step at={t('e1', 0.05)} top={224} size={46} style={{color: COLORS.muted}}>辺の長さ … いらない</Step>
        <Step at={t('e1', 0.25)} top={298} size={46} style={{color: COLORS.muted}}>つながり方 … いらない</Step>
        <Box at={t('e1', 0.55)} top={404} size={48}>面の向きと面積で十分</Box>
        <Step at={t('e2', 0.15)} top={590} size={44}>回すと、矢印も同じだけ回る</Step>
        <Step at={t('e2', 0.45)} top={664} size={44}>→ 物体の向きを見分けられる</Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="minkowski" timeline={TIMELINE} views={{sum: Sum, why: Why, converse: Converse, search: Search, use: Use}} />;
