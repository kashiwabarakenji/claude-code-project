import {useCurrentFrame} from 'remotion';
import {azimuthStep, interiorAngle} from '../../geometry/fan';
import {deficits, intersect, truncate, unit} from '../../geometry/halfspaces';
import {circumradius, edgeLength, PLATONIC} from '../../geometry/platonic';
import {CUBE} from '../../geometry/polyhedra';
import type {Vec3} from '../../geometry/polyhedra';
import {geodesic} from '../../geometry/surfaces';
import {between} from '../../geometry/fan';
import {Bars, Body, Box, Caption, Dots, middle, mix, Panel, segmentsOf, Sheet, Skin, Stage, Step} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {CONTENT_WIDTH, ramp, Solid, usePop} from '../../narrated/parts';
import {buildTimeline} from '../../narrated/timeline';
import {CANVAS_WIDTH, COLORS} from '../../theme';
import {FanModel} from '../platonic/FoldScene';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);
const DEG = 180 / Math.PI;

const CORNER = {id: 's3', p: 4, q: 3, side: 1.5} as const;

const Corner = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const hide = ramp(frame, t('a1', 0.2), 24);
  const open = ramp(frame, t('a1', 0.4), 50);
  const closure = 1 - open;
  const radius = (circumradius(CUBE) * CORNER.side) / edgeLength(CUBE);
  const half = interiorAngle(4) / 2;
  const centroid = ((CORNER.side / Math.SQRT2) * Math.sin(3 * half)) / (3 * Math.sin(half));
  const gap = ramp(frame, t('a2'), 18);
  const step = azimuthStep(4, 3, closure);
  // すき間は手前（方位 90° を中心に ±45°）にある
  const from: Vec3 = [Math.cos(Math.PI / 4), 0, Math.sin(Math.PI / 4)];
  const to: Vec3 = [-Math.cos(Math.PI / 4), 0, Math.sin(Math.PI / 4)];
  const arc = Array.from({length: 17}, (_, i) => between(from, to, ((Math.PI / 2) * i) / 16).map((x) => x * 0.95 * gap) as unknown as Vec3);
  return (
    <>
      <Stage distance={7.6}>
        <group rotation={[mix(0.5, 1.12, open), 0.3 * Math.sin(frame / 60) * closure, 0]}>
          <group position={[0, radius * closure, centroid * (1 - closure) * 0.6]}>
            <FanModel c={CORNER} side={CORNER.side} count={3} closure={closure} reveal={1 - hide} alarm={0} />
            {step < Math.PI / 2 + 1e-6 && gap > 0 ? <Sheet points={[[0, 0, 0], ...arc]} color={COLORS.orange} opacity={0.8} /> : null}
          </group>
        </group>
      </Stage>
      <div style={{position: 'absolute', left: 0, top: 572, width: CANVAS_WIDTH, textAlign: 'center', fontSize: 52, fontWeight: 900, color: COLORS.bg, opacity: gap}}>
        90°
      </div>
      <Panel title="平らに開くと、足りない角">
        <Step at={t('a2', 0.15)} top={236} size={60} style={{fontWeight: 900, color: COLORS.orange}}>不足角</Step>
        <Step at={t('a2', 0.15)} top={330} size={36} style={{fontWeight: 500}}>360° −（頂点に集まる内角の和）</Step>
        <Step at={t('a2', 0.6)} top={470} size={40} style={{color: COLORS.cyan}}>立方体の頂点</Step>
        <Step at={t('a2', 0.68)} top={536} size={54}>
          360° − <span style={{color: COLORS.yellow}}>90° × 3</span> = <span style={{color: COLORS.orange}}>90°</span>
        </Step>
      </Panel>
    </>
  );
};

const byName = (name: string) => PLATONIC.find((s) => s.name === name)!;
const degreeOf = (name: string) => Math.round(deficits(byName(name).solid)[0] * DEG);

const Table = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const pop = usePop();
  const rows = [
    {name: '立方体', at: t('a3', 0.45)},
    {name: '正八面体', at: t('a4', 0.02)},
    {name: '正二十面体', at: t('a4', 0.36)},
    {name: '正四面体', at: t('a4', 0.72)},
    {name: '正十二面体', at: t('a4', 0.82)},
  ];
  const shown = [
    {name: '立方体', from: 0},
    {name: '正八面体', from: t('a4', 0.02)},
    {name: '正二十面体', from: t('a4', 0.36)},
  ];
  const index = shown.reduce((k, s, i) => (frame >= s.from ? i : k), 0);
  const {solid} = byName(shown[index].name);
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.42, 0.5 + frame * 0.012, 0]}>
          <Solid solid={solid} size={1.52 * (index === 0 ? 1 : pop(frame, shown[index].from, 18))} vertex={0.1} edge={0.028} faceOpacity={0.24} />
        </group>
      </Stage>
      <Caption opacity={1}>{shown[index].name}</Caption>
      <Panel title="すべての頂点で合計する">
        {rows.map(({name, at}, i) => (
          <Step key={name} at={at} top={240 + i * 108} size={42}>
            <div style={{display: 'flex', alignItems: 'center', height: 92, padding: '0 22px', borderRadius: 14, backgroundColor: 'rgba(148, 163, 184, 0.1)'}}>
              <span style={{width: 218, fontSize: 36}}>{name}</span>
              <span style={{width: 224, textAlign: 'right'}}>
                <span style={{color: COLORS.orange}}>{degreeOf(name)}°</span> × {byName(name).solid.vertices.length}
              </span>
              <span style={{marginLeft: 'auto', color: COLORS.yellow}}>= {degreeOf(name) * byName(name).solid.vertices.length}°</span>
            </div>
          </Step>
        ))}
      </Panel>
    </>
  );
};

const BASE: {n: Vec3; phase: number}[] = [
  [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 1], [-1, 1, -1],
].map((n, i) => ({n: n as unknown as Vec3, phase: i * 2.4}));

const Morph = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const amount = ramp(frame, 0, 60);
  const planes = BASE.map(({n, phase}, i) => {
    const w = frame / 42 + phase;
    const wobble: Vec3 = [
      n[0] + 0.24 * amount * Math.sin(w),
      n[1] + 0.24 * amount * Math.sin(w * 0.8 + 1),
      n[2] + 0.24 * amount * Math.cos(w * 0.9),
    ];
    return {n: unit(wobble), d: (i < 6 ? 1.05 : 1.35) + 0.14 * amount * Math.sin(w * 1.1 + 2), tag: 0};
  });
  const solid = intersect(planes);
  const values = deficits(solid);
  const total = values.reduce((a, b) => a + b, 0) * DEG;
  const sorted = [...values].sort((a, b) => b - a);
  return (
    <>
      <Stage distance={7.6}>
        <group rotation={[0.4, 0.5 + frame * 0.007, 0]} scale={0.76}>
          <Body solid={solid} dot={0} edge={0.026} />
          <Dots points={solid.vertices} radius={values.map((v) => 0.045 + 0.1 * v)} color={COLORS.orange} />
        </group>
      </Stage>
      <Panel title="いびつな立体でも">
        <Step at={12} top={236} size={36} style={{fontWeight: 500}}>
          各頂点の不足角（{solid.vertices.length} 個の頂点）
        </Step>
        <Step at={12} top={310}>
          <div style={{display: 'flex', width: CONTENT_WIDTH, height: 110, borderRadius: 14, overflow: 'hidden'}}>
            {sorted.map((v, i) => (
              <div
                key={i}
                style={{
                  width: `${((v * DEG) / 720) * 100}%`,
                  flexShrink: 0,
                  backgroundColor: i % 2 ? '#fb923c' : '#f97316',
                  color: COLORS.bg,
                  fontSize: 21,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {v * DEG > 46 ? `${Math.round(v * DEG)}°` : ''}
              </div>
            ))}
          </div>
        </Step>
        <Step at={12} top={432} size={28} style={{color: COLORS.muted, display: 'flex', justifyContent: 'space-between', fontWeight: 500}}>
          <span>0°</span><span>720°</span>
        </Step>
        <Step at={20} top={484} size={32} style={{fontWeight: 500}}>
          <span style={{color: COLORS.orange}}>球の大きさ</span> ＝ その頂点の不足角
        </Step>
        <Box at={t('a5', 0.6)} top={600} height={150} size={62}>合計 {total.toFixed(1)}°</Box>
      </Panel>
    </>
  );
};

const PIECES = truncate(CUBE, 0.5);

const Proof = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const apart = ramp(frame, t('b1', 0.2), 50) * (1 - ramp(frame, t('b4'), 40));
  const angles = ramp(frame, t('b1', 0.5), 24);
  return (
    <>
      <Stage distance={7.9}>
        <group rotation={[0.42, 0.4 + frame * 0.006, 0]} scale={1}>
          {PIECES.faces.map((f, i) => {
            const points = f.map((v) => PIECES.vertices[v]);
            const c = middle(points);
            const shift = 0.42 * apart;
            return (
              <group key={i} position={[c[0] * shift, c[1] * shift, c[2] * shift]}>
                <Sheet points={points} color={COLORS.blue} opacity={0.32} />
                <Bars segments={points.map((p, k) => [p, points[(k + 1) % points.length]] as const)} radius={0.02} />
                {points.map((p, k) => {
                  const u = unit([0, 1, 2].map((j) => points[(k + 1) % points.length][j] - p[j]) as unknown as Vec3);
                  const w = unit([0, 1, 2].map((j) => points[(k + points.length - 1) % points.length][j] - p[j]) as unknown as Vec3);
                  const alpha = interiorAngle(points.length);
                  const arc = Array.from({length: 7}, (_, s) => {
                    const d = between(u, w, (alpha * s) / 6);
                    return [p[0] + d[0] * 0.28, p[1] + d[1] * 0.28, p[2] + d[2] * 0.28] as Vec3;
                  });
                  return <Sheet key={k} points={[p, ...arc]} color={COLORS.yellow} opacity={0.85 * angles} lift={0.006} />;
                })}
              </group>
            );
          })}
        </group>
      </Stage>
      <Panel title="なぜ 720° なのか">
        <Step at={t('b2', 0.08)} top={222} size={38}>内角の総和</Step>
        <Step at={t('b2', 0.2)} top={282} size={42}>
          = Σ (n − 2) × 180° <span style={{fontSize: 30, fontWeight: 500, color: COLORS.muted, marginLeft: 20}}>Σ n = 2E</span>
        </Step>
        <Step at={t('b2', 0.68)} top={352} size={48} style={{color: COLORS.yellow}}>= 360° × (E − F)</Step>
        <Step at={t('b3', 0.05)} top={476} size={38}>
          <span style={{color: COLORS.orange}}>不足角の合計</span>
        </Step>
        <Step at={t('b3', 0.25)} top={536} size={42}>
          = 360° × V − <span style={{color: COLORS.yellow}}>360° × (E − F)</span>
        </Step>
        <Step at={t('b3', 0.62)} top={606} size={48}>= 360° × (V − E + F)</Step>
        <Box at={t('b4', 0.3)} top={726} size={58}>360° × 2 = 720°</Box>
      </Panel>
    </>
  );
};

const LEVELS = [1, 2, 3, 5];
const SPHERES = LEVELS.map((n) => {
  const solid = geodesic(n);
  const d = deficits(solid);
  return {solid, max: Math.max(...d) * DEG, faces: solid.faces.length, total: d.reduce((a, b) => a + b, 0) * DEG};
});

const Sphere = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const at = (i: number) => (i === 0 ? 6 : t('c1', 0.1 + i * 0.26));
  const index = LEVELS.reduce((k, _, i) => (frame >= at(i) ? i : k), 0);
  const {solid} = SPHERES[index];
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.35, frame * 0.01, 0]} scale={1.7}>
          <Skin solid={solid} color="#2563a8" />
          <Bars segments={segmentsOf(solid)} radius={[0.014, 0.011, 0.009, 0.006][index]} />
          <Dots points={solid.vertices} radius={[0.05, 0.034, 0.026, 0.017][index]} color={COLORS.orange} />
        </group>
      </Stage>
      <Panel title="球に近づけると">
        <Step at={6} top={214} size={28} style={{color: COLORS.muted, fontWeight: 500, display: 'flex'}}>
          <span style={{width: 180, textAlign: 'center'}}>面の数</span>
          <span style={{width: 260, textAlign: 'center'}}>不足角（最大）</span>
          <span style={{flex: 1, textAlign: 'center'}}>合計</span>
        </Step>
        {SPHERES.map((s, i) => (
          <Step key={i} at={at(i)} top={262 + i * 78} size={42} style={{display: 'flex'}}>
            <span style={{width: 180, textAlign: 'center'}}>{s.faces}</span>
            <span style={{width: 260, textAlign: 'center', color: COLORS.orange}}>{s.max.toFixed(1)}°</span>
            <span style={{flex: 1, textAlign: 'center', color: COLORS.yellow}}>{Math.round(s.total)}°</span>
          </Step>
        ))}
        <Step at={t('c2', 0.45)} top={628} size={36} style={{color: COLORS.cyan}}>ガウス・ボンネの定理</Step>
        <Box at={t('c2', 0.55)} top={694} height={120} size={58}>
          <span>∫ K dA = 2πχ</span>
        </Box>
        <Step at={t('c2', 0.75)} top={832} size={28} style={{color: COLORS.muted, fontWeight: 500}}>
          球面では χ = V − E + F = 2、右辺は 4π = 720°
        </Step>
      </Panel>
    </>
  );
};

export const Video = () => (
  <NarratedVideo id="deficit" timeline={TIMELINE} views={{corner: Corner, table: Table, morph: Morph, proof: Proof, sphere: Sphere}} />
);
