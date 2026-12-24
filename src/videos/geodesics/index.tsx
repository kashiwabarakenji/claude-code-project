import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {CUBE, sub} from '../../geometry/polyhedra';
import type {Vec3} from '../../geometry/polyhedra';
import {openRoom, ROOM, ROUTES} from '../../geometry/room';
import type {Wall} from '../../geometry/room';
import {Bars, Box, Caption, Dots, middle, mix, Panel, pointsOf, ROSE, segmentsOf, Sheet, Stage, Step, VIOLET} from '../../narrated/kit';
import type {Segment} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp, Sqrt} from '../../narrated/parts';
import {euler, Overlay, Posed, project} from '../../narrated/space';
import type {Pose} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const PAINT: Record<Wall, string> = {start: COLORS.blue, end: COLORS.blue, ceiling: COLORS.cyan, side: COLORS.orange, floor: VIOLET};
const NAMES: Record<Wall, string> = {start: '手前の壁', end: '奥の壁', ceiling: '天井', side: '横の壁', floor: '床'};
const [L, W] = [ROOM.length, ROOM.side];
const BOX: Vec3[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i): Vec3 => [i & 1 ? L : 0, i & 2 ? W : 0, i & 4 ? W : 0]);
const BOX_EDGES: Segment[] = BOX.flatMap((a, i) => [1, 2, 4].filter((b) => !(i & b)).map((b): Segment => [a, BOX[i | b]]));

/** 開いた図は、長さの向きを画面の横にして正面から見る */
const FLAT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1));
/** 図の全体が中央に来る置き方 */
const place = (points: readonly Vec3[], open: number, sway: number): Pose => {
  const turn = euler(0.42, -0.5 + sway).slerp(FLAT, open);
  const moved = points.map((p) => new THREE.Vector3(...p).applyQuaternion(turn));
  const range = (k: 'x' | 'y' | 'z') => [Math.min(...moved.map((p) => p[k])), Math.max(...moved.map((p) => p[k]))];
  const center = (k: 'x' | 'y' | 'z') => (range(k)[0] + range(k)[1]) / 2;
  const half = (k: 'x' | 'y' | 'z') => (range(k)[1] - range(k)[0]) / 2;
  // 手前ほど大きく見えることも入れて、開く途中でも枠に収まる大きさにする（7.6 はカメラまでの距離）
  const fit = (limit: number, size: number) => (limit * 7.6) / (7.6 * size + limit * half('z'));
  const scale = Math.min(mix(0.128, 0.083, open), fit(2.5, half('x')), fit(1.92, half('y')));
  return {turn, scale, position: [-center('x') * scale, -center('y') * scale + 0.16, -center('z') * scale]};
};
/** 道の全長に対する割合 progress までの線分 */
const partial = (path: readonly Vec3[], progress: number): Segment[] => {
  const lengths = path.slice(1).map((p, i) => Math.hypot(...sub(p, path[i])));
  let left = progress * lengths.reduce((s, x) => s + x, 0);
  return lengths.flatMap((l, i) => {
    const k = Math.min(1, left / l);
    left -= l;
    return k <= 0 ? [] : [[path[i], path[i].map((x, j) => x + (path[i + 1][j] - x) * k) as unknown as Vec3] as const];
  });
};

const Room = ({route, open, progress, sway = 0, names = 0, legs = 0}: {route: number; open: number; progress: number; sway?: number; names?: number; legs?: number}) => {
  const {walls, path} = openRoom(ROUTES[route], open);
  const pose = place([...walls.flatMap((w) => w.points), ...(open < 1 ? BOX.map((p) => p.map((x, i) => mix(x, walls[0].points[0][i], open)) as unknown as Vec3) : [])], open, sway);
  const [spider, fly] = [path[0], path[path.length - 1]];
  const s = pose.scale;
  const corner: Vec3 = [0, fly[1], spider[2]];
  const label = (p: Vec3, text: string, color: string, size: number, opacity: number, dx = 0, dy = 0) => {
    const {x, y} = project(p, pose);
    return <text key={text} x={x + dx} y={y + dy} textAnchor="middle" fontSize={size} fontWeight={900} fill={color} opacity={opacity} stroke={COLORS.bg} strokeWidth={8} paintOrder="stroke">{text}</text>;
  };
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Bars segments={BOX_EDGES} radius={(0.012 * Math.max(0, 1 - open * 12)) / s} color="#64748b" />
          {walls.map(({wall, points}) => (
            <group key={wall}>
              <Sheet points={points} color={PAINT[wall]} opacity={0.34} />
              <Bars segments={points.map((p, i) => [p, points[(i + 1) % 4]])} radius={0.014 / s} color={COLORS.text} />
            </group>
          ))}
          <Bars segments={partial(path, progress)} radius={0.035 / s} color={COLORS.yellow} glow={0.4} />
          <Bars segments={[[spider, corner], [corner, fly]]} radius={(0.02 * legs) / s} color={COLORS.text} />
          <Dots points={[spider]} radius={0.085 / s} color={ROSE} />
          <Dots points={[fly]} radius={0.085 / s} color={COLORS.text} />
        </Posed>
      </Stage>
      <Overlay>
        {names > 0 ? walls.map(({wall, points}) => {
          const c = middle(points);
          const lift: Vec3 = [c[0], c[1], c[2] + (wall === 'end' && route === 1 ? -4.2 : wall === 'start' || wall === 'end' ? 4.2 : 3)];
          return label(lift, NAMES[wall], PAINT[wall], 28, names);
        }) : null}
        {label(spider, 'クモ', ROSE, 34, 1, 0, 56)}
        {label(fly, 'ハエ', COLORS.text, 34, 1, 0, -28)}
        {legs > 0 ? [label(middle([spider, corner]), '32', COLORS.text, 44, legs, 0, 46), label(middle([corner, fly]), '24', COLORS.text, 44, legs, 48, 16), label(middle([spider, fly]), '40', COLORS.yellow, 52, legs, -30, -34)] : null}
      </Overlay>
    </>
  );
};

const Intro = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  return (
    <>
      <Room route={2} open={0} progress={0} sway={0.14 * Math.sin(frame / 60)} />
      <Panel title="箱の表面の">
        <Step at={10} top={186} size={76} style={{fontWeight: 900, color: COLORS.yellow}}>最短経路</Step>
        <Step at={t('a1', 0.05)} top={380} size={46}>部屋：30 × 12 × 12</Step>
        <Step at={t('a1', 0.4)} top={460} size={46}><span style={{color: ROSE}}>クモ</span>：手前の壁、上から 1</Step>
        <Step at={t('a1', 0.7)} top={536} size={46}>ハエ：奥の壁、下から 1</Step>
        <Step at={t('a1', 0.75)} top={606} size={36} style={{fontWeight: 500, color: COLORS.muted}}>どちらも、左右のまん中</Step>
        <Box at={t('a2', 0.3)} top={710} size={52}>最も短い道のりは？</Box>
      </Panel>
    </>
  );
};

const LISTED = [
  {name: '天井', length: '42'},
  {name: '天井 → 横の壁', length: '約 40.7'},
  {name: '天井 → 横の壁 → 床', length: '40'},
];
const Unfold = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const changes = [t('b3') - 6, t('b4') - 6];
  const route = frame < changes[0] + 28 ? 0 : frame < changes[1] + 28 ? 1 : 2;
  const opened = route === 0
    ? ramp(frame, t('b1', 0.05), 70) * (1 - ramp(frame, changes[0], 26))
    : route === 1
      ? ramp(frame, changes[0] + 30, 44) * (1 - ramp(frame, changes[1], 26))
      : ramp(frame, changes[1] + 30, 50);
  const draw = [t('b2', 0.15), changes[0] + 80, changes[1] + 86][route];
  const progress = ramp(frame, draw, 50) * (opened < 0.999 && frame > draw ? 0 : 1);
  const best = ramp(frame, t('b4', 0.7), 14);
  return (
    <>
      <Room route={route} open={opened} progress={progress} names={ramp(opened, 0.9, 0.1)} />
      <Caption opacity={ramp(frame, draw + 40, 12) * (progress > 0 ? 1 : 0)}>長さ <span style={{color: COLORS.yellow}}>{LISTED[route].length}</span></Caption>
      <Panel title="切り開いて、直線を引く">
        {LISTED.map(({name, length}, i) => (
          <Step key={name} at={i === 0 ? t('b2', 0.1) : changes[i - 1] + 40} top={226 + i * 96} size={44} style={{color: i === route ? COLORS.text : COLORS.muted}}>
            <span style={{display: 'inline-block', width: 470}}>{name}</span>
            <span style={{color: i === route ? COLORS.yellow : COLORS.muted}}>{length}</span>
          </Step>
        ))}
        <Box at={t('b4', 0.7)} top={570} size={56}>最短は 40</Box>
        <Step at={t('b4', 0.75)} top={722} size={40} style={{opacity: best, textAlign: 'center'}}>6 つの面のうち、5 つを通る</Step>
      </Panel>
    </>
  );
};

const Why = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const open = 1 - ramp(frame, t('c2') - 4, 70);
  return (
    <>
      <Room route={2} open={open} progress={1} legs={ramp(frame, t('c1', 0.1), 16) * (1 - ramp(frame, t('c2') - 20, 14))} sway={(1 - open) * 0.45 * Math.sin(Math.max(0, frame - t('c2', 0.3)) / 45)} />
      <Panel title="三平方の定理で確かめる">
        <Step at={t('c1', 0.12)} top={222} size={46}>横：1 + 30 + 1 = 32</Step>
        <Step at={t('c1', 0.24)} top={296} size={46}>縦：6 + 12 + 6 = 24</Step>
        <Box at={t('c1', 0.42)} top={404} size={52}>32² + 24² = 1600 = 40²</Box>
        <Step at={t('c2', 0.1)} top={600} size={44}>各面の上では、まっすぐ</Step>
        <Step at={t('c2', 0.35)} top={670} size={44}>境目でも、開けばまっすぐ</Step>
        <Step at={t('c2', 0.7)} top={764} size={56} style={{color: COLORS.yellow, fontWeight: 900}}>→ 測地線</Step>
      </Panel>
    </>
  );
};

const A = CUBE.vertices.findIndex((v) => v[0] === -1 && v[1] === -1 && v[2] === 1);
const B = CUBE.vertices.findIndex((v) => v[0] === 1 && v[1] === 1 && v[2] === -1);
const VIA = CUBE.edges.filter(([a, b]) => ![A, B].includes(a) && ![A, B].includes(b)).map(([a, b]) => middle([CUBE.vertices[a], CUBE.vertices[b]]));
const HUES = [COLORS.yellow, COLORS.orange, ROSE, VIOLET, COLORS.cyan, '#4ade80'];

const Cube = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const pose: Pose = {turn: euler(0.45, -0.45 + 0.9 * ramp(frame, t('d1', 0.6), 200) * Math.sin(Math.max(0, frame - t('d1', 0.6)) / 70)), scale: 1.0, position: [0, 0.12, 0]};
  const one = ramp(frame, t('d1', 0.3), 50);
  const all = t('d1', 0.68);
  const ends = [CUBE.vertices[A], CUBE.vertices[B]].map((p) => project(p, pose));
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          {CUBE.faces.map((_, i) => <Sheet key={i} points={pointsOf(CUBE, i)} color={COLORS.blue} opacity={0.2} />)}
          <Bars segments={segmentsOf(CUBE)} radius={0.02} color="#94a3b8" />
          {VIA.map((m, i) => (
            <Bars key={i} segments={partial([CUBE.vertices[A], m, CUBE.vertices[B]], i === 0 ? one : ramp(frame, all + i * 8, 30))} radius={0.036} color={HUES[i]} glow={0.3} />
          ))}
          <Dots points={[CUBE.vertices[A], CUBE.vertices[B]]} radius={0.1} color={COLORS.text} />
        </Posed>
      </Stage>
      <Overlay>
        {ends.map(({x, y}, i) => <text key={i} x={x + (i ? 40 : -40)} y={y + (i ? -18 : 34)} textAnchor="middle" fontSize={40} fontWeight={900} fill={COLORS.text} stroke={COLORS.bg} strokeWidth={8} paintOrder="stroke">{'PQ'[i]}</text>)}
      </Overlay>
      <Caption opacity={ramp(frame, all + 50, 14)}>同じ長さの最短経路が <span style={{color: COLORS.yellow}}>6 本</span></Caption>
      <Panel title="立方体なら">
        <svg width={672} height={270} style={{position: 'absolute', top: 206, opacity: ramp(frame, t('d1', 0.2), 16)}}>
          {[0, 1].map((i) => <rect key={i} x={136 + i * 200} y={34} width={200} height={200} fill={`${COLORS.blue}33`} stroke={COLORS.text} strokeWidth={4} />)}
          <line x1={136} y1={234} x2={136 + 400 * one} y2={234 - 200 * one} stroke={COLORS.yellow} strokeWidth={8} strokeLinecap="round" />
          <text x={108} y={252} fontSize={36} fontWeight={900} fill={COLORS.text} textAnchor="middle">P</text>
          <text x={564} y={48} fontSize={36} fontWeight={900} fill={COLORS.text} textAnchor="middle">Q</text>
        </svg>
        <Box at={t('d1', 0.45)} top={498} size={52}><Sqrt>2² + 1²</Sqrt>&nbsp;=&nbsp;<Sqrt>5</Sqrt>&nbsp;≒ 2.24</Box>
        <Step at={t('d1', 0.55)} top={650} size={40} style={{color: COLORS.muted}}>辺だけを通る道：3</Step>
        <Step at={t('d1', 0.6)} top={712} size={40} style={{color: COLORS.muted}}>面の対角線と辺：1 + <Sqrt>2</Sqrt> ≒ 2.41</Step>
        <Step at={t('d2', 0.4)} top={806} size={40}>応用：ロボット、3D の画像処理</Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="geodesics" timeline={TIMELINE} views={{room: Intro, unfold: Unfold, why: Why, cube: Cube}} />;
