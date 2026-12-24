import {useCurrentFrame} from 'remotion';
import {PLATONIC, circumradius} from '../../geometry/platonic';
import {CUBE} from '../../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../../geometry/polyhedra';
import {AXIS, BEST_SQUARE, drill, noperthedron, RISE, SPAN} from '../../geometry/rupert';
import {Bars, Body, Box, Caption, Dots, mix, Panel, ROSE, Sheet, Stage, Step} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {Frac, ramp, Sqrt} from '../../narrated/parts';
import {add, Block, facing, FlatStage, loop, Shell, times} from '../../narrated/shapes';
import {euler, Overlay, Posed, project} from '../../narrated/space';
import type {Pose} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

/** 一辺 1 の立方体 */
const UNIT: Polyhedron = {...CUBE, vertices: CUBE.vertices.map((v) => times(v, 0.5))};
/** 穴の向きにそろえた、通り抜けるほうの立方体 */
const RUNNER: Polyhedron = {...CUBE, vertices: CUBE.vertices.map(([x, y, z]) => add(add(times(SPAN, x * 0.497), times(RISE, y * 0.497)), times(AXIS, z * 0.497)))};
const DIAGONAL = facing(SPAN, RISE, AXIS);

const Question = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const near = ramp(frame, t('a1', 0.45), 60) * (1 - ramp(frame, t('a2', 0.1), 40));
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.42, 0.6 + frame / 160), scale: 1.35, position: [mix(-1.32, -1.02, near), 0.15, 0]}}><Block solid={UNIT} color={COLORS.blue} edge={0.014} /></Posed>
        <Posed pose={{turn: euler(0.42, 0.25 - frame / 160), scale: 1.35, position: [mix(1.32, 1.02, near), 0.15, 0]}}><Block solid={UNIT} color={COLORS.orange} edge={0.014} /></Posed>
      </Stage>
      <Caption opacity={ramp(frame, 14, 16)}>まったく同じ大きさ</Caption>
      <Panel title="立方体に、同じ大きさの">
        <Step at={10} top={186} size={72} style={{fontWeight: 900, color: COLORS.yellow}}>立方体を通せるか</Step>
        <Step at={t('a2', 0.05)} top={360} size={44}>17 世紀、ルパート公の賭け</Step>
        <Box at={t('a2', 0.5)} top={474} size={52}>「通せる」</Box>
      </Panel>
    </>
  );
};

/** 影の正六角形。穴の向きから見たときの、外側の 6 頂点 */
const HEXAGON = UNIT.vertices
  .map((v): [number, number] => [v[0] * SPAN[0] + v[1] * SPAN[1] + v[2] * SPAN[2], v[0] * RISE[0] + v[1] * RISE[1] + v[2] * RISE[2]])
  .filter(([x, y]) => Math.hypot(x, y) > 0.01)
  .sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]))
  .map(([x, y]): Vec3 => [x, y, 1.2]);
const SQUARE: Vec3[] = [[0.5, 0.5, 1.3], [-0.5, 0.5, 1.3], [-0.5, -0.5, 1.3], [0.5, -0.5, 1.3]];
const Shadow = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const p = ramp(frame, t('b1', 0.1), t('b1', 0.75) - t('b1', 0.1));
  const turn = euler(0.42, 0.7).slerp(DIAGONAL, p);
  const outline = ramp(frame, t('b1', 0.8), 18);
  const lay = ramp(frame, t('b2', 0.12), 30);
  const scale = 2.02;
  return (
    <>
      <FlatStage>
        <Posed pose={{turn, scale, position: [0, 0.12, 0]}}>
          <Body solid={UNIT} face={() => ({color: COLORS.blue, opacity: 0.3})} edge={0.009} dot={0.02} />
        </Posed>
        <group position={[0, 0.12, 0]} scale={scale}>
          <Sheet points={HEXAGON} color={COLORS.blue} opacity={0.35 * outline} />
          <Bars segments={loop(HEXAGON)} radius={0.014 * outline} color={COLORS.cyan} glow={0.3} />
          <group position={[0, (1 - lay) * 0.22, 0]}>
            <Sheet points={SQUARE} color={COLORS.orange} opacity={0.6 * lay} />
            <Bars segments={loop(SQUARE)} radius={0.012 * lay} color={COLORS.yellow} glow={0.3} />
          </group>
        </group>
      </FlatStage>
      <Panel title="頂点の真上から見る">
        <Step at={t('b1', 0.72)} top={224} size={48}>影 = <span style={{color: COLORS.cyan}}>正六角形</span></Step>
        <Step at={t('b2', 0.1)} top={310} size={48}>立方体の面 = <span style={{color: COLORS.orange}}>正方形</span></Step>
        <Box at={t('b2', 0.5)} top={440} height={150} size={48}>正方形が六角形に<br />すっぽり入る</Box>
        <Step at={t('b2', 0.72)} top={630} size={40}>入る正方形は、一辺の</Step>
        <Step at={t('b2', 0.72)} top={690} size={44}><Sqrt>6</Sqrt> − <Sqrt>2</Sqrt> ≒ <span style={{color: COLORS.yellow}}>1.035 倍</span>まで</Step>
      </Panel>
    </>
  );
};

/** 穴の向きを、左上の手前から右下の奥へ */
const SIDEWAYS = euler(0.3, 0.88).multiply(DIAGONAL);
const FULL = drill(0.994);
const Pass = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const open = ramp(frame, t('c1', 0.15), 40);
  const {skin, walls, edges, rims} = open >= 1 ? FULL : drill(Math.max(0.02, 0.994 * open));
  const enter = ramp(frame, t('c1', 0.7), 40);
  const p = Math.max(0, Math.min(1, (frame - t('c2', 0.02)) / (t('c2') + 250 - t('c2', 0.02))));
  const along = mix(1.38 + 0.4 * (1 - enter), -1.38, p);
  const view = euler(0.05 * Math.sin(frame / 60), 0.12 * Math.sin(frame / 90)).multiply(SIDEWAYS);
  return (
    <>
      <FlatStage>
        <Posed pose={{turn: view, scale: 1.26, position: [0, 0.1, 0]}}>
          {open > 0.01 ? (
            <>
              <Shell polygons={skin} color={COLORS.blue} />
              <Shell polygons={walls} color="#1d4ed8" />
              <Bars segments={edges} radius={0.013} />
              <Bars segments={rims} radius={0.013} color={COLORS.yellow} glow={0.2} />
            </>
          ) : <Block solid={UNIT} color={COLORS.blue} edge={0.013} />}
          {enter > 0.01 ? (
            <group position={times(AXIS, along)} scale={enter}><Block solid={RUNNER} color={COLORS.orange} edge={0.013} /></group>
          ) : null}
        </Posed>
      </FlatStage>
      <Panel title="穴をあけて、通す">
        <Step at={t('c1', 0.1)} top={224} size={46}>対角線の向きに、四角い穴</Step>
        <Step at={t('c1', 0.6)} top={300} size={46}>細い所が残り、ばらばらに</Step>
        <Step at={t('c1', 0.6)} top={362} size={46}>ならない</Step>
        <Box at={t('c2', 0.4)} top={496} height={150} size={50}>同じ大きさの立方体が<br />通り抜ける</Box>
      </Panel>
    </>
  );
};

const CORNER: Polyhedron = {...CUBE, vertices: CUBE.vertices.map((v) => add(times(v, 0.5), [0.5, 0.5, 0.5]))};
const Limit = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const show = ramp(frame, t('d1', 0.45), 30);
  const marks = ramp(frame, t('d2', 0.55), 24);
  const pose: Pose = {turn: euler(0.36, 0.5 + 0.35 * Math.sin(frame / 95)), scale: 1.95, position: [0, 0.1, 0]};
  const inner = (v: Vec3) => add(v, [-0.5, -0.5, -0.5]);
  const square = BEST_SQUARE.map(inner);
  // 頂点の乗っている辺を、1 対 3 に分ける
  const ends: [Vec3, Vec3][] = [[[1, 0, 0], [0, 0, 0]], [[0, 1, 0], [0, 0, 0]], [[0, 1, 1], [1, 1, 1]], [[1, 0, 1], [1, 1, 1]]];
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Body solid={{...CORNER, vertices: CORNER.vertices.map(inner)}} face={() => ({color: COLORS.blue, opacity: 0.14})} edge={0.01} dot={0.022} />
          <Sheet points={square} color={COLORS.yellow} opacity={0.5 * show} />
          <Bars segments={loop(square)} radius={0.016 * show} color={COLORS.yellow} glow={0.3} />
          <Bars segments={ends.map(([a], i) => [inner(a), square[i]] as const)} radius={0.02 * marks} color={ROSE} glow={0.3} />
          <Dots points={square} radius={0.04 * show} color={COLORS.yellow} glow={0.4} />
        </Posed>
      </Stage>
      <Overlay>
        {ends.flatMap(([a, b], i) => [[a, '1'], [b, '3']].map(([e, label]) => {
          const m = inner(times(add(e as Vec3, BEST_SQUARE[i]), 0.5));
          const {x, y} = project(times(m, 1.13), pose);
          return <text key={`${i}${label as string}`} x={x} y={y + 13} textAnchor="middle" fontSize={38} fontWeight={900} fill={label === '1' ? ROSE : COLORS.text} stroke={COLORS.bg} strokeWidth={8} paintOrder="stroke" opacity={marks}>{label as string}</text>;
        }))}
      </Overlay>
      <Panel title="どこまで大きくできる？">
        <Step at={t('d1', 0.1)} top={224} size={44}>対角線の向き … 約 1.035 倍</Step>
        <Step at={t('d1', 0.45)} top={300} size={44}>少し傾けると …</Step>
        <Box at={t('d1', 0.6)} top={390} height={160} size={52}><Frac n={<>3<Sqrt>2</Sqrt></>} d="4" />≒ 1.06 倍</Box>
        <Step at={t('d2', 0.1)} top={610} size={44}>立方体に入る最大の正方形</Step>
        <Step at={t('d2', 0.55)} top={680} size={44}>頂点は、辺を <span style={{color: ROSE}}>1</span> : 3 に分ける</Step>
      </Panel>
    </>
  );
};

const SPOTS: Vec3[] = [[-1.5, 0.95, 0], [0, 0.95, 0], [1.5, 0.95, 0], [-0.8, -0.75, 0], [0.8, -0.75, 0]];
const Others = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const at = (i: number) => t('e1', 0.38) + i * 12;
  return (
    <>
      <Stage>
        {PLATONIC.map(({solid}, i) => (
          <Posed key={i} pose={{turn: euler(0.4, 0.4 + frame / 90 + i), scale: 0.66 / circumradius(solid), position: SPOTS[i]}}>
            <Block solid={solid} color={ramp(frame, at(i), 14) > 0.5 ? COLORS.cyan : COLORS.blue} edge={0.016 * (circumradius(solid) / 0.66)} />
          </Posed>
        ))}
      </Stage>
      <Overlay>
        {PLATONIC.map(({name}, i) => <text key={name} x={576 + SPOTS[i][0] * 216} y={465 - SPOTS[i][1] * 216 + 205} textAnchor="middle" fontSize={34} fontWeight={700} fill={COLORS.text}>{name}</text>)}
      </Overlay>
      <Panel title="ほかの立体は？">
        <Step at={t('e1', 0.35)} top={224} size={46}>正多面体は、5 種類とも</Step>
        <Box at={t('e1', 0.6)} top={320} size={52} color={COLORS.cyan}>自分自身を通せる</Box>
      </Panel>
    </>
  );
};

const NOPER = noperthedron();
const Noper = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const show = ramp(frame, t('e2', 0.42), 30);
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.45 + 0.25 * Math.sin(frame / 90), frame / 80), scale: 1.62 * (0.7 + 0.3 * show), position: [0, 0.12, 0]}}>
          <Block solid={NOPER} color={show > 0.5 ? '#be3455' : COLORS.blue} edge={0.009} />
        </Posed>
      </Stage>
      <Caption opacity={ramp(frame, t('e3', 0.05), 16)}>ノパーセドロン（90 頂点）</Caption>
      <Panel title="どんな凸多面体でも？">
        <Step at={t('e2', 0.05)} top={224} size={44}>2017 年：「すべて通せる」と予想</Step>
        <Step at={t('e2', 0.5)} top={300} size={44}>2025 年：<span style={{color: ROSE}}>反例が見つかる</span></Step>
        <Box at={t('e3', 0.4)} top={420} height={150} size={48} color={ROSE}>どの向きの穴でも<br />自分自身を通せない</Box>
        <Step at={t('e3', 0.55)} top={610} size={36} style={{fontWeight: 500, color: COLORS.muted}}>シュタイニンガー、ユルケヴィッチ</Step>
        <Step at={t('e3', 0.7)} top={664} size={36} style={{fontWeight: 500, color: COLORS.muted}}>証明は、計算機でも検証された</Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="rupert" timeline={TIMELINE} views={{question: Question, shadow: Shadow, pass: Pass, limit: Limit, others: Others, noper: Noper}} />;
