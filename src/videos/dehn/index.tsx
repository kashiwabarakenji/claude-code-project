import {useCurrentFrame} from 'remotion';
import {cosines, moved, SIDE, split, TO_RECTANGLE, TO_SQUARE, WIDTH} from '../../geometry/dehn';
import type {Flat, Move} from '../../geometry/dehn';
import {edgeLength, TETRAHEDRON} from '../../geometry/platonic';
import {CUBE} from '../../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../../geometry/polyhedra';
import {Bars, Box, Caption, middle, mix, Panel, pointsOf, ROSE, segmentsOf, Sheet, Stage, Step, VIOLET} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {Frac, ramp} from '../../narrated/parts';
import {add, Block} from '../../narrated/shapes';
import {euler, Overlay, Posed, project} from '../../narrated/space';
import type {Pose} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const PIECES = [COLORS.blue, COLORS.orange, '#34d399'];
const UNIT = 218;
const Flats = ({moves, at, x, y, opacity = 1, cut = 1}: {moves: readonly Move[]; at: (i: number) => number; x: number; y: number; opacity?: number; cut?: number}) => (
  <g opacity={opacity}>
    {moves.map((m, i) => (
      <polygon key={i} points={moved(m, at(i)).map(([a, b]: Flat) => `${x + a * UNIT},${y - b * UNIT}`).join(' ')} fill={PIECES[i]} fillOpacity={0.75} stroke={COLORS.text} strokeWidth={5 * cut} strokeLinejoin="round" />
    ))}
  </g>
);
const Plane = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const first = (i: number) => ramp(frame, t('a1', 0.35) + (i - 1) * 26, 52);
  const swap = ramp(frame, t('a2', 0.0), 14);
  const second = (i: number) => ramp(frame, t('a2', 0.22) + (i - 1) * 26, 52);
  const shift = ramp(frame, t('a2', 0.3), 70);
  const x = mix(576 - (WIDTH * UNIT) / 2, 576 - (SIDE * UNIT) / 2, shift);
  return (
    <>
      <Overlay>
        <Flats moves={TO_RECTANGLE} at={first} x={576 - (WIDTH * UNIT) / 2} y={740} opacity={1 - swap} />
        {swap > 0 ? <Flats moves={TO_SQUARE} at={second} x={x} y={740} opacity={swap} /> : null}
      </Overlay>
      <Caption opacity={ramp(frame, t('a1', 0.9) + 40, 14) * (1 - swap)}>長方形</Caption>
      <Caption opacity={ramp(frame, t('a2', 0.9) + 14, 14)}>正方形（面積は、ずっと同じ）</Caption>
      <Panel title="体積が同じなら">
        <Step at={10} top={186} size={66} style={{fontWeight: 900, color: COLORS.yellow}}>切って組み替え可能？</Step>
        <Step at={t('a1', 0.2)} top={356} size={46}>三角形 → 長方形</Step>
        <Step at={t('a2', 0.2)} top={428} size={46}>長方形 → 正方形</Step>
        <Box at={t('a3', 0.3)} top={550} height={150} size={48}>面積の等しい多角形は、<br />いつでも組み替えられる</Box>
      </Panel>
    </>
  );
};

/** 体積を立方体（8）にそろえた正四面体。もとの体積は 辺³ / (6√2) */
const TETRA_SCALE = (8 / (edgeLength(TETRAHEDRON) ** 3 / (6 * Math.SQRT2))) ** (1 / 3);
const TETRA: Polyhedron = {...TETRAHEDRON, vertices: TETRAHEDRON.vertices.map((v): Vec3 => [v[0] * TETRA_SCALE, v[1] * TETRA_SCALE, v[2] * TETRA_SCALE])};
const Pair = ({frame, size = 0.48, y = 0.34}: {frame: number; size?: number; y?: number}) => (
  <>
    <Posed pose={{turn: euler(0.42, 0.5 + frame / 95), scale: size, position: [-1.25, y, 0]}}><Block solid={TETRA} color={COLORS.orange} edge={0.028} /></Posed>
    <Posed pose={{turn: euler(0.42, 0.3 - frame / 95), scale: size, position: [1.25, y, 0]}}><Block solid={CUBE} color={COLORS.blue} edge={0.028} /></Posed>
  </>
);
const Ask = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const no = ramp(frame, t('b2', 0.7), 16);
  return (
    <>
      <Stage><Pair frame={frame} /></Stage>
      <Overlay>
        <text x={576} y={420} textAnchor="middle" fontSize={90} fontWeight={900} fill={no > 0.5 ? ROSE : COLORS.yellow} opacity={ramp(frame, t('b1', 0.5), 16)}>{no > 0.5 ? '×' : '?'}</text>
        <text x={302} y={720} textAnchor="middle" fontSize={40} fontWeight={900} fill={COLORS.text}>正四面体</text>
        <text x={850} y={720} textAnchor="middle" fontSize={40} fontWeight={900} fill={COLORS.text}>立方体</text>
      </Overlay>
      <Caption opacity={ramp(frame, t('b1', 0.2), 16)}>体積は同じ</Caption>
      <Panel title="立体では？">
        <Step at={t('b1', 0.35)} top={224} size={46}>切って組み替えられる？</Step>
        <Step at={t('b2', 0.05)} top={340} size={44}>1900 年、ヒルベルトの第 3 問題</Step>
        <Box at={t('b2', 0.7)} top={450} size={54} color={ROSE}>デーン：できない</Box>
      </Panel>
    </>
  );
};

const ACROSS = split(CUBE, [0, 1, 0], 0.25);
/** 手前の縦の辺 (1, y, 1) を通り、奥の面を x = 0.3 で切る平面 */
const ALONG = split(CUBE, [2, 0, -0.7], 1.3);
const PIECE_COLORS = [COLORS.blue, '#34d399'];
const Halves = ({pieces, offsets, opacity = 0.42}: {pieces: readonly Polyhedron[]; offsets: readonly Vec3[]; opacity?: number}) => (
  <>
    {pieces.map((p, k) => (
      <group key={k} position={[...offsets[k]]}>
        {p.faces.map((_, i) => <Sheet key={i} points={pointsOf(p, i)} color={PIECE_COLORS[k % 2]} opacity={opacity} />)}
        <Bars segments={segmentsOf(p)} radius={0.018} />
      </group>
    ))}
  </>
);
const Label3 = ({at, pose, children, color, opacity = 1, dx = 0}: {at: Vec3; pose: Pose; children: string; color: string; opacity?: number; dx?: number}) => {
  const {x, y} = project(at, pose);
  return <text x={x + dx} y={y + 14} textAnchor="middle" fontSize={42} fontWeight={900} fill={color} stroke={COLORS.bg} strokeWidth={9} paintOrder="stroke" opacity={opacity}>{children}</text>;
};
/** 辺 (x, z) のまわりの扇形。from から to への角度（上から見た向き） */
const Wedge = ({x, y, z, from, to, color, opacity, r = 0.5}: {x: number; y: number; z: number; from: number; to: number; color: string; opacity: number; r?: number}) => (
  <Sheet points={[[x, y, z], ...Array.from({length: 13}, (_, k): Vec3 => { const a = mix(from, to, k / 12); return [x + r * Math.cos(a), y, z + r * Math.sin(a)]; })]} color={color} opacity={0.95 * opacity} />
);
const Cut = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const swap = ramp(frame, t('c2', 0) - 14, 18);
  const lengths = ramp(frame, t('c1', 0.55), 18) * (1 - swap);
  const part = 0.36 * ramp(frame, t('c1', 0.48), 36);
  const open = 0.3 * ramp(frame, t('c2', 0.12), 36);
  const angles = ramp(frame, t('c2', 0.24), 18);
  const fresh = ramp(frame, t('c2', 0.6), 18);
  const one: Pose = {turn: euler(0.36, -0.62 + 0.15 * Math.sin(frame / 80)), scale: 0.92, position: [0, 0.1, 0]};
  const two: Pose = {turn: euler(0.92, -0.35 + 0.1 * Math.sin(frame / 80)), scale: 0.92, position: [0, 0.15, 0]};
  const [up, down]: Vec3[] = [[0, part, 0], [0, -part, 0]];
  const [left, right]: Vec3[] = [[-open, 0, 0], [open, 0, 0]];
  const slope = Math.atan2(-2, 0.3 - 1);
  return (
    <>
      <Stage>
        {swap < 0.5 ? (
          <Posed pose={one}>
            <Halves pieces={ACROSS} offsets={[down, up]} />
            <Bars segments={[[add([1, -1, 1], down), add([1, 0.25, 1], down)]]} radius={0.05} color={COLORS.yellow} glow={0.3} />
            <Bars segments={[[add([1, 0.25, 1], up), add([1, 1, 1], up)]]} radius={0.05} color={COLORS.orange} glow={0.3} />
          </Posed>
        ) : (
          <Posed pose={two}>
            <Halves pieces={ALONG} offsets={[left, right]} />
            <Bars segments={[left, right].map((o) => [add([1, -1, 1], o), add([1, 1, 1], o)] as const)} radius={0.045} color={COLORS.yellow} glow={0.3} />
            <Wedge x={1 - open} y={1.01} z={1} from={-Math.PI} to={slope} color={COLORS.yellow} opacity={angles} />
            <Wedge x={1 + open} y={1.01} z={1} from={slope} to={-Math.PI / 2} color={COLORS.orange} opacity={angles} />
            <Bars segments={[left, right].map((o) => [add([0.3, -1, -1], o), add([0.3, 1, -1], o)] as const)} radius={0.045 * fresh} color={COLORS.cyan} glow={0.3} />
            <Wedge x={0.3 - open} y={1.01} z={-1} from={slope + Math.PI} to={Math.PI} color={COLORS.cyan} opacity={fresh} r={0.4} />
            <Wedge x={0.3 + open} y={1.01} z={-1} from={0} to={slope + Math.PI} color={VIOLET} opacity={fresh} r={0.4} />
          </Posed>
        )}
      </Stage>
      <Overlay>
        {swap < 0.5 ? (
          <>
            <Label3 dx={46} at={add([1, -0.4, 1], down)} pose={one} color={COLORS.yellow} opacity={lengths}>a</Label3>
            <Label3 dx={46} at={add([1, 0.62, 1], up)} pose={one} color={COLORS.orange} opacity={lengths}>b</Label3>
          </>
        ) : (
          <>
            <Label3 at={[1 - open - 0.62, 1, 0.62]} pose={two} color={COLORS.yellow} opacity={angles}>α</Label3>
            <Label3 at={[1 + open - 0.14, 1, 0.24]} pose={two} color={COLORS.orange} opacity={angles}>β</Label3>
            <Label3 at={[0.3 - open - 0.38, 1, -0.45]} pose={two} color={COLORS.cyan} opacity={fresh}>γ</Label3>
            <Label3 at={[0.3 + open + 0.52, 1, -0.55]} pose={two} color={VIOLET} opacity={fresh}>δ</Label3>
          </>
        )}
      </Overlay>
      <Panel title="切ると、辺はどうなる？">
        <Step at={t('c1', 0.05)} top={214} size={44}>見るのは、辺の <span style={{color: COLORS.yellow}}>長さ</span> と <span style={{color: COLORS.cyan}}>二面角</span></Step>
        <Step at={t('c1', 0.5)} top={320} size={46}>横に切る：長さ ℓ = a + b</Step>
        <Step at={t('c1', 0.8)} top={384} size={40} style={{fontWeight: 500, color: COLORS.muted}}>角度は、どちらも同じ</Step>
        <Step at={t('c2', 0.06)} top={488} size={46}>縦に切る：角度 θ = α + β</Step>
        <Step at={t('c2', 0.3)} top={552} size={40} style={{fontWeight: 500, color: COLORS.muted}}>長さは、どちらも同じ</Step>
        <Box at={t('c2', 0.62)} top={660} height={150} size={48} color={COLORS.cyan}>新しい辺では<br />γ + δ = 180°</Box>
      </Panel>
    </>
  );
};

const QUARTERS = ACROSS.flatMap((p) => split(p, [2, 0, -0.7], 1.3));
const Invariant = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const spread = 0.5 * (1 - Math.cos((frame / 105) * Math.PI));
  const pose: Pose = {turn: euler(0.5, -0.5 + frame / 260), scale: 0.86, position: [0, 0.1, 0]};
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          {QUARTERS.map((p, k) => {
            const c = middle(p.vertices);
            return (
              <group key={k} position={[c[0] * 0.62 * spread, c[1] * 0.62 * spread, c[2] * 0.62 * spread]}>
                {p.faces.map((_, i) => <Sheet key={i} points={pointsOf(p, i)} color={[COLORS.blue, '#34d399', VIOLET, COLORS.orange][k]} opacity={0.5} />)}
                <Bars segments={segmentsOf(p)} radius={0.022} color={COLORS.yellow} glow={0.15} />
              </group>
            );
          })}
        </Posed>
      </Stage>
      <Caption opacity={ramp(frame, t('d2', 0.6), 16)}>切っても、つないでも、合計は同じ</Caption>
      <Panel title="変わらない量をつくる">
        <Step at={t('d1', 0.1)} top={214} size={46}>角度 θ に、数 f(θ) を割り当てる</Step>
        <Step at={t('d1', 0.4)} top={296} size={48} style={{color: COLORS.cyan}}>f(α + β) = f(α) + f(β)</Step>
        <Step at={t('d1', 0.7)} top={370} size={48} style={{color: COLORS.cyan}}>f(180°) = 0</Step>
        <Box at={t('d2', 0.15)} top={490} height={170} size={50}>デーン不変量<br />D = Σ 長さ × f(二面角)</Box>
        <Step at={t('d2', 0.5)} top={710} size={42}>長さが分かれても、角度が</Step>
        <Step at={t('d2', 0.5)} top={768} size={42}>分かれても、D は変わらない</Step>
      </Panel>
    </>
  );
};

const TABLE = cosines(5);
const Compare = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const show = ramp(frame, t('e2', 0.15), 18);
  const verdict = ramp(frame, t('e3', 0.45), 18);
  return (
    <>
      <Stage><Pair frame={frame} size={0.37} y={1.06} /></Stage>
      <Overlay>
        <text x={302} y={478} textAnchor="middle" fontSize={44} fontWeight={900} fill={COLORS.orange} opacity={ramp(frame, t('e2', 0.04), 14)}>{verdict > 0.5 ? 'D ≠ 0' : '二面角 約 70.5°'}</text>
        <text x={850} y={478} textAnchor="middle" fontSize={44} fontWeight={900} fill={COLORS.cyan} opacity={ramp(frame, t('e1', 0.1), 14)}>{frame > t('e1', 0.8) ? 'D = 0' : '二面角 90°'}</text>
        <g opacity={show}>
          <text x={170} y={590} textAnchor="middle" fontSize={38} fontWeight={700} fill={COLORS.muted}>n</text>
          <text x={170} y={690} textAnchor="middle" fontSize={38} fontWeight={700} fill={COLORS.muted}>cos nθ</text>
          {TABLE.map(({n, top, bottom}, i) => {
            const x = 330 + i * 168;
            return (
              <g key={n} opacity={ramp(frame, t('e2', 0.2) + i * 18, 14)} textAnchor="middle" fontWeight={900}>
                <text x={x} y={590} fontSize={42} fill={COLORS.text}>{n}</text>
                <text x={x} y={664} fontSize={44} fill={COLORS.yellow}>{top < 0 ? `−${-top}` : top}</text>
                <line x1={x - 50} x2={x + 50} y1={678} y2={678} stroke={COLORS.yellow} strokeWidth={4} />
                <text x={x} y={724} fontSize={44} fill={COLORS.yellow}>{bottom}</text>
              </g>
            );
          })}
          <text x={576} y={812} textAnchor="middle" fontSize={36} fontWeight={700} fill={COLORS.text} opacity={ramp(frame, t('e2', 0.62), 16)}>分子は 3 で割り切れない → ±1 にはならない</text>
        </g>
      </Overlay>
      <Panel title="くらべてみる">
        <Step at={t('e1', 0.25)} top={214} size={44}>立方体：2 × f(90°) = f(180°) = 0</Step>
        <Step at={t('e1', 0.75)} top={288} size={46}>→ <span style={{color: COLORS.cyan}}>D = 0</span></Step>
        <Step at={t('e2', 0.08)} top={400} size={44}>正四面体：cos θ = <Frac n="1" d="3" /></Step>
        <Step at={t('e2', 0.55)} top={500} size={44}>nθ は 180° の倍数にならない</Step>
        <Step at={t('e3', 0.05)} top={586} size={44}>→ f(θ) ≠ 0 と決められる</Step>
        <Box at={t('e3', 0.5)} top={690} height={140} size={48} color={ROSE}>D が違う<br />→ 組み替えられない</Box>
      </Panel>
    </>
  );
};

const BRICKS = [{home: [-0.5, -0.5], goal: [-1.5, 0]}, {home: [0.5, -0.5], goal: [-0.5, 0]}, {home: [-0.5, 0.5], goal: [0.5, 0]}, {home: [0.5, 0.5], goal: [1.5, 0]}];
const BRICK: Polyhedron = {...CUBE, vertices: CUBE.vertices.map(([x, y, z]): Vec3 => [x / 2, y / 2, z])};
const End = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.42, 0.55 + 0.12 * Math.sin(frame / 60)), scale: 0.92, position: [0, 0.15, 0]}}>
          {BRICKS.map(({home, goal}, k) => {
            // 上半分を横へずらしてから、下ろす
            const across = ramp(frame, t('f1', 0.1), 55);
            const lower = ramp(frame, t('f1', 0.1) + 58, 40);
            return <group key={k} position={[mix(home[0], goal[0], across), mix(home[1], goal[1], lower), 0]}><Block solid={BRICK} color={[COLORS.blue, '#34d399', VIOLET, COLORS.orange][k]} edge={0.018} /></group>;
          })}
        </Posed>
      </Stage>
      <Caption opacity={ramp(frame, t('f1', 0.7), 16)}>体積もデーン不変量も同じ → 組み替えられる</Caption>
      <Panel title="逆も成り立つ">
        <Step at={t('f1', 0.05)} top={224} size={46}>1965 年、シドラーが証明</Step>
        <Box at={t('f1', 0.4)} top={330} height={230} size={48}>体積と<br />デーン不変量が同じ<br />⇔ 組み替えられる</Box>
        <Step at={t('f1', 0.75)} top={620} size={40} style={{fontWeight: 500, color: COLORS.muted}}>面積だけで済む平面とは、</Step>
        <Step at={t('f1', 0.75)} top={676} size={40} style={{fontWeight: 500, color: COLORS.muted}}>そこが違う</Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="dehn" timeline={TIMELINE} views={{plane: Plane, ask: Ask, cut: Cut, invariant: Invariant, compare: Compare, end: End}} />;
