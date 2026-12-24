import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {circumradius, DODECAHEDRON} from '../../geometry/platonic';
import {CUBE, dot} from '../../geometry/polyhedra';
import type {Vec3} from '../../geometry/polyhedra';
import {actionOn, cycleType, diagonalsOf, innerCubes, rotationsOf} from '../../geometry/rotations';
import type {Turn} from '../../geometry/rotations';
import {Bars, Body, Box, Caption, Dots, EDGE, Panel, pointsOf, ROSE, segmentsOf, Sheet, Stage, Step, VIOLET} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp, Sub} from '../../narrated/parts';
import {euler, Overlay, Posed, project, Tag} from '../../narrated/space';
import type {Pose} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const HUES = [COLORS.cyan, COLORS.orange, COLORS.yellow, ROSE, VIOLET];
const FACE_HUES = [COLORS.blue, ROSE, COLORS.yellow, COLORS.cyan, COLORS.orange, VIOLET];
const VIEW = euler(0.42, -0.5);
const DEG = 180 / Math.PI;

const TURNS = rotationsOf(CUBE);
const DIAGONALS = diagonalsOf(CUBE);
const ACTIONS = TURNS.map((r) => actionOn(DIAGONALS, r));
/** 角度と、入れ替わる本数の型で回転を選ぶ。軸が画面で長く、上向きに見えるものを使う */
const pick = (degrees: number, type: string, skip = 0): number => {
  const seen = (r: Turn) => {
    const v = new THREE.Vector3(...r.axis).applyQuaternion(VIEW);
    return v.y > 0 ? Math.hypot(v.x, v.y) : -Math.hypot(v.x, v.y);
  };
  return TURNS.map((_, i) => i)
    .filter((i) => Math.round(TURNS[i].angle * DEG) === degrees && cycleType(ACTIONS[i]).join('') === type)
    .sort((a, b) => seen(TURNS[b]) - seen(TURNS[a]))[skip];
};
const FACE_TURN = pick(90, '4');
const FACE_TURN_2 = pick(90, '4', 1);
const CORNER_TURN = pick(120, '31');
const EDGE_TURN = pick(180, '211');

/** 回転を順に行ったときの姿勢と、そのとき各場所にいる対角線 */
const play = (turns: readonly Turn[], groups: readonly (readonly number[])[], starts: readonly number[], frame: number, move = 40) => {
  let q = new THREE.Quaternion();
  let state = groups.map((_, i) => i);
  let now = {index: -1, p: 0, before: state, perm: state};
  turns.forEach((turn, i) => {
    const p = ramp(frame, starts[i], move);
    if (p <= 0) return;
    q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...turn.axis), turn.angle * p).multiply(q);
    const perm = actionOn(groups, turn);
    const after = [...state];
    perm.forEach((to, from) => (after[to] = state[from]));
    now = {index: i, p, before: state, perm};
    state = after;
  });
  return {q, ...now};
};

/** 並べ替えの図。上の段から下の段へ線で結ぶ */
const Strings = ({perm, before, progress = 1, width, height, r, x = 0, y = 0}: {perm: readonly number[]; before?: readonly number[]; progress?: number; width: number; height: number; r: number; x?: number; y?: number}) => {
  const at = (i: number) => r + (i * (width - 2 * r)) / (perm.length - 1);
  return (
    <g transform={`translate(${x} ${y})`}>
      {perm.map((to, i) => {
        const color = HUES[before ? before[i] : i];
        const [x1, x2] = [at(i), at(to)];
        return (
          <g key={i}>
            <line x1={x1} y1={r} x2={x1 + (x2 - x1) * progress} y2={r + (height - 2 * r) * progress} stroke={color} strokeWidth={r * 0.42} strokeLinecap="round" />
            <circle cx={x1} cy={r} r={r} fill={color} />
            <circle cx={x2} cy={height - r} r={r} fill={color} opacity={progress >= 0.98 ? 1 : 0} />
            {r > 14 ? <text x={x1} y={r * 1.38} textAnchor="middle" fontSize={r * 1.1} fontWeight={900} fill={COLORS.bg}>{(before ? before[i] : i) + 1}</text> : null}
            {r > 14 && progress >= 0.98 ? <text x={x2} y={height - r + r * 0.38} textAnchor="middle" fontSize={r * 1.1} fontWeight={900} fill={COLORS.bg}>{(before ? before[i] : i) + 1}</text> : null}
          </g>
        );
      })}
    </g>
  );
};
const Diagram = ({top, perm, before, progress, size = 5}: {top: number; perm: readonly number[]; before: readonly number[]; progress: number; size?: number}) => (
  <svg width={672} height={210} style={{position: 'absolute', top, overflow: 'visible'}}>
    <Strings perm={perm} before={before} progress={progress} width={size * 96} height={204} r={27} x={(672 - size * 96) / 2} y={3} />
  </svg>
);

const Cube = ({pose, diagonals = 1, axis, axisOpacity = 0}: {pose: Pose; diagonals?: number; axis?: Turn; axisOpacity?: number}) => {
  const long = axis ? 1.86 / pose.scale / Math.sqrt(dot(axis.axis, axis.axis)) : 0;
  return (
    <>
      <Posed pose={pose}>
        {CUBE.faces.map((_, i) => <Sheet key={i} points={pointsOf(CUBE, i)} color={COLORS.blue} opacity={0.14} />)}
        <Bars segments={segmentsOf(CUBE)} radius={0.024} color={EDGE} />
        {DIAGONALS.map(([a, b], i) => (
          <group key={i}>
            <Bars segments={[[CUBE.vertices[a], CUBE.vertices[b]]]} radius={0.055 * diagonals} color={HUES[i]} glow={0.15} />
            <Dots points={[CUBE.vertices[a], CUBE.vertices[b]]} radius={0.12 * diagonals} color={HUES[i]} />
          </group>
        ))}
      </Posed>
      {axis && axisOpacity > 0.01 ? (
        <Posed pose={{...pose, turn: VIEW}}>
          <Bars segments={[[axis.axis.map((x) => -x * long) as unknown as Vec3, axis.axis.map((x) => x * long) as unknown as Vec3]]} radius={0.022 * axisOpacity} color={COLORS.text} glow={0.5} />
        </Posed>
      ) : null}
    </>
  );
};
/** 対角線の両端の番号。奥の端は薄くする */
const Numbers = ({pose, opacity = 1}: {pose: Pose; opacity?: number}) => (
  <Overlay>
    {DIAGONALS.flatMap((ends, i) => ends.map((v) => ({i, v, ...project(CUBE.vertices[v], pose)})))
      .sort((a, b) => b.depth - a.depth)
      .map(({i, v, x, y, depth}) => (
        <Tag key={v} x={x} y={y} color={HUES[i]} size={34} opacity={opacity * (depth < 7.6 ? 1 : 0.28)}>{String(i + 1)}</Tag>
      ))}
  </Overlay>
);

const Count = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const order = [FACE_TURN, CORNER_TURN, EDGE_TURN, FACE_TURN_2, CORNER_TURN];
  const first = t('a1', 0.1);
  const slot = (t('a2', 0.95) - first) / order.length;
  const {q} = play(order.map((i) => TURNS[i]), DIAGONALS, order.map((_, i) => first + i * slot), frame);
  return (
    <>
      <Stage>
        <Posed pose={{turn: VIEW.clone().multiply(q), scale: 1.06}}>
          {CUBE.faces.map((_, i) => <Sheet key={i} points={pointsOf(CUBE, i)} color={FACE_HUES[i]} opacity={0.82} />)}
          <Bars segments={segmentsOf(CUBE)} radius={0.03} color={COLORS.text} />
          <Dots points={CUBE.vertices} radius={0.045} color={COLORS.text} />
        </Posed>
        <Posed pose={{turn: VIEW, scale: 1.09}}>
          <Bars segments={segmentsOf(CUBE)} radius={0.012} color={COLORS.muted} />
        </Posed>
      </Stage>
      <Panel title="立方体の回転と">
        <Step at={10} top={186} size={68} style={{fontWeight: 900, color: COLORS.yellow}}>4 文字の並べ替え</Step>
        <Step at={t('a2', 0.02)} top={390} size={48}>上に来る面：<span style={{color: COLORS.cyan}}>6 通り</span></Step>
        <Step at={t('a2', 0.36)} top={474} size={48}>その面の向き：<span style={{color: COLORS.cyan}}>4 通り</span></Step>
        <Box at={t('a2', 0.7)} top={610} size={60}>6 × 4 = 24 通り</Box>
      </Panel>
    </>
  );
};

const Diagonals = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const order = [FACE_TURN, CORNER_TURN, EDGE_TURN];
  const starts = [0.08, 0.42, 0.74].map((at) => t('b2', at));
  const {q, index, p, before, perm} = play(order.map((i) => TURNS[i]), DIAGONALS, starts, frame, 42);
  const pose: Pose = {turn: VIEW.clone().multiply(q), scale: 1.04};
  const shown = ramp(frame, t('b1', 0.35), 24);
  const all = t('b3', 0.08);
  const listed = frame >= all - 8;
  return (
    <>
      <Stage>
        <Cube pose={pose} diagonals={shown} axis={TURNS[order[Math.max(0, index)]]} axisOpacity={index < 0 || listed ? 0 : 1 - ramp(frame, starts[index] + 44, 10)} />
      </Stage>
      <Numbers pose={pose} opacity={shown} />
      <Panel title="4 本の対角線">
        <Step at={t('b1', 0.5)} top={206} size={42}>回すと、対角線が入れ替わる</Step>
        {index >= 0 && !listed ? <Diagram top={330} perm={perm} before={before} progress={p} /> : null}
        {listed ? (
          <svg width={672} height={400} style={{position: 'absolute', top: 292}}>
            {ACTIONS.map((a, i) => {
              const o = ramp(frame, all + i * 3, 10);
              return <g key={i} opacity={o}><Strings perm={a} width={86} height={72} r={8} x={(i % 6) * 114 + 8} y={Math.floor(i / 6) * 98 + 6} /></g>;
            })}
          </svg>
        ) : null}
        <Box at={t('b3', 0.5)} top={724} height={112} size={46}>24 回転 ⇔ 4! = 24 通り</Box>
      </Panel>
    </>
  );
};

const KINDS = [
  {name: '面の軸 90°', count: 6, effect: '4 本が順に'},
  {name: '面の軸 180°', count: 3, effect: '2 本ずつ'},
  {name: '頂点の軸 120°', count: 8, effect: '3 本が順に'},
  {name: '辺の軸 180°', count: 6, effect: '2 本だけ'},
  {name: '回さない', count: 1, effect: 'そのまま'},
];
const Types = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const order = [FACE_TURN, FACE_TURN, CORNER_TURN, EDGE_TURN, FACE_TURN_2, CORNER_TURN];
  const starts = [t('c1', 0.4), t('c1', 0.75), t('c2', 0.1), t('c2', 0.6), t('c3', 0.06), t('c3', 0.36)];
  const {q, index, p, before, perm} = play(order.map((i) => TURNS[i]), DIAGONALS, starts, frame, 40);
  const pose: Pose = {turn: VIEW.clone().multiply(q), scale: 1.04};
  const row = index < 0 ? -1 : [0, 0, 2, 3, -1, -1][index];
  const table = index < 4;
  const [first, second] = [ACTIONS[FACE_TURN_2], ACTIONS[CORNER_TURN]];
  return (
    <>
      <Stage>
        <Cube pose={pose} axis={TURNS[order[Math.max(0, index)]]} axisOpacity={index < 0 ? 0 : 1} />
      </Stage>
      <Numbers pose={pose} />
      <Panel title="回転の種類 = 並べ替えの型">
        {table ? (
          <>
            {KINDS.map(({name, count, effect}, i) => (
              <Step key={name} at={t('c1', 0.05) + i * 5} top={204 + i * 60} size={38} style={{color: i === row ? COLORS.yellow : COLORS.text}}>
                <span style={{display: 'inline-block', width: 290}}>{name}</span>
                <span style={{display: 'inline-block', width: 110}}>{count} 個</span>
                {effect}
              </Step>
            ))}
            {index >= 0 ? <Diagram top={560} perm={perm} before={before} progress={p} /> : null}
          </>
        ) : (
          <>
            <Step at={starts[4]} top={196} size={40}>先に <span style={{color: COLORS.cyan}}>A</span>、続けて <span style={{color: COLORS.orange}}>B</span></Step>
            <svg width={672} height={400} style={{position: 'absolute', top: 276, overflow: 'visible'}}>
              <Strings perm={first} before={[0, 1, 2, 3]} progress={index === 4 ? p : 1} width={384} height={180} r={24} x={110} y={0} />
              <text x={30} y={104} fontSize={48} fontWeight={900} fill={COLORS.cyan}>A</text>
              {index === 5 ? <Strings perm={second} before={first.reduce<number[]>((s, to, from) => ((s[to] = from), s), [])} progress={p} width={384} height={180} r={24} x={110} y={132} /> : null}
              {index === 5 ? <text x={30} y={236} fontSize={48} fontWeight={900} fill={COLORS.orange}>B</text> : null}
            </svg>
            <Step at={t('c3', 0.55)} top={614} size={40}>回転のかけ算 = 並べ替えのかけ算</Step>
            <Box at={t('c3', 0.78)} top={710} height={122} size={52}>回転群 ≅ S<Sub>4</Sub>（同型）</Box>
          </>
        )}
      </Panel>
    </>
  );
};

const INNER = innerCubes(DODECAHEDRON);
const CORNERS = INNER.map((c) => c.corners);
const SPINS = rotationsOf(DODECAHEDRON);
const SIZE = 1.72 / circumradius(DODECAHEDRON);
const spinOf = (degrees: number, skip: number) => SPINS.filter((r) => Math.round(r.angle * DEG) === degrees)[skip];
const TOUR = [spinOf(72, 2), spinOf(120, 5), spinOf(180, 3), spinOf(144, 4), spinOf(120, 9)];

const Dodeca = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const begin = t('d2', 0.03);
  const slot = 74;
  const {q, index, p, before, perm} = play(TOUR, CORNERS, TOUR.map((_, i) => begin + i * slot), frame, 46);
  const drift = 0.45 * ramp(frame, 0, t('d1', 1));
  const pose: Pose = {turn: euler(0.3, -0.75 + drift).multiply(q), scale: SIZE, position: [0, 0.14, 0]};
  const [one, rest] = [t('d1', 0.45), t('d1', 0.8)];
  const group = t('d3', 0.02);
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Body solid={DODECAHEDRON} face={() => ({color: COLORS.blue, opacity: 0.1})} edge={0.014 / SIZE} edgeColor="#64748b" dot={0.045 / SIZE} dotColor={COLORS.text} />
          {INNER.map(({edges}, i) => (
            <Bars key={i} segments={edges.map(([a, b]) => [DODECAHEDRON.vertices[a], DODECAHEDRON.vertices[b]])} radius={(0.026 * ramp(frame, i === 0 ? one : rest + (i - 1) * 9, 16)) / SIZE} color={HUES[i]} glow={0.2} />
          ))}
          <Sheets corners={0} opacity={0.2 * ramp(frame, one, 16) * (1 - ramp(frame, rest, 16))} />
        </Posed>
      </Stage>
      <Caption opacity={ramp(frame, one, 14) * (1 - ramp(frame, t('d2') - 8, 10))}>隠れた立方体：<span style={{color: COLORS.yellow}}>{frame < rest ? 1 : Math.min(5, 2 + Math.floor((frame - rest) / 9))} つ</span></Caption>
      <Panel title="正十二面体の中の立方体">
        {index >= 0 && frame < group ? <Diagram top={210} perm={perm} before={before} progress={p} size={6} /> : null}
        <Step at={group} top={210} size={42}>5 次方程式の解の公式</Step>
        <Step at={group + 8} top={276} size={42}>→ 一般には<span style={{color: ROSE}}>存在しない</span></Step>
        <Step at={group + 16} top={344} size={34} style={{fontWeight: 500, color: COLORS.muted}}>A<Sub>5</Sub> が「単純」な群であることによる</Step>
        <Step at={t('d2', 0.2)} top={468} size={46}>回転：<span style={{color: COLORS.cyan}}>60 通り</span></Step>
        <Step at={t('d2', 0.55)} top={544} size={46}>並べ替え：5! = 120 通り</Step>
        <Box at={t('d2', 0.8)} top={654} size={54}>120 ÷ 2 = 60 … A<Sub>5</Sub></Box>
        <Step at={t('d2', 0.88)} top={796} size={34} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>偶数回の入れ替えでできる並べ替え</Step>
      </Panel>
    </>
  );
};
/** 立方体 i の面を塗る */
const Sheets = ({corners, opacity}: {corners: number; opacity: number}) => {
  const c = INNER[corners].corners.map((v) => DODECAHEDRON.vertices[v]);
  return [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].map((f, i) => (
    <Sheet key={i} points={f.map((k) => c[k])} color={HUES[corners]} opacity={opacity} />
  ));
};

export const Video = () => <NarratedVideo id="rotations" timeline={TIMELINE} views={{count: Count, diagonals: Diagonals, types: Types, dodeca: Dodeca}} />;
