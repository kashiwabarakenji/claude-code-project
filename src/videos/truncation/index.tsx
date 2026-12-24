import {useCurrentFrame} from 'remotion';
import {CUBE_STOPS, CUT_TAG, truncate} from '../../geometry/halfspaces';
import {circumradius, ICOSAHEDRON} from '../../geometry/platonic';
import {CUBE} from '../../geometry/polyhedra';
import {Bars, Body, Box, Caption, Counts, Dots, mix, Panel, segmentsOf, Stage, Step} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {CONTENT_WIDTH, Frac, ramp} from '../../narrated/parts';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const paint = (tags: readonly number[]) => (i: number) =>
  tags[i] === CUT_TAG ? {color: COLORS.orange, opacity: 0.5} : {color: COLORS.blue, opacity: 0.32};

const STOPS = [
  {id: 't1', cut: 0, name: '立方体', V: 8, E: 12, F: 6},
  {id: 't2', cut: CUBE_STOPS.truncatedCube, name: '切頂立方体', V: 24, E: 36, F: 14},
  {id: 't3', cut: CUBE_STOPS.cuboctahedron, name: '立方八面体', V: 12, E: 24, F: 14},
  {id: 't4', cut: CUBE_STOPS.truncatedOctahedron, name: '切頂八面体', V: 24, E: 36, F: 14},
  {id: 't5', cut: CUBE_STOPS.octahedron, name: '正八面体', V: 6, E: 12, F: 8},
];
const TRAVEL = 75;

const Cut = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const arrive = (i: number) => (i === 0 ? 14 : t(STOPS[i].id) + TRAVEL);
  const cut = STOPS.slice(1).reduce((c, s, i) => {
    const teaser = i === 0 ? 0.12 * ramp(frame, t('t1', 0.25), 70) : 0;
    const p = ramp(frame, t(s.id), TRAVEL);
    return p > 0 ? mix(i === 0 ? 0.12 : STOPS[i].cut, s.cut, p) : Math.max(c, teaser);
  }, 0);
  const solid = truncate(CUBE, cut);
  const current = STOPS.findIndex((s, i) => frame >= arrive(i) && (i === STOPS.length - 1 || frame < t(STOPS[i + 1].id)));
  const leaving = current >= 0 && current < STOPS.length - 1 ? t(STOPS[current + 1].id) - 10 : TIMELINE.duration;
  const start = current === 0 ? 14 : arrive(Math.max(0, current)) - 6;
  const until = current === 0 ? t('t1', 0.25) : leaving;
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.42, 0.5 + frame * 0.008, 0]} scale={mix(0.92, 1.35, cut)}>
          <Body solid={solid} face={paint(solid.tags)} />
        </group>
      </Stage>
      {current >= 0 ? (
        <Caption opacity={ramp(frame, start, 12) * (1 - ramp(frame, until, 10))}>{STOPS[current].name}</Caption>
      ) : null}
      <Panel title="立方体の角を切る">
        <Step at={12} top={212} size={30} style={{color: COLORS.muted, fontWeight: 500}}>
          <Row cells={['', 'V', 'E', 'F', 'V − E + F']} />
        </Step>
        {STOPS.map((s, i) => (
          <Step key={s.name} at={arrive(i)} top={272 + i * 104} size={40}>
            <Row cells={[s.name, s.V, s.E, s.F, s.V - s.E + s.F]} boxed />
          </Step>
        ))}
        <Step at={t('t5', 0.6)} top={812} size={30} style={{fontWeight: 500}}>
          <span style={{color: COLORS.blue}}>もとの面</span> は縮み、
          <span style={{color: COLORS.orange}}>切り口</span> が広がって入れ替わる
        </Step>
      </Panel>
    </>
  );
};

const Row = ({cells, boxed = false}: {cells: (string | number)[]; boxed?: boolean}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      height: boxed ? 88 : 48,
      borderRadius: 14,
      backgroundColor: boxed ? 'rgba(148, 163, 184, 0.1)' : undefined,
    }}
  >
    {cells.map((c, i) => (
      <span
        key={i}
        style={{
          width: [226, 92, 92, 92, 170][i],
          paddingLeft: i === 0 ? 20 : 0,
          boxSizing: 'border-box',
          textAlign: i === 0 ? 'left' : 'center',
          fontSize: i === 0 && boxed ? 36 : undefined,
          color: boxed ? [COLORS.text, COLORS.cyan, COLORS.text, COLORS.blue, COLORS.yellow][i] : undefined,
        }}
      >
        {c}
      </span>
    ))}
  </div>
);

const Rule = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const cut = 0.25 * ramp(frame, 10, 50);
  const solid = truncate(CUBE, cut);
  const points = ramp(frame, t('r2'), 20);
  const rims = ramp(frame, t('r3'), 20);
  const cutEdges = solid.faces.flatMap((f, i) =>
    solid.tags[i] === CUT_TAG ? f.map((a, k) => [solid.vertices[a], solid.vertices[f[(k + 1) % f.length]]] as const) : [],
  );
  const Pair = ({a, b, c}: {a: React.ReactNode; b: React.ReactNode; c?: React.ReactNode}) => (
    <div style={{display: 'flex', alignItems: 'baseline'}}>
      <span style={{width: 110}}>{a}</span>
      <span>= {b}</span>
      {c ? <span style={{marginLeft: 'auto', fontSize: 28, fontWeight: 500, color: COLORS.muted}}>{c}</span> : null}
    </div>
  );
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.42, 0.62 + 0.4 * Math.sin(frame / 80), 0]}>
          <Bars segments={segmentsOf(CUBE)} radius={0.01} color="#475569" />
          <Body solid={solid} face={paint(solid.tags)} dot={0.05} />
          <Bars segments={cutEdges} radius={0.027 + 0.018 * rims} color={rims > 0.1 ? COLORS.orange : '#cbd5e1'} />
          <Dots points={solid.vertices} radius={0.05 + 0.035 * points} color={points > 0.3 ? COLORS.yellow : COLORS.cyan} />
        </group>
      </Stage>
      <Panel title="角を切ると、個数は？">
        <Step at={t('r2', 0.55)} top={234} size={54}>
          <Pair a={<span style={{color: COLORS.yellow}}>V′</span>} b="2E" c="辺ごとに 2 個" />
        </Step>
        <Step at={t('r3', 0.32)} top={340} size={54}>
          <Pair a={<span style={{color: COLORS.orange}}>E′</span>} b="3E" c="2E′ = 3V′ = 6E" />
        </Step>
        <Step at={t('r3', 0.78)} top={446} size={54}>
          <Pair a={<span style={{color: COLORS.blue}}>F′</span>} b="F + V" c="切り口が V 枚増える" />
        </Step>
        <Step at={t('r4')} top={590} size={44}>
          V′ − E′ + F′ = 2E − 3E + F + V
        </Step>
        <Box at={t('r4', 0.55)} top={690}>= V − E + F</Box>
      </Panel>
    </>
  );
};

const Soccer = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const cut = ramp(frame, t('s1', 0.45), 90) / 3;
  const solid = truncate(ICOSAHEDRON, cut);
  const done = ramp(frame, t('s2'), 16);
  const five = ramp(frame, t('s3'), 16);
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.35, 0.3 + frame * 0.008, 0]} scale={1.72 / circumradius(ICOSAHEDRON)}>
          <Body
            solid={solid}
            edge={0.026}
            dot={0.05}
            face={(i) =>
              solid.tags[i] === CUT_TAG
                ? {color: COLORS.orange, opacity: 0.5 + 0.35 * five}
                : {color: COLORS.blue, opacity: 0.3 - 0.12 * five}
            }
          />
        </group>
      </Stage>
      <Caption opacity={done}>切頂二十面体</Caption>
      <Panel title="サッカーボールの形">
        <Counts at={t('s2')} top={206} V={60} E={90} F={32} />
        <Step at={t('s3')} top={462} size={36}>
          <span style={{color: COLORS.orange}}>五角形 P = 12</span>
          <span style={{color: COLORS.blue, marginLeft: 36}}>六角形 H = 20</span>
        </Step>
        <Step at={t('s4', 0.25)} top={548} size={40}>
          3V = 2E = 5P + 6H、 F = P + H
        </Step>
        <Step at={t('s4', 0.6)} top={632} size={44} style={{width: CONTENT_WIDTH}}>
          V − E + F = <Frac n="P" d="6" /> = 2
        </Step>
        <Box at={t('s4', 0.85)} top={760} height={112}>P = 12（必ず）</Box>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="truncation" timeline={TIMELINE} views={{cut: Cut, rule: Rule, soccer: Soccer}} />;
