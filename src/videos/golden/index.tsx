import {interpolate, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {crossLength, isShortSide, linkOf, rectangleCorners, RECTANGLES} from '../../geometry/golden';
import {ICOSAHEDRON, PHI} from '../../geometry/platonic';
import type {Vec3} from '../../geometry/polyhedra';
import {Bars, Box, Dots, mix, Panel, ROSE, Sheet, Stage, Step} from '../../narrated/kit';
import type {Segment} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {Frac, ramp, Sqrt} from '../../narrated/parts';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const SCALE = 0.88;
const TINTS = [COLORS.cyan, COLORS.orange, COLORS.yellow];
const loopOf = (corners: readonly Vec3[], k: number): Segment[] =>
  RECTANGLES[k].map((a, i) => [corners[a], corners[RECTANGLES[k][(i + 1) % 4]]]);
const EDGES = ICOSAHEDRON.edges;

const Rects = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const corners = rectangleCorners(PHI);
  const dots = ramp(frame, t('a2', 0.02), 20);
  const lines = ramp(frame, t('a2', 0.32), 40);
  const skin = ramp(frame, t('a2', 0.6), 30);
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.35, 0.5 + frame * 0.007, 0]} scale={SCALE}>
          {RECTANGLES.map((r, k) => {
            const p = ramp(frame, 8 + k * 38, 28);
            return (
              <group key={k} scale={0.6 + 0.4 * p}>
                <Sheet points={r.map((i) => corners[i])} color={TINTS[k]} opacity={0.5 * p} />
                {p > 0 ? <Bars segments={loopOf(corners, k)} radius={0.034 * p} color={TINTS[k]} /> : null}
              </group>
            );
          })}
          <Bars segments={EDGES.map(([a, b]) => [corners[a], corners[b]] as const)} radius={0.026} progress={lines} />
          <Dots points={corners} radius={0.09 * dots} color={COLORS.text} />
          {ICOSAHEDRON.faces.map((f, i) => (
            <Sheet key={i} points={f.map((v) => corners[v])} color={COLORS.blue} opacity={0.16 * skin} />
          ))}
        </group>
      </Stage>
      <Panel title="3枚の長方形から">
        <Step at={t('a1', 0.1)} top={240} size={48}>同じ形の長方形 × 3</Step>
        <Step at={t('a2', 0.02)} top={336} size={48}>角は 4 × 3 = <span style={{color: COLORS.yellow}}>12 個</span></Step>
        <Step at={t('a2', 0.5)} top={432} size={48}>三角形が <span style={{color: COLORS.blue}}>20 枚</span></Step>
      </Panel>
    </>
  );
};

const Gauge = ({top, label, value, color}: {top: number; label: string; value: number; color: string}) => (
  <Step at={8} top={top} size={34}>
    <div style={{display: 'flex', justifyContent: 'space-between'}}>
      <span style={{color}}>{label}</span>
      <span>{value.toFixed(3)}</span>
    </div>
    <div style={{height: 20, borderRadius: 10, backgroundColor: 'rgba(148, 163, 184, 0.16)', marginTop: 6}}>
      <div style={{height: 20, borderRadius: 10, width: `${(value / 2.8) * 100}%`, backgroundColor: color}} />
    </div>
  </Step>
);

const Ratio = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const settle = t('b2', 0.45);
  const x = interpolate(
    frame,
    [0, t('b1', 0.15), t('b1', 0.6), t('b2', 0), t('b2', 0.05), settle],
    [PHI, PHI, 1.12, 1.95, 1.95, PHI],
    {extrapolateRight: 'clamp', easing: (v) => v * v * (3 - 2 * v)},
  );
  const corners = rectangleCorners(x);
  const length = crossLength(x);
  const off = Math.min(1, Math.abs(length - 2) / 0.12);
  const equal = off < 0.02;
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.35, 1.2 + frame * 0.005, 0]} scale={0.84}>
          {RECTANGLES.map((r, k) => (
            <group key={k}>
              <Sheet points={r.map((i) => corners[i])} color={TINTS[k]} opacity={0.34} />
            </group>
          ))}
          {ICOSAHEDRON.faces.map((f, i) => (
            <Sheet key={i} points={f.map((v) => corners[v])} color={equal ? COLORS.blue : ROSE} opacity={equal ? 0.2 : 0.1} />
          ))}
          <Bars segments={EDGES.filter(isShortSide).map(([a, b]) => [corners[a], corners[b]] as const)} radius={0.036} color={COLORS.text} />
          <Bars segments={EDGES.filter((e) => !isShortSide(e)).map(([a, b]) => [corners[a], corners[b]] as const)} radius={0.03} color={equal ? COLORS.text : ROSE} />
          <Dots points={corners} radius={0.07} />
        </group>
      </Stage>
      <Panel title="正三角形になる比は？">
        <Step at={8} top={204} size={54} style={{fontWeight: 900}}>
          2 : 2x　<span style={{color: COLORS.yellow}}>x = {x.toFixed(3)}</span>
        </Step>
        <Gauge top={312} label="長方形の短い辺" value={2} color={COLORS.text} />
        <Gauge top={404} label="長方形どうしを結ぶ辺" value={length} color={equal ? COLORS.cyan : ROSE} />
        <Step at={t('b2', 0.25)} top={526} size={44}>1² + (x − 1)² + x² = 2²</Step>
        <Step at={t('b2', 0.5)} top={602} size={50} style={{color: COLORS.yellow}}>⇔ x² = x + 1</Step>
        <Box at={t('b3', 0.15)} top={714} height={140} size={48}>
          φ =&nbsp;<Frac n={<>1 + <Sqrt>5</Sqrt></>} d="2" /> ≈ 1.618
        </Box>
      </Panel>
    </>
  );
};

const APEX = 1;
const LINK = linkOf(APEX);
const FACE_FRONT = new THREE.Quaternion().setFromUnitVectors(
  new THREE.Vector3(...ICOSAHEDRON.vertices[APEX]).normalize(),
  new THREE.Vector3(0, 0.42, 0.9).normalize(),
);

const Pentagon = ({ring, diagonal}: {ring: number; diagonal: number}) => {
  const R = 150;
  const point = (k: number) => [170 + R * Math.sin((2 * Math.PI * k) / 5), 165 - R * Math.cos((2 * Math.PI * k) / 5)];
  const path = (order: number[]) => order.map((k, i) => `${i ? 'L' : 'M'}${point(k).join(' ')}`).join(' ');
  return (
    <svg width={340} height={310} style={{display: 'block', overflow: 'visible'}}>
      <path d={`${path([0, 1, 2, 3, 4])} Z`} fill={COLORS.yellow} fillOpacity={0.12} stroke={COLORS.yellow} strokeWidth={7} strokeLinejoin="round" opacity={ring} />
      <path d={path([4, 1])} stroke={COLORS.orange} strokeWidth={8} strokeLinecap="round" opacity={diagonal} />
      <path d={`${path([0, 2, 4])} M${point(3).join(' ')} L${point(0).join(' ')} M${point(1).join(' ')} L${point(3).join(' ')}`} fill="none" stroke={COLORS.orange} strokeWidth={2.5} opacity={0.55 * diagonal} />
      <text x={170} y={104} textAnchor="middle" fontSize={40} fontWeight={900} fill={COLORS.orange} opacity={diagonal}>φ</text>
      <text x={170} y={328} textAnchor="middle" fontSize={36} fontWeight={900} fill={COLORS.yellow} opacity={ring}>1</text>
    </svg>
  );
};

const Penta = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const V = ICOSAHEDRON.vertices;
  const ring = ramp(frame, t('c1', 0.5), 34);
  const diagonal = ramp(frame, t('c2', 0.05), 26);
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.08 * Math.sin(frame / 50), 0.28 * Math.sin(frame / 70), 0]} scale={SCALE}>
          <group quaternion={FACE_FRONT}>
            {ICOSAHEDRON.faces.map((f, i) => (
              <Sheet key={i} points={f.map((v) => V[v])} color={COLORS.blue} opacity={f.includes(APEX) ? 0.16 + 0.12 * ring : 0.1} />
            ))}
            <Bars segments={EDGES.map(([a, b]) => [V[a], V[b]] as const)} radius={0.018} color="#94a3b8" />
            <Bars segments={LINK.map((a, i) => [V[a], V[LINK[(i + 1) % 5]]] as const)} radius={0.045} color={COLORS.yellow} progress={ring} />
            <Sheet points={RECTANGLES[0].map((i) => V[i])} color={COLORS.orange} opacity={0.32 * diagonal} />
            <Bars segments={[[V[0], V[3]]]} radius={0.055} color={COLORS.orange} progress={diagonal} />
            <Dots points={V} radius={0.06} />
            <Dots points={[V[APEX]]} radius={0.12} color={COLORS.text} />
          </group>
        </group>
      </Stage>
      <Panel title="正五角形が隠れている">
        <Step at={t('c1', 0.5)} top={214}>
          <div style={{display: 'flex', justifyContent: 'center'}}><Pentagon ring={ring} diagonal={diagonal} /></div>
        </Step>
        <Step at={t('c2', 0.1)} top={580} size={38}>
          長方形の長い辺 ＝ <span style={{color: COLORS.orange}}>対角線</span>
        </Step>
        <Box at={t('c2', 0.6)} top={672} height={122} size={52}>辺 : 対角線 = 1 : φ</Box>
        <Step at={t('c2', 0.85)} top={820} size={32} style={{color: COLORS.muted, fontWeight: 500}}>
          相似な三角形から φ : 1 = 1 : (φ − 1)
        </Step>
      </Panel>
    </>
  );
};

const Ring = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const corners = rectangleCorners(PHI);
  // 1 つを隠すと、残りの 2 つはそのまま引き離せる
  const hide = ramp(frame, t('d2', 0.02), 14) * (1 - ramp(frame, t('d2', 0.62), 16));
  const slide = ramp(frame, t('d2', 0.1), 44) * (1 - ramp(frame, t('d2', 0.38), 40));
  const locked = ramp(frame, t('d2', 0.8), 18);
  return (
    <>
      <Stage distance={8.4}>
        <group rotation={[0.5, 0.75 + 0.25 * Math.sin(frame / 70), 0]} scale={SCALE}>
          {[0, 1, 2].map((k) => {
            const thick = k === 2 ? 1 - hide : 1;
            // 長方形 0 は z 軸方向に、長方形 1 の内側を通り抜けて動く
            const z = k === 0 ? 1.3 * slide : k === 1 ? -0.65 * slide : 0;
            return thick <= 0.01 ? null : (
              <group key={k} position={[0, 0, z]}>
                <Bars segments={loopOf(corners, k)} radius={0.085 * thick} color={TINTS[k]} />
                <Dots points={RECTANGLES[k].map((i) => corners[i])} radius={0.085 * thick} color={TINTS[k]} />
              </group>
            );
          })}
        </group>
      </Stage>
      <Panel title="縁を「輪」とみると">
        <Step at={t('d2', 0.08)} top={250} size={46}>2 つだけなら：<span style={{color: COLORS.cyan}}>離せる</span></Step>
        <Step at={t('d2', 0.62)} top={346} size={46}>3 つそろうと：<span style={{color: ROSE}}>外せない</span></Step>
        <Box at={t('d2', 0.8)} top={500} height={132} size={mix(56, 58, locked)}>ボロミアン環</Box>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="golden" timeline={TIMELINE} views={{rects: Rects, ratio: Ratio, penta: Penta, ring: Ring}} />;
