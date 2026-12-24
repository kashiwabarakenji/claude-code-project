import {useCurrentFrame} from 'remotion';
import {degreeCounts, DELTAHEDRA} from '../../geometry/deltahedra';
import {OCTAHEDRON} from '../../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../../geometry/polyhedra';
import {Bars, Box, Caption, Dots, middle, mix, Panel, pointsOf, ROSE, segmentsOf, Sheet, Stage, Step} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp} from '../../narrated/parts';
import {Block, loop, times} from '../../narrated/shapes';
import {euler, Overlay, Posed} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const byFaces = (n: number) => DELTAHEDRA.find((d) => d.faces === n)!;
const reach = (p: Polyhedron) => Math.max(...p.vertices.map((v) => Math.hypot(...v)));
const TINT: Record<number, string> = {4: COLORS.yellow, 6: '#fb923c', 8: ROSE, 10: '#e879f9', 12: '#a78bfa', 14: '#60a5fa', 16: COLORS.cyan, 20: '#34d399'};

const Ask = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const three = [4, 8, 20];
  const rest = [6, 10, 12, 14, 16];
  const at = (i: number) => ramp(frame, t('a2', 0.22) + i * 16, 18);
  const others = ramp(frame, t('a2', 0.8), 24);
  return (
    <>
      <Stage>
        {three.map((f, i) => (
          <Posed key={f} pose={{turn: euler(0.4, 0.5 + frame / 85 + i), scale: (0.72 / reach(byFaces(f).solid)) * mix(0.75, 1, at(i)), position: [(i - 1) * 1.62, 0.62, 0]}}>
            <Block solid={byFaces(f).solid} color={TINT[f]} edge={0.012} />
          </Posed>
        ))}
        {others > 0.01 ? rest.map((f, i) => (
          <Posed key={f} pose={{turn: euler(0.4, frame / 85 + i), scale: (0.42 / reach(byFaces(f).solid)) * others, position: [(i - 2) * 0.98, -1.05, 0]}}>
            <Block solid={byFaces(f).solid} color="#475569" edge={0.014} />
          </Posed>
        )) : null}
      </Stage>
      <Overlay>
        {['正四面体', '正八面体', '正二十面体'].map((name, i) => <text key={name} x={576 + (i - 1) * 352} y={552} textAnchor="middle" fontSize={38} fontWeight={900} fill={COLORS.text} opacity={at(i)}>{name}</text>)}
      </Overlay>
      <Panel title="正三角形だけの凸多面体">
        <Step at={10} top={186} size={72} style={{fontWeight: 900, color: COLORS.yellow}}>何種類ある？</Step>
        <Step at={t('a2', 0.1)} top={360} size={46}>正多面体では 3 種類</Step>
        <Box at={t('a2', 0.8)} top={470} size={50}>ほかにもある</Box>
        <Step at={t('a2', 0.9)} top={610} size={36} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>頂点ごとに集まる枚数は、違ってよい</Step>
      </Panel>
    </>
  );
};

/** 1 つの頂点に n 枚。平面に開くと、すき間が不足角 */
const Fan = ({n, x, y, r, opacity}: {n: number; x: number; y: number; r: number; opacity: number}) => {
  const p = (k: number) => ({x: x + r * Math.cos((k * Math.PI) / 3 - Math.PI / 2), y: y + r * Math.sin((k * Math.PI) / 3 - Math.PI / 2)});
  const flat = n === 6;
  return (
    <g opacity={opacity}>
      {Array.from({length: n}, (_, k) => {
        const [a, b] = [p(k), p(k + 1)];
        return <polygon key={k} points={`${x},${y} ${a.x},${a.y} ${b.x},${b.y}`} fill={flat ? ROSE : COLORS.blue} fillOpacity={flat ? 0.35 : 0.5} stroke={COLORS.text} strokeWidth={4} strokeLinejoin="round" />;
      })}
      <circle cx={x} cy={y} r={11} fill={COLORS.yellow} />
      <text x={x} y={y + r + 62} textAnchor="middle" fontSize={42} fontWeight={900} fill={flat ? ROSE : COLORS.text}>{n} 枚{flat ? '：平ら' : `：残り ${360 - 60 * n}°`}</text>
    </g>
  );
};
const Rule = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const apart = ramp(frame, t('b1', 0.35), 40);
  const first = 1 - ramp(frame, t('b2', 0) - 12, 18);
  const fans = ramp(frame, t('b2', 0.02), 16) * (1 - ramp(frame, t('b3', 0) - 12, 18));
  const last = ramp(frame, t('b3', 0.02), 24);
  const twenty = byFaces(20).solid;
  return (
    <>
      <Stage>
        {first > 0.01 ? (
          <Posed pose={{turn: euler(0.5, 1.1 + 0.3 * Math.sin(frame / 60)), scale: 1.3 * first, position: [0, 0.1, 0]}}>
            {OCTAHEDRON.faces.map((_, i) => {
              const c = middle(pointsOf(OCTAHEDRON, i));
              const pts = pointsOf(OCTAHEDRON, i).map((p): Vec3 => [p[0] / 1.6 + c[0] * apart * 0.75, p[1] / 1.6 + c[1] * apart * 0.75, p[2] / 1.6 + c[2] * apart * 0.75]);
              return <group key={i}><Sheet points={pts} color={COLORS.blue} opacity={0.6} /><Bars segments={loop(pts)} radius={0.022} color={COLORS.yellow} /></group>;
            })}
          </Posed>
        ) : null}
        {last > 0.01 ? (
          <Posed pose={{turn: euler(0.4, frame / 95), scale: 1.62 * last, position: [0, 0.1, 0]}}>
            <Block solid={twenty} color={TINT[20]} edge={0.011} />
            <Dots points={twenty.vertices} radius={0.05} color={COLORS.yellow} />
          </Posed>
        ) : null}
      </Stage>
      {fans > 0.01 ? (
        <Overlay>
          {[3, 4, 5, 6].map((n, i) => <Fan key={n} n={n} x={316 + (i % 2) * 520} y={210 + Math.floor(i / 2) * 400} r={138} opacity={fans * ramp(frame, t('b2', 0.02) + i * 24 + (i === 3 ? 40 : 0), 14)} />)}
        </Overlay>
      ) : null}
      <Caption opacity={ramp(frame, t('b1', 0.6), 16) * first}>三角形の辺 3 × 8 = 24、立体の辺 12</Caption>
      <Caption opacity={ramp(frame, t('b3', 0.5), 16)}>頂点 12 個、面 20 枚</Caption>
      <Panel title="面の数の条件">
        <Step at={t('b1', 0.05)} top={214} size={46}>3F = 2E → F は <span style={{color: COLORS.yellow}}>偶数</span></Step>
        <Step at={t('b2', 0.05)} top={320} size={46}>1 つの頂点に <span style={{color: COLORS.yellow}}>3 〜 5 枚</span></Step>
        <Step at={t('b3', 0.05)} top={426} size={44}>不足角は、どの頂点も 60° 以上</Step>
        <Step at={t('b3', 0.3)} top={500} size={44}>V ≤ 720 ÷ 60 = 12</Step>
        <Box at={t('b3', 0.65)} top={610} size={52}>F = 2V − 4 ≤ 20</Box>
      </Panel>
    </>
  );
};

const GRID = [4, 6, 8, 10, 12, 14, 16, 18, 20];
const Gallery = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const span = t('c1', 0.62) - t('c1', 0.02);
  const order = GRID.filter((f) => f !== 18);
  const at = (f: number) => ramp(frame, t('c1', 0.02) + (order.indexOf(f) * span) / 8, 16);
  const missing = ramp(frame, t('c2', 0.4), 18);
  const cell = (i: number) => ({x: (i % 3) - 1, y: 1 - Math.floor(i / 3)});
  return (
    <>
      <Stage>
        {GRID.map((f, i) => {
          if (f === 18 || at(f) < 0.02) return null;
          const {x, y} = cell(i);
          const solid = byFaces(f).solid;
          return (
            <Posed key={f} pose={{turn: euler(0.42, 0.3 + frame / 80 + i), scale: (0.5 / reach(solid)) * at(f), position: [x * 1.62, y * 1.24 + 0.15, 0]}}>
              <Block solid={solid} color={TINT[f]} edge={0.016 * (reach(solid) / 0.8)} />
            </Posed>
          );
        })}
      </Stage>
      <Overlay>
        {GRID.map((f, i) => {
          const {x, y} = cell(i);
          const [cx, cy] = [576 + x * 352, 437 - y * 268];
          return f === 18 ? (
            <g key={f} opacity={missing}>
              <circle cx={cx} cy={cy} r={86} fill="none" stroke={ROSE} strokeWidth={6} strokeDasharray="18 14" />
              <text x={cx} y={cy + 32} textAnchor="middle" fontSize={90} fontWeight={900} fill={ROSE}>?</text>
              <text x={cx + 138} y={cy + 118} textAnchor="middle" fontSize={52} fontWeight={900} fill={ROSE}>18</text>
            </g>
          ) : <text key={f} x={cx + 138} y={cy + 118} textAnchor="middle" fontSize={52} fontWeight={900} fill={TINT[f]} opacity={at(f)}>{f}</text>;
        })}
      </Overlay>
      <Panel title="全部そろえると">
        <Step at={t('c1', 0.05)} top={224} size={44}>4、6、8、10、12、14、16、20</Step>
        <Step at={t('c1', 0.7)} top={300} size={44}>それぞれ 1 種類ずつ</Step>
        <Box at={t('c2', 0.05)} top={410} size={56}>全部で 8 種類</Box>
        <Step at={t('c2', 0.4)} top={580} size={48} style={{color: ROSE, textAlign: 'center'}}>18 枚だけが、ない</Step>
      </Panel>
    </>
  );
};

const SIXTEEN = byFaces(16).solid;
const TOP = SIXTEEN.faces.flatMap((f, i) => (f.includes(0) ? [i] : []));
const BOTTOM = SIXTEEN.faces.flatMap((f, i) => (f.includes(9) ? [i] : []));
const BAND = SIXTEEN.faces.flatMap((_, i) => (TOP.includes(i) || BOTTOM.includes(i) ? [] : [i])).sort((a, b) => {
  const angle = (i: number) => { const c = middle(pointsOf(SIXTEEN, i)); return Math.atan2(c[2], c[0]); };
  return angle(a) - angle(b);
});
const [[, FOURS, FIVES]] = degreeCounts(18);
const Why = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const starts = [
    ...TOP.map((f, i) => [f, t('d2', 0.08) + i * 7] as const),
    ...BAND.map((f, i) => [f, t('d2', 0.5) + i * 9] as const),
    ...BOTTOM.map((f, i) => [f, t('d3', 0.12) + i * 16] as const),
  ];
  const shown = starts.filter(([, s]) => frame >= s + 9).length;
  const end = ramp(frame, t('d3', 0.6), 20);
  const table = 1 - ramp(frame, t('d2', 0) - 14, 18);
  const ringDots = [
    {points: SIXTEEN.vertices.slice(0, 1), at: t('d2', 0.08), color: ROSE},
    {points: SIXTEEN.vertices.slice(1, 5), at: t('d2', 0.45), color: COLORS.yellow},
    {points: SIXTEEN.vertices.slice(5, 9), at: t('d3', 0.08), color: COLORS.yellow},
    {points: SIXTEEN.vertices.slice(9), at: t('d3', 0.6), color: ROSE},
  ];
  const drawn = starts.filter(([, s]) => frame >= s).map(([f]) => SIXTEEN.faces[f]);
  const edges = segmentsOf({vertices: SIXTEEN.vertices, edges: SIXTEEN.edges.filter(([a, b]) => drawn.some((f) => f.includes(a) && f.includes(b)))});
  return (
    <>
      {table > 0.01 ? (
        <Overlay>
          <g opacity={table}>
            {Array.from({length: FOURS + FIVES}, (_, i) => {
              const four = i === 0;
              const [x, y] = four ? [576, 190] : [176 + ((i - 1) % 5) * 200, 430 + Math.floor((i - 1) / 5) * 210];
              const p = ramp(frame, four ? t('d1', 0.42) : t('d1', 0.7) + i * 4, 14);
              return (
                <g key={i} opacity={Math.max(0.18, p)}>
                  <circle cx={x} cy={y} r={70} fill={four ? ROSE : COLORS.yellow} fillOpacity={0.16} stroke={four ? ROSE : COLORS.yellow} strokeWidth={6} />
                  <text x={x} y={y + 18} textAnchor="middle" fontSize={50} fontWeight={900} fill={four ? ROSE : COLORS.yellow} opacity={p}>{four ? 4 : 5} 枚</text>
                </g>
              );
            })}
          </g>
        </Overlay>
      ) : null}
      <Stage>
        {frame >= t('d2', 0) - 6 ? (
          <Posed pose={{turn: euler(mix(0.75, 0.12, ramp(frame, t('d2', 0.45), 90)), 0.3 + frame / 105), scale: 1.48, position: [0, 0.1, 0]}}>
            {starts.map(([f, s]) => {
              const p = ramp(frame, s, 18);
              const pts = pointsOf(SIXTEEN, f);
              const c = middle(pts);
              return <group key={f} position={times(c, 0.3 * (1 - p))}><Sheet points={pts} color={TOP.includes(f) ? ROSE : BOTTOM.includes(f) ? COLORS.cyan : COLORS.blue} opacity={0.6 * p} /></group>;
            })}
            <Bars segments={edges} radius={0.016} />
            {ringDots.map(({points, at, color}, i) => <Dots key={i} points={points} radius={0.06 * ramp(frame, at, 14)} color={color} glow={0.3} />)}
          </Posed>
        ) : null}
      </Stage>
      <Caption opacity={ramp(frame, t('d2', 0.08), 16)}>三角形 {shown} 枚</Caption>
      <Panel title="18 枚がない理由">
        <Step at={t('d1', 0.03)} top={204} size={44}>F = 18 → V = 11</Step>
        <Step at={t('d1', 0.4)} top={272} size={42}><span style={{color: ROSE}}>4 枚の頂点 {FOURS} 個</span>、<span style={{color: COLORS.yellow}}>5 枚 {FIVES} 個</span></Step>
        <Step at={t('d2', 0.08)} top={378} size={42}>4 枚の頂点から始める … 4</Step>
        <Step at={t('d2', 0.5)} top={446} size={42}>次の 4 個を 5 枚に … 12</Step>
        <Step at={t('d3', 0.1)} top={514} size={42}>次の 4 個を 5 枚に … 16</Step>
        <Step at={t('d3', 0.6)} top={582} size={42} style={{opacity: end, color: ROSE}}>最後の頂点も、4 枚で閉じる</Step>
        <Box at={t('d4', 0.25)} top={680} height={140} size={46} color={ROSE}>4 枚の頂点が 1 個だけの<br />立体は、作れない</Box>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="deltahedra" timeline={TIMELINE} views={{ask: Ask, rule: Rule, gallery: Gallery, why: Why}} />;
