import {useCurrentFrame} from 'remotion';
import {intersect, unit} from '../../geometry/halfspaces';
import {DODECAHEDRON, ICOSAHEDRON, TETRAHEDRON} from '../../geometry/platonic';
import {POLYCHORA, rotate4, shadow} from '../../geometry/polychora';
import type {Polychoron, Vec4} from '../../geometry/polychora';
import {CUBE, OCTAHEDRON} from '../../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../../geometry/polyhedra';
import {Around, onEdge} from '../../narrated/around';
import {Bars, Body, Box, Caption, Dots, EDGE, Panel, ROSE, Sheet, Stage, Step, VIOLET} from '../../narrated/kit';
import type {Segment} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp} from '../../narrated/parts';
import {euler, Overlay, Posed} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const HUES = [COLORS.cyan, COLORS.orange, ROSE, COLORS.yellow, VIOLET];
const [C5, C8, C16, C24, C120, C600] = POLYCHORA;

type Turn4 = (v: Vec4) => Vec4;
/** 影の辺。4 次元で turn してから 3 次元へ落とす */
const cast = (p: Polychoron, turn: Turn4) => {
  const points = p.vertices.map((v) => shadow(turn(v)));
  return {points, segments: p.edges.map(([a, b]): Segment => [points[a], points[b]])};
};
const tumble = (frame: number, speed = 1): Turn4 => (v) => rotate4(rotate4(v, 0, 3, frame * 0.012 * speed), 1, 2, frame * 0.007 * speed);

const Shadow = ({p, turn, radius, dot, color = EDGE, dotColor = COLORS.cyan, scale}: {p: Polychoron; turn: Turn4; radius: number; dot: number; color?: string; dotColor?: string; scale: number}) => {
  const {points, segments} = cast(p, turn);
  return (
    <>
      <Bars segments={segments} radius={radius / scale} color={color} />
      <Dots points={points} radius={dot / scale} color={dotColor} />
    </>
  );
};

const PLACED_CUBE = onEdge(CUBE);
const Edge = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const [squares, cubes] = [t('a2', 0.02), t('a2', 0.46)];
  const mode = frame < squares ? 'shadow' : frame < cubes ? 'squares' : 'cubes';
  const fold = ramp(frame, squares + 40, 50);
  // 3 枚の正方形。4 本の稜を、平らな 90° おきの向きから、立方体の角の 3 本の稜へ動かす
  const ray = (k: number): Vec3 => {
    const a = ((90 + 30 * fold) * k * Math.PI) / 180;
    const down = Math.asin(1 / Math.sqrt(3)) * fold;
    return [Math.cos(a) * Math.cos(down), Math.sin(a) * Math.cos(down), -Math.sin(down)];
  };
  const squareFaces = [0, 1, 2].map((i): Vec3[] => {
    const [p, q] = [ray(i), ray(i + 1)];
    return [[0, 0, 0], p, [p[0] + q[0], p[1] + q[1], p[2] + q[2]], q];
  });
  return (
    <>
      <Stage key={mode}>
        {mode === 'shadow' ? (
          <group scale={1.55} rotation={[0.3, 0.4, 0]}><Shadow p={C24} turn={tumble(frame)} radius={0.02} dot={0.06} scale={1.55} /></group>
        ) : mode === 'squares' ? (
          <Posed pose={{turn: euler(-0.75, 0, 0.4), scale: 1.3, position: [0, 0, 0]}}>
            {squareFaces.map((s, i) => (
              <group key={i}>
                <Sheet points={s} color={HUES[i]} opacity={0.6} />
                <Bars segments={s.map((p, k) => [p, s[(k + 1) % 4]])} radius={0.022} color={COLORS.text} />
              </group>
            ))}
            <Dots points={[[0, 0, 0]]} radius={0.09} color={COLORS.yellow} glow={0.3} />
          </Posed>
        ) : (
          <Posed pose={{turn: euler(-0.62, 0.12 * Math.sin((frame - cubes) / 40), 0.5), scale: 0.53, position: [0, 0.2, 0]}}>
            <Around placed={PLACED_CUBE} count={3} colors={HUES} grow={3 * ramp(frame, cubes, 50)} scale={0.53} />
          </Posed>
        )}
      </Stage>
      <Caption opacity={mode === 'shadow' ? 0 : ramp(frame, (mode === 'squares' ? squares : cubes) + 8, 12)}>
        {mode === 'squares' ? '点のまわりに正方形 3 枚 → 折って閉じる' : '辺のまわりに立方体 3 個 → 4 次元で閉じる'}
      </Caption>
      <Panel title="4 次元の「正多面体」">
        <Step at={t('a1', 0.05)} top={218} size={48}>3 次元：<span style={{color: COLORS.cyan}}>5 種類</span></Step>
        <Step at={t('a1', 0.5)} top={300} size={48}>4 次元：<span style={{color: COLORS.yellow}}>？ 種類</span></Step>
        <Step at={squares} top={440} size={42}>3 次元：1 点に集まる<br />面の角の和 &lt; 360°</Step>
        <Step at={cubes} top={600} size={42}>4 次元：1 本の辺に集まる<br /><span style={{color: COLORS.yellow}}>二面角の和 &lt; 360°</span></Step>
      </Panel>
    </>
  );
};

const CASES: {solid: Polyhedron; cell: string; angle: string; count: number; p?: Polychoron}[] = [
  {solid: TETRAHEDRON, cell: '正四面体', angle: '70.5°', count: 3, p: C5},
  {solid: TETRAHEDRON, cell: '正四面体', angle: '70.5°', count: 4, p: C16},
  {solid: TETRAHEDRON, cell: '正四面体', angle: '70.5°', count: 5, p: C600},
  {solid: CUBE, cell: '立方体', angle: '90°', count: 3, p: C8},
  {solid: OCTAHEDRON, cell: '正八面体', angle: '109.5°', count: 3, p: C24},
  {solid: DODECAHEDRON, cell: '正十二面体', angle: '116.6°', count: 3, p: C120},
  {solid: ICOSAHEDRON, cell: '正二十面体', angle: '138.2°', count: 3},
];
const ON_EDGE = CASES.map((c) => onEdge(c.solid));

const Cases = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const starts = [t('b1', 0.42), t('b1', 0.6), t('b1', 0.78), t('b2', 0.02), t('b2', 0.2), t('b2', 0.38), t('b2', 0.62)];
  const gallery = t('b3') - 6;
  const now = Math.max(0, starts.filter((s) => frame >= s).length - 1);
  const {count, solid, angle, p} = CASES[now];
  const placed = ON_EDGE[now];
  const scale = 1.62 / placed.reach;
  const grow = now === 0 ? 3 * ramp(frame, 4, starts[0] - 8) : now <= 2 ? count - 1 + ramp(frame, starts[now], 16) : count * ramp(frame, starts[now], 30);
  const over = !p;
  return (
    <>
      <Stage key={frame >= gallery ? 'gallery' : 'around'}>
        {frame >= gallery ? (
          POLYCHORA.map((q, i) => (
            <Posed key={q.name} pose={{turn: euler(0.3, 0.4), scale: 0.66, position: [(i % 3 - 1) * 1.68, i < 3 ? 1.12 : -0.92, 0]}}>
              <Shadow p={q} turn={tumble(frame + 40)} radius={[0.02, 0.018, 0.018, 0.012, 0.005, 0.006][i]} dot={[0.05, 0.045, 0.05, 0.035, 0.009, 0.018][i]} scale={0.66} />
            </Posed>
          ))
        ) : (
          <Posed pose={{turn: euler(-0.5, 0.14 * Math.sin(frame / 45), 0.4), scale}}>
            <Around key={now} placed={placed} count={count} colors={over ? [ROSE] : HUES} grow={grow} scale={scale} opacity={solid === DODECAHEDRON || solid === ICOSAHEDRON ? 0.3 : 0.42} />
          </Posed>
        )}
      </Stage>
      {frame >= gallery ? (
        <Overlay>
          {POLYCHORA.map((q, i) => (
            <text key={q.name} x={576 + (i % 3 - 1) * 362} y={i < 3 ? 425 : 862} textAnchor="middle" fontSize={34} fontWeight={900} fill={COLORS.text} opacity={ramp(frame, gallery + 6 + i * 5, 12)}>{q.name}</text>
          ))}
        </Overlay>
      ) : (
        <Caption opacity={1} color={over ? ROSE : COLORS.text}>{angle} × {count} = {['211.6°', '282.1°', '352.6°', '270°', '328.4°', '349.7°', '414.6°'][now]}{over ? ' > 360°' : ''}</Caption>
      )}
      <Panel title="辺のまわりに何個？">
        {CASES.map(({cell, count: n, p: q}, i) => (
          <Step key={i} at={starts[i]} top={204 + i * 72} size={40} style={{color: i === now && frame < gallery ? COLORS.yellow : q ? COLORS.text : COLORS.muted}}>
            <span style={{display: 'inline-block', width: 330}}>{cell} × {n}</span>
            {q ? `→ ${q.name}` : '→ 置けない'}
          </Step>
        ))}
        <Box at={t('b3', 0.1)} top={744} height={116} size={54}>ちょうど 6 種類</Box>
      </Panel>
    </>
  );
};

const isPlus = (v: Vec4) => v[3] > 0;
/** x+y+z+w = s での断面。4 組の平行な平面で囲まれた立体 */
const NORMALS: readonly Vec3[] = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
const section = (s: number) =>
  intersect(NORMALS.flatMap((n) => [
    {n: unit(n), d: (1 - s / 4) / (Math.sqrt(3) / 2), tag: 0},
    {n: unit([-n[0], -n[1], -n[2]]), d: (1 + s / 4) / (Math.sqrt(3) / 2), tag: 1},
  ]));

const Tesseract = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const cut = t('c3') - 6;
  const cutting = frame >= cut;
  // 影は半回転ごとに、内側と外側が入れ替わる
  const angle = Math.PI * (ramp(frame, t('c2', 0.05), 100) + ramp(frame, t('c2', 0.05) + 124, 100));
  const turn: Turn4 = (v) => rotate4(v, 0, 3, angle);
  const {points} = cast(C8, turn);
  const group = (keep: (a: boolean, b: boolean) => boolean) =>
    C8.edges.filter(([a, b]) => keep(isPlus(C8.vertices[a]), isPlus(C8.vertices[b]))).map(([a, b]): Segment => [points[a], points[b]]);
  const dots = (plus: boolean) => points.filter((_, i) => isPlus(C8.vertices[i]) === plus);
  const s = -3.7 + 7.4 * Math.min(1, Math.max(0, (frame - cut) / (t('c3', 1) + 40 - cut)));
  // 退化する値をわずかに避ける
  const solid = cutting ? section(Math.abs(Math.abs(s) - 2) < 0.02 ? s + 0.05 : Math.abs(s) < 0.02 ? 0.03 : s) : CUBE;
  const shape = Math.abs(s) >= 1.95 ? '四面体' : Math.abs(s) < 0.35 ? '八面体' : '角を落とした四面体';
  return (
    <>
      <Stage key={cutting ? 'cut' : 'shadow'}>
        {cutting ? (
          <Posed pose={{turn: euler(0.35, 0.3 + frame * 0.006), scale: 0.62}}>
            <Body solid={solid} face={() => ({color: COLORS.orange, opacity: 0.4})} edge={0.05} dot={0.08} edgeColor={COLORS.text} dotColor={COLORS.yellow} />
          </Posed>
        ) : (
          <Posed pose={{turn: euler(0.32, 0.5 + 0.12 * Math.sin(frame / 60)), scale: 1.52, position: [0, 0.12, 0]}}>
            <Bars segments={group((a, b) => a !== b)} radius={0.012} color="#64748b" />
            <Bars segments={group((a, b) => a && b)} radius={0.022} color={COLORS.orange} glow={0.2} />
            <Bars segments={group((a, b) => !a && !b)} radius={0.022} color={COLORS.cyan} glow={0.2} />
            <Dots points={dots(true)} radius={0.042} color={COLORS.orange} />
            <Dots points={dots(false)} radius={0.042} color={COLORS.cyan} />
          </Posed>
        )}
      </Stage>
      <Caption opacity={cutting ? ramp(frame, cut + 6, 10) : ramp(frame, 12, 12)}>{cutting ? <>断面：<span style={{color: COLORS.orange}}>{shape}</span></> : '正八胞体の影'}</Caption>
      <Panel title="影と断面で見る">
        <Step at={t('c1', 0.02)} top={212} size={46}>正八胞体 = 立方体 8 個</Step>
        <Step at={t('c1', 0.2)} top={284} size={40} style={{fontWeight: 500, color: COLORS.muted}}>頂点 16、辺 32、正方形 24</Step>
        <Step at={t('c2', 0.08)} top={398} size={44}>4 次元で回す</Step>
        <Step at={t('c2', 0.3)} top={466} size={44}>→ <span style={{color: COLORS.orange}}>橙</span>と<span style={{color: COLORS.cyan}}>水色</span>が入れ替わる</Step>
        <Step at={t('c2', 0.7)} top={534} size={40} style={{fontWeight: 500, color: COLORS.muted}}>大きさの違いは、遠近のせい</Step>
        <Step at={t('c3', 0.05)} top={648} size={44}>対角線に垂直に切る</Step>
        {cutting ? (
          <svg width={672} height={120} style={{position: 'absolute', top: 730, overflow: 'visible'}}>
            <line x1={40} y1={30} x2={632} y2={30} stroke={COLORS.muted} strokeWidth={6} strokeLinecap="round" />
            <circle cx={40 + ((s + 4) / 8) * 592} cy={30} r={17} fill={COLORS.orange} />
            <text x={40} y={92} textAnchor="middle" fontSize={32} fill={COLORS.muted}>頂点</text>
            <text x={336} y={92} textAnchor="middle" fontSize={32} fill={COLORS.muted}>中心</text>
            <text x={616} y={92} textAnchor="middle" fontSize={32} fill={COLORS.muted}>反対の頂点</text>
          </svg>
        ) : null}
      </Panel>
    </>
  );
};

/** 正二十四胞体の胞のひとつ。4 番目の座標が最大の 6 頂点が、正八面体をつくる */
const CELL = (() => {
  const top = Math.max(...C24.vertices.map((v) => v[3]));
  return C24.vertices.flatMap((v, i) => (Math.abs(v[3] - top) < 1e-6 ? [i] : []));
})();
const Special = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const next = t('d2') - 6;
  const last = frame >= next;
  const turn: Turn4 = (v) => rotate4(rotate4(v, 0, 3, 0.35 + frame * 0.011), 1, 2, frame * 0.006);
  const {points, segments} = cast(C24, turn);
  const own = C24.edges.flatMap(([a, b], i) => (CELL.includes(a) && CELL.includes(b) ? [i] : []));
  return (
    <>
      <Stage key={last ? 'last' : 'first'}>
        {last ? (
          <Posed pose={{turn: euler(0.3, 0.3), scale: 1.5, position: [0, 0.16, 0]}}><Shadow p={C120} turn={tumble(frame, 0.7)} radius={0.008} dot={0.016} scale={1} /></Posed>
        ) : (
          <Posed pose={{turn: euler(0.3, 0.4), scale: 1.62}}>
            <Bars segments={segments.filter((_, i) => !own.includes(i))} radius={0.01} color={EDGE} />
            <Bars segments={segments.filter((_, i) => own.includes(i))} radius={0.022} color={COLORS.orange} glow={0.3} />
            <Dots points={points} radius={0.036} />
          </Posed>
        )}
      </Stage>
      <Caption opacity={last ? ramp(frame, next + 4, 12) : ramp(frame, 12, 12)}>{last ? '正百二十胞体の影' : <>正二十四胞体の影（<span style={{color: COLORS.orange}}>正八面体</span> 24 個）</>}</Caption>
      <Panel title="次元ごとの種類の数">
        {[['2 次元（正多角形）', '無限'], ['3 次元', '5'], ['4 次元', '6'], ['5 次元以上', '3']].map(([name, n], i) => (
          <Step key={name} at={i < 3 ? 8 + i * 8 : t('d2', 0.05)} top={214 + i * 84} size={48} style={{color: i === 2 ? COLORS.yellow : COLORS.text}}>
            <span style={{display: 'inline-block', width: 480}}>{name}</span>{n}
          </Step>
        ))}
        <Step at={t('d2', 0.3)} top={568} size={38} style={{fontWeight: 500, color: COLORS.muted}}>いつもある 3 種類：<br />正四面体・立方体・正八面体の仲間</Step>
        <Box at={t('d2', 0.62)} top={724} size={52}>4 次元が、最も豊か</Box>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="polychora" timeline={TIMELINE} views={{edge: Edge, cases: Cases, tesseract: Tesseract, special: Special}} />;
