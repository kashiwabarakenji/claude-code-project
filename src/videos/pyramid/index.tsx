import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import type {Vec3} from '../../geometry/polyhedra';
import {baseOf, CORNER, HILL} from '../../geometry/pyramids';
import {Bars, Box, Caption, Dots, EDGE, Panel, ROSE, Sheet, Stage, Step} from '../../narrated/kit';
import type {Segment} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {Frac, ramp, Sqrt} from '../../narrated/parts';
import {buildTimeline} from '../../narrated/timeline';
import {CANVAS_WIDTH, COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const TINTS = [COLORS.cyan, COLORS.orange, COLORS.yellow];
const O: Vec3 = [0, 0, 0];
const loop = (points: readonly Vec3[]): Segment[] => points.map((p, i) => [p, points[(i + 1) % points.length]]);
const axis = (k: number, length: number): Vec3 => [0, 1, 2].map((i) => (i === k ? length : 0)) as unknown as Vec3;

/** 底面 base と頂点 apex を持つ角すい */
const Cone = ({base, apex, color, opacity, edge = 0.012, edgeColor = EDGE}: {base: readonly Vec3[]; apex: Vec3; color: string; opacity: number; edge?: number; edgeColor?: string}) => (
  <>
    <Sheet points={base} color={color} opacity={opacity} />
    {base.map((p, i) => (
      <Sheet key={i} points={[apex, p, base[(i + 1) % base.length]]} color={color} opacity={opacity} />
    ))}
    <Bars segments={[...loop(base), ...base.map((p): Segment => [apex, p])]} radius={edge} color={edgeColor} />
    <Dots points={[apex, ...base]} radius={edge * 1.5} color={edgeColor} />
  </>
);

const DIAGONAL = new THREE.Vector3(1, 1, 1).normalize();

const Split = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const apart = 0.42 * ramp(frame, t('a2', 0.75), 44) * (1 - ramp(frame, t('a4', 0), 50));
  const turn = [0.2, 0.55].reduce((s, f) => s + ramp(frame, t('a3', f), 44), 0);
  const copy = ramp(frame, t('a3', 0.08), 12) * (1 - ramp(frame, t('a3', 1), 12));
  return (
    <>
      <Stage distance={7.6} y={-0.1}>
        <group rotation={[0.5, -0.62 + 0.28 * Math.sin(frame / 80), 0]} scale={1.66}>
          <group position={[-0.5 - apart / 3, -0.5 - apart / 3, -0.5 - apart / 3]}>
            {[0, 1, 2].map((k) => {
              const p = ramp(frame, t('a2', 0.2 + k * 0.16), 22);
              return (
                <group key={k} position={[...axis(k, apart)]}>
                  <Sheet points={baseOf(k)} color={TINTS[k]} opacity={0.34 * p} />
                  {loop(baseOf(k)).map(([a, b], i) => (
                    <Sheet key={i} points={[O, a, b]} color={TINTS[k]} opacity={0.34 * p} />
                  ))}
                  <Bars segments={loop(baseOf(k))} radius={0.014} />
                  <Bars segments={baseOf(k).map((v): Segment => [O, v])} radius={0.014} progress={p} />
                  <Dots points={baseOf(k)} radius={0.02} color={EDGE} />
                </group>
              );
            })}
            {frame < t('a2', 0.6) ? (
              [0, 1, 2].flatMap((k) => [0, 1].map((s) => (
                <Sheet key={`${k}${s}`} points={baseOf(k).map((v) => (s ? v : (v.map((x, i) => (i === k ? 0 : x)) as unknown as Vec3)))} color={COLORS.blue} opacity={0.2 * (1 - ramp(frame, t('a2', 0.2), 40))} />
              )))
            ) : null}
            {apart === 0 ? <Bars segments={[0, 1, 2].map((k): Segment => [O, axis(k, 1)])} radius={0.014} /> : null}
            {copy > 0 ? (
              <group quaternion={new THREE.Quaternion().setFromAxisAngle(DIAGONAL, (turn * 2 * Math.PI) / 3)}>
                <group position={[...axis(0, apart)]}>
                  <Bars segments={[...loop(baseOf(0)), ...baseOf(0).map((p): Segment => [O, p])]} radius={0.022 * copy} color={COLORS.text} glow={0.3} />
                </group>
              </group>
            ) : null}
            <Dots points={[O]} radius={0.045 * ramp(frame, t('a2'), 12) * (apart > 0.02 ? 0.6 : 1)} color={ROSE} />
          </group>
        </group>
      </Stage>
      <Panel title="角すいの体積">
        <Step at={t('a1', 0.05)} top={218} size={60}>
          V = <span style={{color: COLORS.yellow}}><Frac n="1" d="3" /></span> S h
        </Step>
        <Step at={t('a2', 0.35)} top={420} size={38}>
          立方体 = {['角すい', '角すい', '角すい'].map((s, i) => (
            <span key={i}>{i ? ' + ' : ''}<span style={{color: TINTS[i]}}>{s}</span></span>
          ))}
        </Step>
        <Step at={t('a3', 0.3)} top={504} size={42}>120° 回すと重なる → 合同</Step>
        <Box at={t('a4', 0.35)} top={640} height={150} size={54}>
          1 つ分 =&nbsp;<Frac n="1" d="3" />&nbsp;× 立方体
        </Box>
      </Panel>
    </>
  );
};

const H = 2.5;
const SIDE = 1.55;
const squareAt = (center: number, shift: number, x: number): Vec3[] => {
  // x = 頂点からの距離（高さを 1 とする）
  const half = (SIDE / 2) * x;
  const cx = center + shift * (1 - x);
  const y = H / 2 - H * x;
  return [[cx - half, y, -half], [cx + half, y, -half], [cx + half, y, half], [cx - half, y, half]];
};

const Slice = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const shift = 1.05 * ramp(frame, t('b1', 0.3), 60) - 1.7 * ramp(frame, t('b1', 0.75), 70) + 1.4 * ramp(frame, t('b3', 0), 60);
  const x = 0.56 + 0.34 * Math.sin((frame - t('b1')) / 34);
  const stack = Array.from({length: 11}, (_, i) => (i + 1) / 12);
  const cones = [{c: -1.3, s: 0}, {c: 1.15, s: shift}];
  return (
    <>
      <Stage distance={7.8} y={-0.1}>
        <group rotation={[0.32, -0.25 + 0.08 * Math.sin(frame / 60), 0]}>
          {cones.map(({c, s}, i) => (
            <group key={i}>
              <Cone base={squareAt(c, s, 1)} apex={[c + s, H / 2, 0]} color={COLORS.blue} opacity={0.17} edge={0.022} />
              <Bars segments={stack.flatMap((v) => loop(squareAt(c, s, v)))} radius={0.007} color="#94a3b8" />
              <Sheet points={squareAt(c, s, x)} color={COLORS.yellow} opacity={0.75} />
              <Bars segments={loop(squareAt(c, s, x))} radius={0.02} color={COLORS.yellow} />
            </group>
          ))}
        </group>
      </Stage>
      <Panel title="切り口の面積をくらべる">
        <Step at={t('b1', 0.45)} top={222} size={42}>
          同じ高さの<span style={{color: COLORS.yellow}}>切り口</span>は同じ面積
        </Step>
        <Step at={t('b2', 0.1)} top={302} size={42} style={{color: COLORS.cyan}}>カヴァリエリの原理 → 同じ体積</Step>
        <Step at={t('b3', 0.1)} top={434} size={34} style={{fontWeight: 500, color: COLORS.muted}}>高さを 1 とした、頂点からの距離 x</Step>
        <Step at={t('b3', 0.3)} top={490} size={46}>切り口の面積 = S x²</Step>
        <Box at={t('b3', 0.62)} top={620} height={170} size={50}>
          <span style={{display: 'flex', alignItems: 'center', whiteSpace: 'pre'}}>
            V = Sh <Integral /> x² dx = <Frac n="1" d="3" /> Sh
          </span>
        </Box>
      </Panel>
    </>
  );
};

/** 0 から 1 までの積分記号 */
const Integral = () => (
  <span style={{position: 'relative', display: 'inline-block', width: '1.05em', height: '1.8em', lineHeight: 1}}>
    <span style={{position: 'absolute', left: '-0.42em', top: '0.08em', fontSize: '1.6em', fontWeight: 500}}>∫</span>
    <span style={{position: 'absolute', left: '1.35em', top: '-0.1em', fontSize: '0.5em'}}>1</span>
    <span style={{position: 'absolute', left: '0.95em', bottom: '-0.1em', fontSize: '0.5em'}}>0</span>
  </span>
);

const Dim = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const two = ramp(frame, t('c1', 0.35), 40);
  const three = ramp(frame, t('c1', 0.7), 40);
  const square: Vec3[] = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]];
  const halves = [[square[0], square[1], square[2]], [square[0], square[2], square[3]]];
  const rows = [
    {at: t('c1', 0.35), name: '2 次元', parts: '三角形 2 つ', d: '2'},
    {at: t('c1', 0.7), name: '3 次元', parts: '角すい 3 つ', d: '3'},
    {at: t('c2', 0.1), name: 'n 次元', parts: '錐 n 個', d: 'n'},
  ];
  return (
    <>
      <Stage distance={7.6}>
        <group position={[-1.45, 0, 0]} scale={1.45}>
          {halves.map((points, k) => {
            const d = 0.1 * two;
            const offset: Vec3 = k === 0 ? [d, -d, 0] : [-d, d, 0];
            return (
              <group key={k} position={[-0.5 + offset[0], -0.5 + offset[1], 0]}>
                <Sheet points={points} color={two > 0.1 ? TINTS[k] : COLORS.blue} opacity={0.45} />
                <Bars segments={loop(points)} radius={0.013} />
                <Dots points={points} radius={0.02} color={EDGE} />
              </group>
            );
          })}
        </group>
        <group position={[1.25, 0, 0]} rotation={[0.5, -0.62 + 0.2 * Math.sin(frame / 70), 0]} scale={1.08}>
          <group position={[-0.5 - 0.1 * three, -0.5 - 0.1 * three, -0.5 - 0.1 * three]}>
            {[0, 1, 2].map((k) => (
              <group key={k} position={[...axis(k, 0.3 * three)]}>
                <Cone base={baseOf(k)} apex={O} color={three > 0.1 ? TINTS[k] : COLORS.blue} opacity={0.3} edge={0.014} />
              </group>
            ))}
          </group>
        </group>
      </Stage>
      <Panel title="3 は「次元」の 3">
        {rows.map(({at, name, parts, d}, i) => (
          <Step key={name} at={at} top={220 + i * 128} size={42}>
            <div style={{display: 'flex', alignItems: 'center', height: 112, borderRadius: 14, padding: '0 24px', backgroundColor: 'rgba(148, 163, 184, 0.1)'}}>
              <span style={{width: 180}}>{name}</span>
              <span style={{width: 270, color: COLORS.cyan, fontSize: 38}}>{parts}</span>
              <span style={{marginLeft: 'auto', color: COLORS.yellow}}><Frac n="1" d={d} /></span>
            </div>
          </Step>
        ))}
        <Box at={t('c2', 0.55)} top={660} height={160} size={52}>
          <span style={{display: 'flex', alignItems: 'center', whiteSpace: 'pre'}}>
            <Integral /> x<sup style={{fontSize: '0.55em', alignSelf: 'flex-start', marginTop: '0.35em'}}>n−1</sup> dx = <Frac n="1" d="n" />
          </span>
        </Box>
      </Panel>
    </>
  );
};

const Dehn = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const verdict = ramp(frame, t('d2', 0.1), 18);
  const pair = [
    {points: HILL, x: -1.35, color: COLORS.cyan, label: '立方体に組み替えられる', center: [0.7, 0.4, 0.5]},
    {points: CORNER, x: 1.35, color: COLORS.orange, label: '組み替えられない', center: [0.35, 0.4, 0.35]},
  ];
  return (
    <>
      <Stage distance={7.6}>
        {pair.map(({points, x, color, center}, i) => (
          <group key={i} position={[x, 0.1, 0]} rotation={[0.42, 0.6 + frame * 0.012, 0]} scale={1.45}>
            <group position={[-center[0], -center[1], -center[2]]}>
              <Cone base={points.slice(0, 3)} apex={points[3]} color={color} opacity={0.36} edge={0.015} />
            </group>
          </group>
        ))}
      </Stage>
      {pair.map(({label, x, color}) => (
        <div
          key={label}
          style={{
            position: 'absolute',
            left: CANVAS_WIDTH / 2 + x * 212 - 270,
            top: 800,
            width: 540,
            textAlign: 'center',
            fontSize: 36,
            fontWeight: 900,
            color,
            opacity: verdict,
          }}
        >
          {label}
        </div>
      ))}
      <Caption opacity={ramp(frame, 12, 14) * (1 - verdict)} size={36}>底面積も高さも同じ四面体</Caption>
      <Panel title="切り貼りだけで十分か？">
        <Box at={t('d2', 0.02)} top={214} height={116} size={58} color={ROSE}>いいえ</Box>
        <Step at={t('d2', 0.45)} top={376} size={36} style={{fontWeight: 500}}>
          体積はどちらも <Frac n="1" d="6" />、でも不変量が違う
        </Step>
        <Step at={t('d3', 0.05)} top={496} size={40} style={{color: COLORS.yellow}}>デーン不変量 Σ 長さ ⊗ 二面角</Step>
        <Step at={t('d3', 0.2)} top={572} size={40}><span style={{color: COLORS.cyan}}>左</span>：0</Step>
        <Step at={t('d3', 0.35)} top={638} size={40}><span style={{color: COLORS.orange}}>右</span>：3<Sqrt>2</Sqrt> ⊗ arccos(1/<Sqrt>3</Sqrt>) ≠ 0</Step>
        <Step at={t('d3', 0.6)} top={756} size={34} style={{color: COLORS.muted, fontWeight: 500}}>
          だから、体積には「極限」が必要になる
        </Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="pyramid" timeline={TIMELINE} views={{split: Split, slice: Slice, dim: Dim, dehn: Dehn}} />;
