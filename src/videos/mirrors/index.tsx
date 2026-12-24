import {useCurrentFrame} from 'remotion';
import {unit} from '../../geometry/halfspaces';
import {allMirrors, chambers, kaleidoscope, reflected, wythoff} from '../../geometry/mirrors';
import type {Kaleidoscope} from '../../geometry/mirrors';
import {dot} from '../../geometry/polyhedra';
import type {Vec3} from '../../geometry/polyhedra';
import {arcOf, Ball, Patch, Ring} from '../../narrated/globe';
import {Bars, Box, Caption, Dots, middle, mix, Panel, pointsOf, segmentsOf, Sheet, Stage, Step, VIOLET} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp} from '../../narrated/parts';
import {facing} from '../../narrated/shapes';
import {euler, Overlay, Posed, project} from '../../narrated/space';
import type {Pose} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {cross} from '../../geometry/polyhedra';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const HUES = [COLORS.blue, COLORS.orange, COLORS.cyan];

/** 2 枚の鏡。くさびの中の点を動かし、6 個の像をつなぐ */
const Two = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const [cx, cy] = [576, 450];
  const sway = ramp(frame, t('a2', 0.05), 20);
  const u = (frame - t('a2', 0.05)) / 34;
  const angle = Math.PI / 6 + sway * 0.46 * Math.sin(u);
  const r = 250 + sway * 60 * Math.sin(u * 0.6);
  // くさびの真ん中を真上に向ける
  const at = (a: number) => ({x: cx + r * Math.sin(a - Math.PI / 6), y: cy - r * Math.cos(a - Math.PI / 6)});
  const points = [0, 1, 2].flatMap((k) => [at((2 * k * Math.PI) / 3 + angle), at((2 * (k + 1) * Math.PI) / 3 - angle)]);
  const seen = (k: number) => (k === 0 ? 1 : ramp(frame, t('a1', 0.55) + k * 7, 14));
  const lines = ramp(frame, t('a1', 0.9), 24);
  const ray = (a: number, l: number) => ({x: cx + l * Math.sin(a - Math.PI / 6), y: cy - l * Math.cos(a - Math.PI / 6)});
  const mirrors = [0, Math.PI / 3];
  const wedge = [ray(0, 390), ray(Math.PI / 3, 390)];
  return (
    <>
      <Overlay>
        <path d={`M${cx} ${cy} L${wedge[0].x} ${wedge[0].y} A390 390 0 0 1 ${wedge[1].x} ${wedge[1].y} Z`} fill={COLORS.blue} opacity={0.16} />
        {[2, 3, 4, 5].map((k) => { const e = ray((k * Math.PI) / 3, 390); return <line key={k} x1={cx} y1={cy} x2={e.x} y2={e.y} stroke="#64748b" strokeWidth={4} strokeDasharray="12 12" opacity={0.7 * seen(3)} />; })}
        <polygon points={points.map((p) => `${p.x},${p.y}`).join(' ')} fill={COLORS.yellow} fillOpacity={0.12 * lines} stroke={COLORS.yellow} strokeWidth={8} strokeOpacity={lines} strokeLinejoin="round" />
        {mirrors.map((a) => { const e = ray(a, 400); return <line key={a} x1={cx} y1={cy} x2={e.x} y2={e.y} stroke="#e2e8f0" strokeWidth={12} strokeLinecap="round" />; })}
        <path d={`M${ray(0, 80).x} ${ray(0, 80).y} A80 80 0 0 1 ${ray(Math.PI / 3, 80).x} ${ray(Math.PI / 3, 80).y}`} fill="none" stroke={COLORS.cyan} strokeWidth={5} />
        <text x={cx} y={cy - 100} textAnchor="middle" fontSize={40} fontWeight={900} fill={COLORS.cyan}>60°</text>
        {points.map((p, k) => <circle key={k} cx={p.x} cy={p.y} r={k === 0 ? 24 : 18} fill={k === 0 ? COLORS.yellow : COLORS.orange} opacity={seen(k)} />)}
      </Overlay>
      <Panel title="鏡だけでつくる">
        <Step at={10} top={186} size={72} style={{fontWeight: 900, color: COLORS.yellow}}>多面体</Step>
        <Step at={t('a1', 0.1)} top={350} size={46}>2 枚の鏡、間の角は 60°</Step>
        <Step at={t('a1', 0.6)} top={424} size={46}>360° ÷ 60° = 6 個に見える</Step>
        <Step at={t('a2', 0.1)} top={530} size={44}><span style={{color: COLORS.yellow}}>本物の点</span>を動かすと、</Step>
        <Step at={t('a2', 0.1)} top={594} size={44}><span style={{color: COLORS.orange}}>像</span>もそろって動く</Step>
      </Panel>
    </>
  );
};

const K: Record<number, Kaleidoscope> = {3: kaleidoscope(3), 4: kaleidoscope(4), 5: kaleidoscope(5)};
const center = (k: Kaleidoscope) => unit(middle(k.corners));
/** 基本の三角形を正面に向ける */
const FRONT = (() => {
  const f = center(K[4]);
  const right = unit(cross([0.2, 1, 0.1], f));
  return facing(right, cross(f, right), f);
})();
const CELLS = Object.fromEntries([3, 4, 5].map((p) => [p, chambers(K[p]).map((c) => ({c, even: dot(cross(c[0], c[1]), c[2]) > 0, near: dot(unit(middle(c)), center(K[p]))}))]));

/** 鏡 1 枚：中心と 2 つの角を通る扇形 */
const Mirror = ({a, b, opacity, reach = 1.22}: {a: Vec3; b: Vec3; opacity: number; reach?: number}) => {
  const rim = [...arcOf(a, b).map(([p]) => p), b].map((p) => p.map((x) => x * reach) as unknown as Vec3);
  return (
    <>
      <Sheet points={[[0, 0, 0], ...rim]} color="#cbd5e1" opacity={0.45 * opacity} />
      <Bars segments={[[[0, 0, 0], rim[0]], [[0, 0, 0], rim[rim.length - 1]], ...rim.slice(1).map((p, i) => [rim[i], p] as const)]} radius={0.012 * opacity} color={COLORS.text} />
    </>
  );
};
const ANGLES = ['60°', '90°', '45°'];
const Three = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const k = K[4];
  const settle = ramp(frame, t('b2', 0.02), 30);
  const grow = ramp(frame, t('b2', 0.02) + 26, 66);
  const pose: Pose = {turn: euler(-0.55 * (1 - grow) + 0.12, -0.75 * (1 - grow) + 0.35 * Math.sin(frame / 90) + grow * 0.2).multiply(FRONT), scale: mix(2.2, 1.58, settle), position: [mix(0.25, 0, settle), mix(-0.7, 0, settle), 0]};
  const angles = ramp(frame, t('b1', 0.35), 20) * (1 - ramp(frame, t('b2', 0.02), 16));
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          {grow > 0.01 ? CELLS[4].map(({c, even, near}, i) => <Patch key={i} points={c} color={even ? COLORS.blue : '#1e3a8a'} opacity={0.92 * ramp(grow, (1 - near) * 0.42, 0.14)} radius={0.995} />) : null}
          <Patch points={k.corners} color={COLORS.yellow} opacity={0.7 * ramp(frame, t('b1', 0.2), 20)} radius={1.004} />
          {[[1, 2], [0, 2], [0, 1]].map(([a, b], i) => <Mirror key={i} a={k.corners[a]} b={k.corners[b]} opacity={ramp(frame, 4 + i * 10, 18) * (1 - grow)} />)}
          <Dots points={k.corners} radius={0.035} color="#ffffff" />
        </Posed>
      </Stage>
      <Overlay>
        {k.corners.map((c, i) => {
          const m = middle(k.corners);
          const out = c.map((x, j) => (x + (x - m[j]) * 0.42) * 1.06) as unknown as Vec3;
          const {x, y} = project(out, pose);
          return <text key={i} x={x} y={y + 14} textAnchor="middle" fontSize={44} fontWeight={900} fill={COLORS.cyan} stroke={COLORS.bg} strokeWidth={9} paintOrder="stroke" opacity={angles}>{ANGLES[i]}</text>;
        })}
      </Overlay>
      <Caption opacity={ramp(frame, t('b2', 0.45), 16)}>{K[4].group.length} 個の同じ三角形</Caption>
      <Panel title="3 枚の鏡">
        <Step at={t('b1', 0.35)} top={224} size={46}>鏡の間の角：90°、60°、45°</Step>
        <Step at={t('b2', 0.05)} top={320} size={44}>鏡の像も、また鏡になる</Step>
        <Step at={t('b2', 0.2)} top={394} size={44}>球面の鏡は、全部で {allMirrors(k).length} 枚分</Step>
        <Box at={t('b2', 0.55)} top={520} height={150} size={46}>48 = 立方体の回転 24<br />× 鏡映 2</Box>
      </Panel>
    </>
  );
};

type Stop = {w: Vec3; name: string};
const STOPS: Stop[] = [
  {w: [0, 0, 1], name: '正八面体'}, {w: [1, 0, 0], name: '立方体'}, {w: [1, 1, 0], name: '切頂立方体'}, {w: [0, 1, 0], name: '立方八面体'},
  {w: [0, 1, 1], name: '切頂八面体'}, {w: [1, 0, 1], name: '斜方立方八面体'}, {w: [1, 1, 1], name: '斜方切頂立方八面体'},
];
const START: Vec3 = [0.9, 0.35, 0.6];
/** 時刻ごとに、止まる位置から次の位置へ動く重み */
const weightsAt = (frame: number, starts: readonly number[], stops: readonly Vec3[], from: Vec3, move = 34): Vec3 => {
  let w = from;
  starts.forEach((s, i) => {
    const p = ramp(frame, s, move);
    if (p > 0) w = [0, 1, 2].map((k) => mix(w[k], stops[i][k], p)) as unknown as Vec3;
  });
  return w;
};
const Reflected = ({k, p, scale, opacity = 0.62}: {k: Kaleidoscope; p: Vec3; scale: number; opacity?: number}) => {
  const solid = reflected(k, p);
  return (
    <>
      {solid.faces.map((_, i) => <Sheet key={i} points={pointsOf(solid, i)} color={HUES[solid.tags[i]]} opacity={opacity} />)}
      <Bars segments={segmentsOf(solid)} radius={0.02 / scale} color={COLORS.text} />
      <Dots points={solid.vertices} radius={0.042 / scale} color={COLORS.yellow} />
    </>
  );
};
/** 三角形の中での点の位置を示す小さな図 */
const Inset = ({w, k, x, y}: {w: Vec3; k: Kaleidoscope; x: number; y: number}) => {
  const p = wythoff(k)(...w);
  // 球面の三角形を、正面から見た位置に描く
  const f = center(k);
  const right = unit(cross([0.2, 1, 0.1], f));
  const up = cross(f, right);
  const flat = (v: Vec3) => ({x: x + dot(v, right) * 330, y: y - dot(v, up) * 330});
  const c = k.corners.map(flat);
  const dotAt = flat(p);
  return (
    <svg width={672} height={330} style={{position: 'absolute', left: 0, top: 560}}>
      <polygon points={c.map((q) => `${q.x},${q.y}`).join(' ')} fill={COLORS.blue} fillOpacity={0.25} stroke={COLORS.text} strokeWidth={6} strokeLinejoin="round" />
      {c.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={9} fill={HUES[i]} />)}
      <circle cx={dotAt.x} cy={dotAt.y} r={20} fill={COLORS.yellow} stroke={COLORS.bg} strokeWidth={5} />
    </svg>
  );
};
const Shapes = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const c2 = t('c2', 0.02);
  const starts = [t('c1', 0.62), t('c1', 0.86), ...[0, 1, 2, 3, 4].map((i) => c2 + i * 78)];
  const w = weightsAt(frame, starts, STOPS.map((s) => s.w), START);
  const p = wythoff(K[4])(...w);
  const link = ramp(frame, t('c1', 0.3), 24);
  const now = starts.filter((s) => frame >= s + 34).length - 1;
  const moving = starts.some((s) => frame >= s && frame < s + 34);
  const pose: Pose = {turn: euler(0.15 + 0.12 * Math.sin(frame / 70), 0.25 + frame / 140).multiply(FRONT), scale: 1.62, position: [0, 0.03, 0]};
  const solid = reflected(K[4], p);
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          {link > 0.01 ? <Reflected k={K[4]} p={p} scale={1.62 / link} opacity={0.62 * link} /> : <Dots points={solid.vertices} radius={0.035} color={COLORS.orange} />}
          {link < 0.99 ? <Ball opacity={0.5 * (1 - link)} /> : null}
          <Dots points={[p]} radius={0.05} color={COLORS.yellow} glow={0.4} />
        </Posed>
      </Stage>
      <Caption opacity={now >= 0 && !moving ? 1 : 0}>{now >= 0 ? STOPS[now].name : ''}</Caption>
      <Panel title="点の位置で形が変わる">
        <Step at={t('c1', 0.1)} top={214} size={44}>三角形の中に、点を 1 つ</Step>
        <Step at={t('c1', 0.3)} top={284} size={44}>→ 映った点をつなぐ</Step>
        <Step at={8} top={392} size={44}>頂点 <span style={{color: COLORS.yellow}}>{solid.vertices.length}</span> 個、面 <span style={{color: COLORS.yellow}}>{solid.faces.length}</span> 枚</Step>
        <Step at={8} top={476} size={36} style={{fontWeight: 500, color: COLORS.muted}}>三角形の中での、点の位置</Step>
        <Inset w={w} k={K[4]} x={300} y={185} />
      </Panel>
    </>
  );
};

const FAMILY = [{p: 3, name: '60°', note: '正四面体の仲間', x: -1.62}, {p: 4, name: '45°', note: '立方体の仲間', x: 0}, {p: 5, name: '36°', note: '正二十面体の仲間', x: 1.62}];
const LOOP: Vec3[] = [[1, 1, 1], [0, 1, 1], [0, 0, 1], [1, 0, 1], [1, 0, 0], [1, 1, 0]];
const Angles = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const starts = LOOP.slice(1).map((_, i) => t('d1', 0.55) + i * 62);
  const w = weightsAt(frame, starts, LOOP.slice(1), LOOP[0], 32);
  const at = [t('d1', 0.12), 0, t('d1', 0.55)];
  return (
    <>
      <Stage>
        {FAMILY.map(({p, x}, i) => {
          const show = i === 1 ? 1 : ramp(frame, at[i], 20);
          const scale = 0.68 * show;
          return scale < 0.02 ? null : (
            <Posed key={p} pose={{turn: euler(0.35, 0.3 + frame / 110), scale, position: [x, 0.35, 0]}}>
              <Reflected k={K[p]} p={wythoff(K[p])(...w)} scale={scale * 1.5} opacity={0.66} />
            </Posed>
          );
        })}
      </Stage>
      <Overlay>
        {FAMILY.map(({p, name, note, x}, i) => (
          <g key={p} opacity={i === 1 ? 1 : ramp(frame, at[i], 20)} textAnchor="middle" fontWeight={900}>
            <text x={576 + x * 210} y={640} fontSize={56} fill={COLORS.yellow}>{name}</text>
            <text x={576 + x * 210} y={700} fontSize={36} fill={COLORS.text}>{note}</text>
            <text x={576 + x * 210} y={754} fontSize={34} fontWeight={500} fill={COLORS.muted}>三角形 {K[p].group.length} 個</text>
          </g>
        ))}
      </Overlay>
      <Panel title="角度を変えると">
        <Step at={t('d1', 0.05)} top={224} size={46}>90°、60°、そして <span style={{color: COLORS.yellow}}>θ</span></Step>
        <Step at={t('d2', 0.02)} top={340} size={44}>球面の三角形は、内角の和が</Step>
        <Step at={t('d2', 0.02)} top={404} size={44}>180° より大きい</Step>
        <Box at={t('d2', 0.25)} top={510} height={150} size={48}>90° + 60° + θ &gt; 180°<br />→ θ は 60°、45°、36°</Box>
        <Step at={t('d2', 0.6)} top={700} size={42}>30° … ちょうど 180° で、平面</Step>
      </Panel>
    </>
  );
};

const End = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const pose: Pose = {turn: euler(0.4, frame / 90), scale: 1.6, position: [0, 0.03, 0]};
  const w = ramp(frame, t('e2', 0.02), 40);
  const p = wythoff(K[5])(1, mix(0, 1, w), mix(0, 1, w));
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          {CELLS[5].map(({c, even}, i) => (even ? <Patch key={i} points={c} color={VIOLET} opacity={0.5 * (1 - w)} radius={1.0} /> : null))}
          {allMirrors(K[5]).map((n, i) => <Ring key={i} normal={n} color="#c4b5fd" radius={0.007 * (1 - w)} />)}
          <Ball opacity={0.75 * (1 - w)} />
          {w > 0.01 ? <Reflected k={K[5]} p={p} scale={1.6 / w} opacity={0.7 * w} /> : null}
        </Posed>
      </Stage>
      <Panel title="鏡映がつくる群">
        <Step at={t('e1', 0.05)} top={224} size={46}>鏡の角度 → 対称な形の分類</Step>
        <Box at={t('e1', 0.5)} top={320} size={56}>コクセター群</Box>
        <Step at={t('e2', 0.1)} top={510} size={44}>4 次元以上でも同じ考え方</Step>
        <Step at={t('e2', 0.5)} top={584} size={44}>結晶、対称性の研究へ</Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="mirrors" timeline={TIMELINE} views={{two: Two, three: Three, shapes: Shapes, angles: Angles, end: End}} />;
