import {useCurrentFrame} from 'remotion';
import {bubble, indexOfWord, inversions, PERMUTOHEDRON, permutations, swapAt, WORDS} from '../../geometry/permutohedron';
import type {Word} from '../../geometry/permutohedron';
import {Bars, Box, Dots, mix, mixVec, Panel, pointsOf, segmentsOf, Sheet, Stage, Step} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp} from '../../narrated/parts';
import {facing} from '../../narrated/shapes';
import {euler, Overlay, Posed, project} from '../../narrated/space';
import type {Pose} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {unit} from '../../geometry/halfspaces';
import {cross} from '../../geometry/polyhedra';
import type {Vec3} from '../../geometry/polyhedra';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

/** 入れ替える位置（左・中・右）の色 */
const SWAP = ['#fb7185', '#facc15', '#22d3ee'];
const HEX: Word[] = [[1, 2, 3], [2, 1, 3], [2, 3, 1], [3, 2, 1], [3, 1, 2], [1, 3, 2]];
const spot = (k: number) => ({x: 576 + 300 * Math.sin((k * Math.PI) / 3), y: 440 + 300 * Math.cos((k * Math.PI) / 3)});

const Label = ({x, y, children, size = 40, opacity = 1, color = COLORS.text, fill = '#1e293b'}: {x: number; y: number; children: string; size?: number; opacity?: number; color?: string; fill?: string}) => (
  <g transform={`translate(${x} ${y})`} opacity={opacity}>
    <rect x={-size * (0.34 * children.length + 0.3)} y={-size * 0.72} width={size * (0.68 * children.length + 0.6)} height={size * 1.44} rx={size * 0.4} fill={fill} stroke={color} strokeWidth={size * 0.07} />
    <text y={size * 0.36} textAnchor="middle" fontSize={size} fontWeight={900} letterSpacing={size * 0.06} fill={color}>{children}</text>
  </g>
);

const Three = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const line = (k: number) => ramp(frame, t('a1', 0.4) + k * 14, 16);
  return (
    <>
      <Overlay>
        {HEX.map((w, k) => {
          const [a, b] = [spot(k), spot(k + 1)];
          const next = HEX[(k + 1) % 6];
          const p = line(k);
          return <line key={k} x1={a.x} y1={a.y} x2={mix(a.x, b.x, p)} y2={mix(a.y, b.y, p)} stroke={SWAP[swapAt(w, next) * 2]} strokeWidth={p > 0 ? 12 : 0} />;
        })}
        {HEX.map((w, k) => {
          const from = {x: 226 + k * 140, y: 440};
          const go = ramp(frame, t('a1', 0.16) + k * 3, 30);
          return <Label key={k} x={mix(from.x, spot(k).x, go)} y={mix(from.y, spot(k).y, go)} size={52} opacity={ramp(frame, 4 + k * 4, 12)}>{w.join('')}</Label>;
        })}
      </Overlay>
      <Panel title="並べ替えがつくる">
        <Step at={10} top={186} size={72} style={{fontWeight: 900, color: COLORS.yellow}}>多面体</Step>
        <Step at={t('a1', 0.1)} top={350} size={46}>1, 2, 3 → {permutations(3).length} 通り</Step>
        <Step at={t('a1', 0.45)} top={424} size={44}><span style={{color: SWAP[0]}}>左の 2 つ</span>を入れ替える</Step>
        <Step at={t('a1', 0.55)} top={490} size={44}><span style={{color: SWAP[2]}}>右の 2 つ</span>を入れ替える</Step>
        <Box at={t('a2', 0.4)} top={620} size={52}>4 つの数なら？</Box>
      </Panel>
    </>
  );
};

/** 1234 を下、4321 を上に向ける */
const TOP = unit(PERMUTOHEDRON.vertices[indexOfWord([4, 3, 2, 1])]);
const SIDE = unit(cross(TOP, [0.3, 1, 0.2]));
const UPRIGHT = facing(SIDE, TOP, cross(SIDE, TOP));
const poseAt = (angle: number, scale = 0.74, tilt = 0.12): Pose => ({turn: euler(tilt, angle).multiply(UPRIGHT), scale, position: [0, 0.02, 0]});
/** 手前の頂点ほどはっきり見せる札 */
const Words = ({pose, size = 27, opacity = 1, on = () => false}: {pose: Pose; size?: number; opacity?: number; on?: (i: number) => boolean}) => {
  const at = PERMUTOHEDRON.vertices.map((v) => project(v.map((x) => x * 1.1) as unknown as Vec3, pose));
  const depth = at.map((p) => p.depth);
  const [near, far] = [Math.min(...depth), Math.max(...depth)];
  const order = at.map((_, i) => i).sort((a, b) => depth[b] - depth[a]);
  return (
    <Overlay>
      {order.map((i) => {
        const front = 1 - (depth[i] - near) / (far - near);
        return <Label key={i} x={at[i].x} y={at[i].y} size={size * mix(0.85, 1.12, front)} opacity={opacity * (on(i) ? 1 : mix(0.16, 1, Math.min(1, front * 1.5)))} color={on(i) ? COLORS.yellow : COLORS.text}>{WORDS[i].join('')}</Label>;
      })}
    </Overlay>
  );
};

const EXAMPLE: Word = [3, 1, 4, 2];
const Four = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const form = ramp(frame, t('b2', 0.5), 40);
  const shown = (i: number) => ramp(frame, t('b1', 0.1) + i * 3, 14);
  const pose = poseAt(frame / 110);
  const mark = indexOfWord(EXAMPLE);
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          {form > 0.01 ? PERMUTOHEDRON.faces.map((f, i) => <Sheet key={i} points={pointsOf(PERMUTOHEDRON, i)} color={f.length === 4 ? COLORS.orange : COLORS.blue} opacity={0.32 * form} />) : null}
          <Bars segments={segmentsOf(PERMUTOHEDRON)} radius={0.028 * form} />
          <Dots points={PERMUTOHEDRON.vertices} radius={PERMUTOHEDRON.vertices.map((_, i) => 0.075 * shown(i))} />
        </Posed>
      </Stage>
      <Words pose={pose} opacity={ramp(frame, t('b1', 0.4), 20)} on={(i) => i === mark && form < 0.5} />
      <Panel title="4 つの数の並べ替え">
        <Step at={t('b1', 0.05)} top={214} size={46}>4 × 3 × 2 × 1 = 24 通り</Step>
        <Step at={t('b1', 0.45)} top={308} size={44}>例：<span style={{color: COLORS.yellow}}>3142</span></Step>
        <Step at={t('b1', 0.6)} top={376} size={38} style={{fontWeight: 500}}>1 は 2 番目、2 は 4 番目、…</Step>
        <Step at={t('b1', 0.75)} top={438} size={44}>→ 座標 (2, 4, 1, 3)</Step>
        <Step at={t('b2', 0.05)} top={540} size={44}>和は、いつも 10</Step>
        <Box at={t('b2', 0.55)} top={640} height={150} size={48}>24 個の点が、<br />切頂八面体になる</Box>
      </Panel>
    </>
  );
};

/** 頂点の集まりを正面に向ける角度 */
const aimAt = (points: readonly Vec3[]) => {
  const c = points.reduce<Vec3>((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]);
  const [x, z] = [SIDE, cross(SIDE, TOP)].map((u) => c[0] * u[0] + c[1] * u[1] + c[2] * u[2]);
  return -Math.atan2(x, z);
};

const EDGE_KIND = PERMUTOHEDRON.edges.map(([a, b]) => swapAt(WORDS[a], WORDS[b]));
const faceWith = (words: string[]) => PERMUTOHEDRON.faces.findIndex((f) => f.length === words.length && f.every((v) => words.includes(WORDS[v].join(''))));
/** 先頭が 2 の並び 6 つ（後ろの 3 つが並べ替わる）と、前後の 2 組が別々に入れ替わる 4 つ */
const HEXAGON = faceWith(WORDS.filter((w) => w[0] === 2).map((w) => w.join('')));
const SQUARE = faceWith(['1324', '3124', '1342', '3142']);
const Edges = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const six = ramp(frame, t('c2', 0.04), 20) * (1 - ramp(frame, t('c2', 0.5), 20));
  const four = ramp(frame, t('c2', 0.55), 20);
  const paint = (k: number) => ramp(frame, t('c1', 0.15) + k * 14, 18);
  // 見せたい面を正面に回す
  const aim = (f: number) => aimAt(pointsOf(PERMUTOHEDRON, f));
  const [a, b] = [aim(HEXAGON), aim(SQUARE)];
  const angle = mix(mix(a - 1.4, a + 0.25, ramp(frame, 0, t('c2', 0.05))), b + 0.2 + Math.round((a - b) / (2 * Math.PI)) * 2 * Math.PI, ramp(frame, t('c2', 0.48), 50));
  const pose = poseAt(angle + 0.08 * Math.sin(frame / 50));
  const on = (i: number) => (six > 0.4 && PERMUTOHEDRON.faces[HEXAGON].includes(i)) || (four > 0.4 && PERMUTOHEDRON.faces[SQUARE].includes(i));
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          {PERMUTOHEDRON.faces.map((_, i) => <Sheet key={i} points={pointsOf(PERMUTOHEDRON, i)} color={i === HEXAGON ? COLORS.yellow : i === SQUARE ? COLORS.orange : COLORS.blue} opacity={i === HEXAGON ? 0.14 + 0.45 * six : i === SQUARE ? 0.14 + 0.5 * four : 0.14} />)}
          {[0, 1, 2].map((k) => {
            const own = segmentsOf(PERMUTOHEDRON).filter((_, i) => EDGE_KIND[i] === k);
            return <group key={k}><Bars segments={own} radius={0.026} /><Bars segments={own} radius={0.045 * paint(k)} color={SWAP[k]} glow={0.2} /></group>;
          })}
        </Posed>
      </Stage>
      <Words pose={pose} on={on} />
      <Panel title="辺 = 入れ替え 1 回">
        {['左の 2 つ', '中の 2 つ', '右の 2 つ'].map((s, k) => (
          <Step key={s} at={t('c1', 0.15) + k * 14} top={214 + k * 66} size={44}><span style={{color: SWAP[k]}}>━━ {s}</span>：12 本</Step>
        ))}
        <Step at={t('c2', 0.04)} top={466} size={44}>六角形：続いた 3 つの並べ替え</Step>
        <Step at={t('c2', 0.2)} top={530} size={38} style={{fontWeight: 500, color: COLORS.muted}}>2134 … 2431（先頭の 2 は動かない）</Step>
        <Step at={t('c2', 0.55)} top={636} size={44}>四角形：離れた 2 組の入れ替え</Step>
        <Step at={t('c2', 0.7)} top={700} size={38} style={{fontWeight: 500, color: COLORS.muted}}>(1, 3) と (2, 4) は、どちらが先でも同じ</Step>
      </Panel>
    </>
  );
};

const PATH = bubble([4, 3, 2, 1]);
const ROUTE = PATH.map(indexOfWord);
const ROUTE_ANGLE = aimAt(ROUTE.map((i) => PERMUTOHEDRON.vertices[i]));
const Sort = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const from = t('d2', 0.24);
  const slot = (t('d2') + 345 - from) / 6;
  const raw = Math.max(0, Math.min(5.999, (frame - from) / slot));
  const step = Math.floor(raw);
  const p = ramp(raw - step, 0, 0.6);
  const points = ROUTE.map((i) => PERMUTOHEDRON.vertices[i]);
  const here = mixVec(points[step], points[step + 1], p);
  const done = frame < from ? 0 : step + (p >= 0.99 ? 1 : 0);
  const pose = poseAt(ROUTE_ANGLE + 0.45 * Math.sin((frame - 330) / 130), 0.74, 0.1);
  const on = ramp(frame, t('d1', 0.6), 16);
  const word = PATH[done];
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          {PERMUTOHEDRON.faces.map((_, i) => <Sheet key={i} points={pointsOf(PERMUTOHEDRON, i)} color={COLORS.blue} opacity={0.13} />)}
          <Bars segments={segmentsOf(PERMUTOHEDRON)} radius={0.022} />
          <Bars segments={[...points.slice(0, step).map((q, i) => [q, points[i + 1]] as const), [points[step], here]]} radius={0.06} color={COLORS.yellow} glow={0.4} />
          <Dots points={[here]} radius={0.15 * on} color={COLORS.yellow} glow={0.5} />
        </Posed>
      </Stage>
      <Words pose={pose} on={(i) => on > 0.5 && ROUTE.slice(0, done + 1).includes(i)} />
      <Panel title="並べ直す = 辺をたどる">
        <div style={{position: 'absolute', top: 230, width: 672, display: 'flex', gap: 22, justifyContent: 'center', opacity: on}}>
          {word.map((n, i) => <div key={i} style={{width: 116, height: 116, borderRadius: 20, border: `4px solid ${COLORS.yellow}`, fontSize: 76, fontWeight: 900, lineHeight: '108px', textAlign: 'center', backgroundColor: 'rgba(250, 204, 21, 0.1)', boxSizing: 'border-box'}}>{n}</div>)}
        </div>
        <Step at={t('d2', 0.1)} top={392} size={46} style={{textAlign: 'center'}}>入れ替え <span style={{color: COLORS.yellow, fontSize: 60}}>{done}</span> 回</Step>
        <Step at={t('d3', 0.05)} top={520} size={44}>必要な回数</Step>
        <Box at={t('d3', 0.2)} top={596} height={150} size={48}>= 大小が逆の組の数<br />（転倒数、最大 6）</Box>
        <Step at={t('d3', 0.6)} top={776} size={36} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>バブルソートの交換回数と同じ</Step>
      </Panel>
    </>
  );
};

const LEVEL = WORDS.map(inversions);
const ROW = WORDS.map((_, i) => {
  const same = WORDS.flatMap((_w, k) => (LEVEL[k] === LEVEL[i] ? [k] : []));
  // 交わりが減るように、もとの立体での左右の順に並べる
  const x = (k: number) => project(PERMUTOHEDRON.vertices[k], poseAt(0.4)).x;
  same.sort((a, b) => x(a) - x(b));
  return {x: 520 + (same.indexOf(i) - (same.length - 1) / 2) * 150, y: 850 - LEVEL[i] * 126};
});
const Levels = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const p = ramp(frame, t('e1', 0.03), 50);
  const pose = poseAt(0.4);
  const at = PERMUTOHEDRON.vertices.map((v, i) => {
    const q = project(v, pose);
    return {x: mix(q.x, ROW[i].x, p), y: mix(q.y, ROW[i].y, p)};
  });
  return (
    <>
      <Overlay>
        {PERMUTOHEDRON.edges.map(([a, b], i) => <line key={i} x1={at[a].x} y1={at[a].y} x2={at[b].x} y2={at[b].y} stroke={SWAP[EDGE_KIND[i]]} strokeWidth={5} opacity={0.75} />)}
        {at.map(({x, y}, i) => <Label key={i} x={x} y={y} size={30}>{WORDS[i].join('')}</Label>)}
        {[1, 3, 5, 6, 5, 3, 1].map((n, k) => (
          <text key={k} x={1078} y={862 - k * 126} textAnchor="middle" fontSize={44} fontWeight={900} fill={COLORS.yellow} opacity={ramp(frame, t('e1', 0.22) + k * 16, 12)}>{n}</text>
        ))}
      </Overlay>
      <Panel title="回数ごとに並べる">
        <Step at={t('e1', 0.05)} top={224} size={44}>下から順に、0 回、1 回、…、6 回</Step>
        <Step at={t('e1', 0.5)} top={300} size={44}>1 + 3 + 5 + 6 + 5 + 3 + 1 = 24</Step>
        <Step at={t('e2', 0.02)} top={430} size={44}>n 個の数の並べ替え</Step>
        <Box at={t('e2', 0.2)} top={516} height={150} size={50}>n − 1 次元の<br />順列多面体</Box>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="permutohedron" timeline={TIMELINE} views={{three: Three, four: Four, edges: Edges, sort: Sort, levels: Levels}} />;
