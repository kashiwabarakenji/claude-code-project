import {useCurrentFrame} from 'remotion';
import {latticePoints, POLYGON, polygonArea, polygonPoints, reeve, UNIT_CUBE} from '../../geometry/lattice';
import {OCTAHEDRON} from '../../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../../geometry/polyhedra';
import {Body, Box, Caption, Dots, mix, Panel, ROSE, Stage, Step} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {Frac, ramp} from '../../narrated/parts';
import {euler, Overlay, Posed} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const {inner: INSIDE, border: BORDER} = polygonPoints();
const CELL = 134;
const at = (x: number, y: number) => [576 + (x - 3) * CELL, 800 - y * CELL] as const;

const Pick = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const fill = ramp(frame, 10, 24);
  const pop = (start: number, i: number) => ramp(frame, start + i * 2.2, 10);
  const [a, b] = [t('a2', 0.02), t('a2', 0.28)];
  return (
    <>
      <Overlay>
        {Array.from({length: 7 * 6}, (_, i) => {
          const [x, y] = at(i % 7, Math.floor(i / 7));
          return <circle key={i} cx={x} cy={y} r={7} fill="#64748b" />;
        })}
        <polygon points={POLYGON.map(([x, y]) => at(x, y).join()).join(' ')} fill={COLORS.blue} fillOpacity={0.28 * fill} stroke={COLORS.text} strokeWidth={7} strokeLinejoin="round" strokeOpacity={fill} />
        {INSIDE.map(([x, y], i) => <circle key={i} cx={at(x, y)[0]} cy={at(x, y)[1]} r={16 * pop(a, i)} fill={COLORS.cyan} />)}
        {BORDER.map(([x, y], i) => <circle key={i} cx={at(x, y)[0]} cy={at(x, y)[1]} r={18 * pop(b, i * 2)} fill={COLORS.orange} />)}
      </Overlay>
      <Panel title="格子点を数えて">
        <Step at={10} top={186} size={72} style={{fontWeight: 900, color: COLORS.yellow}}>体積を知る</Step>
        <Step at={t('a1', 0.3)} top={344} size={42}>まず平面で：ピックの定理</Step>
        <Step at={t('a1', 0.55)} top={420} size={50}>面積 = <span style={{color: COLORS.cyan}}>I</span> + <Frac n={<span style={{color: COLORS.orange}}>B</span>} d="2" /> − 1</Step>
        <Step at={a} top={556} size={44}>内部の点　<span style={{color: COLORS.cyan}}>I = {INSIDE.length}</span></Step>
        <Step at={b} top={626} size={44}>周上の点　<span style={{color: COLORS.orange}}>B = {BORDER.length}</span></Step>
        <Box at={t('a2', 0.55)} top={724} height={136} size={50}>16 +&nbsp;<Frac n="5" d="2" />&nbsp;− 1 = {polygonArea()}</Box>
      </Panel>
    </>
  );
};

const HIGHEST = 5;
const COLUMN: Vec3[] = [0, 1].flatMap((x) => [0, 1].flatMap((y) => Array.from({length: HIGHEST + 1}, (_, z): Vec3 => [x, z, y])));
/** z を上向きにした、高さ r のリーブの四面体 */
const tall = (r: number): Polyhedron => {
  const p = reeve(r);
  return {...p, vertices: p.vertices.map(([x, y, z]) => [x, z, y])};
};
const Reeve = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const starts = [0, 1, 2, 3].map((i) => mix(t('b2', 0.1), t('b2', 0.9), i / 3.4));
  const height = 1 + starts.reduce((s, x) => s + ramp(frame, x, 26), 0);
  const r = Math.round(height);
  const s = 0.72;
  const solid = tall(height);
  const glow = ramp(frame, t('b3', 0.3), 14);
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.24, -0.5 + frame * 0.006), scale: s}}>
          <group position={[-0.5, -HIGHEST / 2 + 0.05, -0.5]}>
            <Dots points={COLUMN} radius={0.055} color="#64748b" />
            <Body solid={solid} face={() => ({color: COLORS.blue, opacity: 0.4})} edge={0.03} dot={0.1 + 0.05 * glow} dotColor={COLORS.orange} />
          </group>
        </Posed>
      </Stage>
      <Panel title="3 次元ではどうか">
        <Step at={t('b1', 0.6)} top={206} size={40}>頂点：(0,0,0), (1,0,0), (0,1,0),</Step>
        <Step at={t('b1', 0.65)} top={266} size={40}>　　　(1, 1, <span style={{color: COLORS.yellow}}>r</span>)</Step>
        <Step at={t('b2', 0.05)} top={372} size={50}>高さ　<span style={{color: COLORS.yellow}}>r = {r}</span></Step>
        <Step at={t('b2', 0.4)} top={450} size={50}>体積　<Frac n="r" d="6" /> = <span style={{color: COLORS.cyan}}><Frac n={r} d="6" /></span></Step>
        <Step at={t('b3', 0.2)} top={568} size={50}>格子点　いつも <span style={{color: COLORS.orange}}>4 個</span></Step>
        <Box at={t('b3', 0.6)} top={680} height={150} size={46} color={ROSE}>点の数だけでは<br />体積は決まらない</Box>
      </Panel>
    </>
  );
};

/** n 倍した立体を、中心を原点に置いて描く */
const Dilated = ({solid, n, unit, appear, faded = 0}: {solid: Polyhedron; n: number; unit: number; appear: number; faded?: number}) => {
  const shift = solid === UNIT_CUBE ? -n / 2 : 0;
  const move = (v: Vec3, k = n): Vec3 => [v[0] * k + shift, v[1] * k + shift, v[2] * k + shift];
  const points = latticePoints(solid, n);
  const big = {...solid, vertices: solid.vertices.map((v) => move(v))};
  const dots = (inner: boolean) => points.filter((p) => p.inner === inner).map((p) => move(p.point, 1));
  return (
    <group scale={unit}>
      <Body solid={big} face={() => ({color: COLORS.blue, opacity: 0.12})} edge={0.018 / unit} dot={0} />
      <Dots points={dots(false)} radius={(mix(0.075, 0.03, faded) * appear) / unit} color={faded > 0.5 ? '#64748b' : COLORS.orange} />
      <Dots points={dots(true)} radius={(mix(0.075, 0.095, faded) * appear) / unit} color={COLORS.cyan} glow={0.2 * faded} />
    </group>
  );
};

const Dilate = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const second = t('c2') - 6;
  const cube = frame < second;
  const starts = cube ? [t('c1', 0.3), t('c1', 0.5), t('c1', 0.62)] : [second, t('c2', 0.36), t('c2', 0.5)];
  const n = Math.max(1, starts.filter((s) => frame >= s).length);
  const solid = cube ? UNIT_CUBE : OCTAHEDRON;
  const appear = n === 1 && cube ? ramp(frame, 8, 14) : ramp(frame, starts[n - 1], 14);
  const row = (list: number[], marks: readonly number[], active: boolean) => list.map((x, i) => (
    <span key={i} style={{display: 'inline-block', width: 116, textAlign: 'right', color: active && i === n - 1 ? COLORS.yellow : COLORS.text, opacity: frame >= marks[i] ? 1 : 0.12}}>{x}</span>
  ));
  const cubeStarts = [t('c1', 0.3), t('c1', 0.5), t('c1', 0.62)];
  const octaStarts = [t('c2', 0.16), t('c2', 0.36), t('c2', 0.5)];
  return (
    <>
      <Stage key={cube ? 'cube' : 'octahedron'}>
        <Posed pose={{turn: euler(0.4, -0.5 + frame * 0.005), scale: 1, position: [0, 0.14, 0]}}>
          <Dilated key={n} solid={solid} n={n} unit={cube ? 0.68 : 0.59} appear={appear} />
        </Posed>
      </Stage>
      <Caption opacity={ramp(frame, 12, 12)}>{n} 倍：格子点 <span style={{color: COLORS.yellow}}>{latticePoints(solid, n).length} 個</span></Caption>
      <Panel title="n 倍に拡大して数える">
        <Step at={t('c1', 0.1)} top={216} size={40} style={{color: COLORS.muted}}><span style={{display: 'inline-block', width: 200}}>n</span>{[1, 2, 3].map((x) => <span key={x} style={{display: 'inline-block', width: 116, textAlign: 'right'}}>{x}</span>)}</Step>
        <Step at={t('c1', 0.2)} top={286} size={48}><span style={{display: 'inline-block', width: 200}}>立方体</span>{row([8, 27, 64], cubeStarts, cube)}</Step>
        <Box at={t('c1', 0.78)} top={380} height={104} size={50} color={COLORS.cyan}>(n + 1)³ 個</Box>
        <Step at={second + 4} top={556} size={48}><span style={{display: 'inline-block', width: 200}}>正八面体</span>{row([7, 25, 63], octaStarts, !cube)}</Step>
        <Box at={t('c2', 0.66)} top={650} height={136} size={42} color={COLORS.cyan}><Frac n="4" d="3" />n³ + 2n² +&nbsp;<Frac n="8" d="3" />n + 1 個</Box>
      </Panel>
    </>
  );
};

const Theorem = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const lead = ramp(frame, t('d2', 0.1), 14);
  const minus = ramp(frame, t('d3', 0.25), 24);
  const mark = {color: lead > 0.5 ? COLORS.yellow : COLORS.text};
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.4, 0.6 + frame * 0.006), scale: 1, position: [0, 0.14, 0]}}>
          <Dilated solid={OCTAHEDRON} n={3} unit={0.59} appear={1} faded={minus} />
        </Posed>
      </Stage>
      <Caption opacity={ramp(frame, 12, 12)}>{minus > 0.5 ? <>内部の格子点 <span style={{color: COLORS.cyan}}>25 個</span></> : <>3 倍の正八面体：63 個</>}</Caption>
      <Panel title="エルハートの定理">
        <Step at={t('d1', 0.3)} top={206} size={44}>点の数 L(n) は、n の多項式</Step>
        <Step at={t('d1', 0.45)} top={292} size={42}>立方体：<span style={mark}>1</span>n³ + 3n² + 3n + 1</Step>
        <Step at={t('d1', 0.55)} top={362} size={42}>正八面体：<span style={mark}><Frac n="4" d="3" /></span>n³ + 2n² + <Frac n="8" d="3" />n + 1</Step>
        <Box at={t('d2', 0.3)} top={486} height={112} size={50}>n³ の係数 = 体積</Box>
        <Step at={t('d3', 0.12)} top={640} size={44}>正八面体で　L(−3) = <span style={{color: COLORS.cyan}}>−25</span></Step>
        <Box at={t('d3', 0.42)} top={728} height={112} size={44} color={COLORS.cyan}>L(−n) = −（内部の点の数）</Box>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="ehrhart" timeline={TIMELINE} views={{pick: Pick, reeve: Reeve, dilate: Dilate, theorem: Theorem}} />;
