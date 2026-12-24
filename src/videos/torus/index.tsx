import {useCurrentFrame} from 'remotion';
import type {Vec3} from '../../geometry/polyhedra';
import {plate, torus} from '../../geometry/surfaces';
import {Bars, Box, Caption, Counts, Dots, mix, Panel, pointsOf, ROSE, segmentsOf, Sheet, Skin, Stage, Step} from '../../narrated/kit';
import type {Segment} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp, usePop} from '../../narrated/parts';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const FRAME = torus(4, 4, 0);
const TILT = 0.62;

const Count = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const V = Math.round(16 * ramp(frame, t('a2', 0), 34));
  const E = Math.round(32 * ramp(frame, t('a2', 0.34), 36));
  const F = Math.round(16 * ramp(frame, t('a2', 0.7), 34));
  const segments = segmentsOf(FRAME);
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[TILT, 0.45 + frame * 0.006, 0]} scale={0.8}>
          {FRAME.faces.map((_, i) => (
            <Sheet key={i} points={pointsOf(FRAME, i)} color={COLORS.blue} opacity={i < F ? 0.42 : 0.16} />
          ))}
          <Bars segments={segments} radius={0.016} color="#64748b" />
          <Bars segments={segments.slice(0, E)} radius={0.03} color={COLORS.text} />
          <Dots points={FRAME.vertices} radius={0.045} color="#64748b" />
          <Dots points={FRAME.vertices.slice(0, V)} radius={0.085} />
        </group>
      </Stage>
      <Panel title="穴のあいた立体を数える">
        <Counts at={t('a2')} top={230} V={V} E={E} F={F} result={frame >= t('a3')} emphasis={ROSE} />
        <Box at={t('a3', 0.55)} top={560} color={ROSE}>2 にならない</Box>
      </Panel>
    </>
  );
};

const at = (i: number, j: number): Vec3 => FRAME.vertices[(i % 4) * 4 + j];
const ring = (j: number) => [0, 1, 2, 3].map((i) => at(i, j));
const INNER_EDGES: Segment[] = [0, 1, 2, 3].map((i) => [at(i, 2), at(i, 1)]);
const isInnerFace = (i: number) => i % 4 === 1;
const isInnerEdge = ([a, b]: readonly [number, number]) => {
  const [x, y] = [a % 4, b % 4].sort();
  return x === 1 && y === 2;
};

const Tunnel = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const mark = ramp(frame, t('b1', 0.55), 20);
  const lift = ramp(frame, t('b3', 0.05), 50);
  const inner = ramp(frame, t('b4', 0.05), 44);
  const removed = frame >= t('b3', 0.25);
  const walls = Math.round(4 * ramp(frame, t('b4', 0.15), 40));
  const caps = [
    {points: ring(1), y: 1.1},
    {points: ring(2), y: -1.1},
  ];
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[TILT, 0.45 + 0.35 * Math.sin(frame / 90), 0]} scale={0.8}>
          {FRAME.faces.map((_, i) =>
            isInnerFace(i) ? (
              <Sheet key={i} points={pointsOf(FRAME, i)} color={COLORS.orange} opacity={0.55 * inner} />
            ) : (
              <Sheet key={i} points={pointsOf(FRAME, i)} color={COLORS.blue} opacity={0.3} />
            ),
          )}
          {caps.map(({points, y}, i) => (
            <group key={i} position={[0, y * lift, 0]}>
              <Sheet points={points} color={mark > 0.5 ? ROSE : COLORS.blue} opacity={(0.3 + 0.3 * mark) * (1 - ramp(frame, t('b3', 0.3), 34))} />
            </group>
          ))}
          <Bars segments={FRAME.edges.filter((e) => !isInnerEdge(e)).map(([a, b]) => [FRAME.vertices[a], FRAME.vertices[b]] as const)} radius={0.026} />
          <Bars segments={INNER_EDGES} radius={0.034} color={COLORS.orange} progress={inner} />
          <Dots points={FRAME.vertices} radius={0.06} />
        </group>
      </Stage>
      <Panel title="穴をあけてみる">
        <Counts at={t('b2')} top={214} V={16} E={28 + walls} F={(removed ? 12 : 14) + walls} />
        <Step at={t('b2')} top={492} size={38}>穴のない直方体：<span style={{color: COLORS.yellow}}>2</span></Step>
        <Step at={t('b3')} top={566} size={38}><span style={{color: ROSE}}>面を 2 枚外す</span>：値が 2 減る</Step>
        <Step at={t('b4')} top={640} size={38}><span style={{color: COLORS.orange}}>筒でつなぐ</span>：辺 +4、面 +4 で ±0</Step>
        <Box at={t('b4', 0.7)} top={748} size={48} height={112}>穴 1 つにつき −2</Box>
      </Panel>
    </>
  );
};

const PLATES = [
  {g: 0, scale: 0.82, solid: plate(['###', '###', '###'])},
  {g: 1, scale: 0.82, solid: plate(['###', '#.#', '###'])},
  {g: 2, scale: 0.7, solid: plate(['#####', '#.#.#', '#####'])},
  {g: 3, scale: 0.56, solid: plate(['#######', '#.#.#.#', '#######'])},
];

const Genus = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const pop = usePop();
  const start = (i: number) => (i === 0 ? -30 : t('c1', 0.05) + i * 48);
  const index = PLATES.reduce((k, _, i) => (frame >= start(i) ? i : k), 0);
  const {solid, scale} = PLATES[index];
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.85, 0.25 + 0.3 * Math.sin(frame / 80), 0]} scale={scale * pop(frame, start(index), 18)}>
          <Skin solid={solid} color="#2563a8" />
          <Bars segments={segmentsOf(solid)} radius={0.02 / scale} />
          <Dots points={solid.vertices} radius={0.045 / scale} />
        </group>
      </Stage>
      <Caption opacity={1}>{index === 0 ? '穴なし' : `穴 ${index} 個`}</Caption>
      <Panel title="穴が増えるたびに −2">
        <Step at={6} top={214} size={28} style={{color: COLORS.muted, fontWeight: 500, display: 'flex'}}>
          <span style={{width: 120, textAlign: 'center'}}>穴 g</span>
          <span style={{flex: 1, textAlign: 'center'}}>V − E + F</span>
        </Step>
        {PLATES.map((p, i) => {
          const [V, E, F] = [p.solid.vertices.length, p.solid.edges.length, p.solid.faces.length];
          return (
            <Step key={i} at={i === 0 ? 6 : start(i)} top={264 + i * 98} size={42}>
              <div style={{display: 'flex', alignItems: 'center', height: 84, borderRadius: 14, backgroundColor: 'rgba(148, 163, 184, 0.1)'}}>
                <span style={{width: 120, textAlign: 'center', color: COLORS.orange}}>{p.g}</span>
                <span style={{flex: 1, textAlign: 'center'}}>
                  {V} − {E} + {F} <span style={{color: COLORS.yellow}}>= {V - E + F < 0 ? `−${E - V - F}` : V - E + F}</span>
                </span>
              </div>
            </Step>
          );
        })}
        <Box at={t('c2', 0.35)} top={690} size={56} height={118}>V − E + F = 2 − 2g</Box>
        <Step at={t('c2', 0.75)} top={826} size={32} style={{color: COLORS.muted, textAlign: 'center'}}>オイラー標数 χ</Step>
      </Panel>
    </>
  );
};

const GRIDS = [[4, 4], [8, 8], [16, 8], [32, 16]] as const;

const Smooth = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const start = (i: number) => (i === 0 ? 0 : t('d1', 0.05 + i * 0.12));
  const index = GRIDS.reduce((k, _, i) => (frame >= start(i) ? i : k), 0);
  const [m, n] = GRIDS[index];
  const round = ramp(frame, t('d1', 0.5), 80);
  const solid = torus(m, n, round);
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.75, 0.45 + frame * 0.008, 0]} scale={mix(0.8, 0.9, round)}>
          <Skin solid={solid} color="#2563a8" />
          <Bars segments={segmentsOf(solid)} radius={[0.022, 0.016, 0.013, 0.007][index]} />
          <Dots points={solid.vertices} radius={[0.06, 0.036, 0.028, 0.013][index]} />
        </group>
      </Stage>
      <Panel title="なめらかに変形しても">
        <Counts at={6} top={224} V={solid.vertices.length} E={solid.edges.length} F={solid.faces.length} />
        <Box at={t('d2', 0.3)} top={560} height={120} size={50}>つながり方だけで決まる</Box>
        <Step at={t('d2', 0.75)} top={716} size={44} style={{textAlign: 'center', color: COLORS.cyan}}>トポロジー（位相幾何学）</Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="torus" timeline={TIMELINE} views={{count: Count, tunnel: Tunnel, genus: Genus, smooth: Smooth}} />;
