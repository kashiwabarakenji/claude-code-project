import {useCurrentFrame} from 'remotion';
import {steffen} from '../../geometry/flexible';
import {circumradius, DODECAHEDRON, ICOSAHEDRON} from '../../geometry/platonic';
import {CUBE} from '../../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../../geometry/polyhedra';
import {volumeOf} from '../../geometry/tilings';
import {onEdge} from '../../narrated/around';
import {Bars, Box, Caption, Dots, middle, Panel, pointsOf, ROSE, segmentsOf, Sheet, Skin, Stage, Step, VIOLET} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp} from '../../narrated/parts';
import {euler, Posed} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const loop = (points: readonly Vec3[]) => points.map((p, i) => [p, points[(i + 1) % points.length]] as const);

/** 面を板として描く。apart で中心から離す */
const Plates = ({solid, scale, apart = 0, color = COLORS.blue}: {solid: Polyhedron; scale: number; apart?: number; color?: string}) => (
  <>
    {solid.faces.map((_, i) => {
      const c = middle(pointsOf(solid, i));
      const points = pointsOf(solid, i).map((v) => v.map((x, k) => x + c[k] * apart) as unknown as Vec3);
      return (
        <group key={i}>
          <Sheet points={points} color={color} opacity={0.62} />
          <Bars segments={loop(points)} radius={0.02 / scale} color={COLORS.text} />
        </group>
      );
    })}
    <Bars segments={segmentsOf(solid)} radius={(apart < 0.02 ? 0.034 : 0) / scale} color={COLORS.yellow} />
  </>
);

const Frame = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const plates = t('a2') - 6;
  const solid = frame >= plates;
  const lean = 0.42 - 0.42 * Math.cos(Math.max(0, frame - t('a1', 0.2)) / 15);
  const side = 1.5;
  const [dx, dy] = [side * Math.sin(lean), side * Math.cos(lean)];
  const quad: Vec3[] = [[-side / 2, 0, 0], [side / 2, 0, 0], [side / 2 + dx, dy, 0], [-side / 2 + dx, dy, 0]];
  const triangle: Vec3[] = [[-0.85, 0, 0], [0.85, 0, 0], [0, 1.47, 0]];
  const s = 1.7 / circumradius(ICOSAHEDRON);
  return (
    <>
      <Stage key={solid ? 'solid' : 'bars'}>
        {solid ? (
          <Posed pose={{turn: euler(0.35, frame * 0.012), scale: s}}><Plates solid={ICOSAHEDRON} scale={s} /></Posed>
        ) : (
          <>
            {[{points: quad, x: -1.5, color: COLORS.cyan}, {points: triangle, x: 1.3, color: COLORS.orange}].map(({points, x, color}) => (
              <group key={x} position={[x, -0.7, 0]}>
                <Bars segments={loop(points)} radius={0.06} color={color} />
                <Dots points={points} radius={0.12} color={COLORS.text} />
              </group>
            ))}
          </>
        )}
      </Stage>
      {solid ? null : <Caption opacity={ramp(frame, t('a1', 0.65), 14)}><span style={{color: COLORS.cyan}}>つぶれる</span>　　　　　　<span style={{color: COLORS.orange}}>つぶれない</span></Caption>}
      <Panel title="曲がる多面体は">
        <Step at={10} top={186} size={76} style={{fontWeight: 900, color: COLORS.yellow}}>あるのか？</Step>
        <Step at={t('a2', 0.05)} top={400} size={46}>面：曲がらない<span style={{color: COLORS.blue}}>板</span></Step>
        <Step at={t('a2', 0.2)} top={480} size={46}>辺：自由に動く<span style={{color: COLORS.yellow}}>ちょうつがい</span></Step>
        <Box at={t('a2', 0.65)} top={620} size={50}>形を変えられる？</Box>
      </Panel>
    </>
  );
};

const Cauchy = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const second = t('b2', 0.42);
  const penta = frame >= second;
  const solid = penta ? DODECAHEDRON : ICOSAHEDRON;
  const s = 1.62 / circumradius(solid);
  const apart = penta ? 0.42 * (1 - ramp(frame, second + 10, 50)) : 0.42 * (1 - ramp(frame, t('b1', 0.45), 60));
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.35, frame * 0.01), scale: s * (1 / (1 + apart * 0.55)), position: [0, 0.12, 0]}}>
          <Plates key={penta ? 5 : 3} solid={solid} scale={s} apart={apart} color={penta ? COLORS.cyan : COLORS.blue} />
        </Posed>
      </Stage>
      <Caption opacity={penta ? ramp(frame, second + 50, 14) : ramp(frame, t('b1', 0.75), 14)} color={COLORS.yellow}>組み立て方は、ただ 1 つ</Caption>
      <Panel title="凸なら、動かない">
        <Step at={t('b1', 0.35)} top={214} size={46}>面の形が同じ</Step>
        <Step at={t('b1', 0.45)} top={284} size={46}>つなぎ方も同じ</Step>
        <Step at={t('b1', 0.65)} top={370} size={50}>→ <span style={{color: COLORS.yellow}}>立体の形も同じ</span></Step>
        <Box at={t('b2', 0.05)} top={492} size={50}>コーシーの定理（1813）</Box>
        <Step at={t('b2', 0.42)} top={662} size={42}>五角形の面でも成り立つ</Step>
        <Step at={t('b2', 0.55)} top={728} size={36} style={{fontWeight: 500, color: COLORS.muted}}>五角形の「枠」だけなら、つぶれてしまう</Step>
      </Panel>
    </>
  );
};

/** 立方体のふたを、四角すいに替えたもの。up = 1 で外へ、−1 で内へ */
const capped = (up: number): Polyhedron => {
  const lid = CUBE.faces.findIndex((f) => f.every((v) => CUBE.vertices[v][1] === 1));
  const faces = CUBE.faces.filter((_, i) => i !== lid);
  const top = CUBE.faces[lid];
  return {
    vertices: [...CUBE.vertices, [0, 1 + 0.85 * up, 0]],
    faces: [...faces, ...top.map((v, i) => [v, top[(i + 1) % 4], 8])],
    edges: [...CUBE.edges, ...top.map((v) => [v, 8] as const)],
  };
};
const only = (solid: Polyhedron, from: number, to: number): Polyhedron => ({...solid, faces: solid.faces.slice(from, to)});

const UNIT = 1.84 / 10.04;
/** 動く度合い。0〜1 を滑らかに行き来する */
const swing = (frame: number) => 0.5 - 0.5 * Math.cos((frame * Math.PI * 2) / 96);
/** 角度を読み取る辺。出っぱっている側の辺を選ぶ */
const HINGE = steffen(0).edges.findIndex(([a, b]) => a + b === 5 && a * b === 4);
const angleAt = (solid: Polyhedron) => (onEdge(solid, HINGE).angle * 180) / Math.PI;
const Steffen = ({solid, frame}: {solid: Polyhedron; frame: number}) => {
  const [a, b] = solid.edges[HINGE];
  return (
    <Posed pose={{turn: euler(VIEW[0], VIEW[1] + 0.35 * Math.sin(frame / 80), VIEW[2]), scale: UNIT, position: [0, 0.1, 0]}}>
      <Skin solid={only(solid, 0, 6)} color="#2aa5bd" />
      <Skin solid={only(solid, 6, 12)} color="#d97a2b" />
      <Skin solid={only(solid, 12, 14)} color="#7c6bd6" />
      <Bars segments={segmentsOf(solid)} radius={0.013 / UNIT} color={COLORS.text} />
      <Bars segments={[[solid.vertices[a], solid.vertices[b]]]} radius={0.045 / UNIT} color={COLORS.yellow} glow={0.3} />
      <Dots points={solid.vertices} radius={0.05 / UNIT} color={COLORS.text} />
    </Posed>
  );
};
/** 動かしても、注目する辺とへこみが手前に見える向き */
const VIEW = [1.4, 2.4, 0] as const;

const Flex = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const found = t('c2', 0.1);
  const moving = frame >= found;
  const solid = steffen(swing(Math.max(0, frame - found - 20)));
  return (
    <>
      <Stage key={moving ? 'steffen' : 'pair'}>
        {moving ? <Steffen solid={solid} frame={frame} /> : [1, -1].map((up) => {
          const cap = capped(up);
          return (
            <Posed key={up} pose={{turn: euler(0.62, -0.5 + 0.2 * Math.sin(frame / 40)), scale: 0.66, position: [-1.24 * up, -0.05, 0]}}>
              {cap.faces.map((_, i) => <Sheet key={i} points={pointsOf(cap, i)} color={i < 5 ? COLORS.blue : COLORS.orange} opacity={i < 5 ? 0.28 : 0.75} />)}
              <Bars segments={segmentsOf(cap)} radius={0.035} color={COLORS.text} />
              <Dots points={[cap.vertices[8]]} radius={0.09} color={COLORS.yellow} />
            </Posed>
          );
        })}
      </Stage>
      <Caption opacity={moving ? ramp(frame, found + 10, 14) : ramp(frame, t('c1', 0.2), 14)}>{moving ? 'ステッフェンの多面体' : '面とつなぎ方が同じ、別の形'}</Caption>
      <Panel title="へこみを許すと…">
        <Step at={t('c1', 0.15)} top={206} size={42}>形は、1 つに決まらない</Step>
        <Step at={t('c2', 0.05)} top={306} size={46}>1977 年　コネリー</Step>
        <Step at={t('c2', 0.25)} top={376} size={46} style={{color: COLORS.yellow}}>「動く多面体」を発見</Step>
        <Step at={t('c2', 0.62)} top={476} size={42}>頂点 9、辺 21、面 14</Step>
        <Step at={t('c3', 0.05)} top={574} size={42}>面の形・辺の長さ：<span style={{color: COLORS.cyan}}>一定</span></Step>
        <Step at={t('c3', 0.35)} top={644} size={42}><span style={{color: COLORS.yellow}}>黄色の辺</span>の角度：<span style={{color: COLORS.yellow}}>{angleAt(solid).toFixed(1)}°</span></Step>
        <Box at={t('c3', 0.6)} top={748} height={112} size={46}>面はそのまま、形が変わる</Box>
      </Panel>
    </>
  );
};

const RANGE = 150;
const Graph = ({frame, top, opacity}: {frame: number; top: number; opacity: number}) => {
  const xs = Array.from({length: RANGE / 3 + 1}, (_, i) => i * 3);
  const at = (i: number) => frame - RANGE + i;
  const line = (value: (f: number) => number) => xs.filter((i) => at(i) >= 0).map((i) => `${16 + (i / RANGE) * 640},${value(at(i))}`).join(' ');
  return (
    <svg width={672} height={210} style={{position: 'absolute', top, opacity}}>
      <rect x={2} y={2} width={668} height={206} rx={16} fill="rgba(148, 163, 184, 0.08)" />
      <polyline points={line((f) => 170 - swing(f) * 70)} fill="none" stroke={COLORS.yellow} strokeWidth={6} strokeLinejoin="round" />
      <polyline points={line(() => 46)} fill="none" stroke={COLORS.cyan} strokeWidth={6} />
    </svg>
  );
};
const Volume = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const solid = steffen(swing(frame));
  const volume = Math.abs(volumeOf(solid));
  return (
    <>
      <Stage><Steffen solid={solid} frame={frame + 100} /></Stage>
      <Caption opacity={ramp(frame, t('d1', 0.6), 14)}>動いても、体積は同じ</Caption>
      <Panel title="ふいごになるか？">
        <Step at={10} top={206} size={46}><span style={{color: COLORS.cyan}}>体積</span>：{volume.toFixed(1)}</Step>
        <Step at={10} top={276} size={46}><span style={{color: COLORS.yellow}}>辺の角度</span>：{angleAt(solid).toFixed(1)}°</Step>
        <Graph frame={frame} top={362} opacity={ramp(frame, 12, 14)} />
        <Box at={t('d2', 0.25)} top={606} size={54}>ふいご定理（1997）</Box>
        <Step at={t('d2', 0.4)} top={742} size={34} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>サビトフ、コネリー、ワルツ</Step>
        <Step at={t('d3', 0.4)} top={808} size={40} style={{textAlign: 'center'}}>剛性理論 → <span style={{color: ROSE}}>骨組み</span>・<span style={{color: VIOLET}}>分子</span></Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="rigidity" timeline={TIMELINE} views={{frame: Frame, cauchy: Cauchy, flex: Flex, volume: Volume}} />;
