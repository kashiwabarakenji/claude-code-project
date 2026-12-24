import {useCurrentFrame} from 'remotion';
import {adjacency, arrange, discArrangement, DISCS, FIVE, FOUR, graphOf, greedy, lineArrangement, LINES, paint, regions, SEVEN, SIX, THREE, zoneFace} from '../../geometry/circles';
import type {Arrangement} from '../../geometry/circles';
import type {Vec3} from '../../geometry/polyhedra';
import {arcs, Ball, Disk, Patch, Ring} from '../../narrated/globe';
import {Bars, Box, Caption, Dots, mix, Panel, ROSE, Sheet, Stage, Step} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp} from '../../narrated/parts';
import {euler, Overlay, Posed} from '../../narrated/space';
import type {Pose} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

/** 3 色と、足りないときの 4 色目 */
const INK = [ROSE, COLORS.yellow, COLORS.cyan, '#ffffff'];
const PLAIN = '#cbd5e1';
const [A3, A4, A5, A6, A7] = [THREE, FOUR, FIVE, SIX, SEVEN].map(arrange);
const colored = (a: Arrangement) => paint(graphOf(a))!;
const [C3, C4, C5, C6, C7] = [A3, A4, A5, A6, A7].map(colored);
const RINGS = ['#7dd3fc', '#a5b4fc', '#86efac', '#fdba74', '#f0abfc', '#fde68a', '#fca5a5'];

/** 色ごとに分けた頂点。shown は塗れた度合い（0〜1） */
const Beads = ({a, color, size, shown = () => 1, plain = 1}: {a: Pick<Arrangement, 'vertices'>; color: readonly number[]; size: number; shown?: (v: number) => number; plain?: number}) => (
  <>
    <Dots points={a.vertices.map((v) => v.at)} radius={a.vertices.map((_, v) => size * 0.62 * plain * (1 - shown(v)))} color={PLAIN} />
    {[0, 1, 2].map((c) => {
      const own = a.vertices.flatMap((_, v) => (color[v] === c ? [v] : []));
      return <Dots key={c} points={own.map((v) => a.vertices[v].at)} radius={own.map((v) => size * shown(v))} color={INK[c]} glow={0.25} />;
    })}
  </>
);
const Dot = ({c}: {c: number}) => <span style={{display: 'inline-block', width: '0.62em', height: '0.62em', borderRadius: '50%', backgroundColor: INK[c], margin: '0 0.1em'}} />;
const spin = (frame: number, scale: number, position: Vec3 = [0, 0, 0], tilt = 0.32): Pose => ({turn: euler(tilt, frame / 130), scale, position});

const Arrange = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const pose = spin(frame, 1.62, [0, -0.08, 0]);
  const cut = ramp(frame, t('a1', 0.05), 24) * (1 - ramp(frame, t('a2'), 24));
  const start = (i: number) => (i === 0 ? t('a1', 0.4) : t('a2', 0.05) + (i - 1) * 24);
  const pop = ramp(frame, t('a3', 0.02), 24);
  const arc = ramp(frame, t('a3', 0.25), 24);
  const picked = A5.edges[3];
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Ball />
          <Disk normal={FIVE[0]} color={COLORS.yellow} opacity={0.32 * cut} radius={1.15} />
          {FIVE.map((n, i) => <Ring key={i} normal={n} color={RINGS[i]} radius={0.012} progress={ramp(frame, start(i), i === 0 ? 40 : 30)} glow={0.15} />)}
          <Dots points={A5.vertices.map((v) => v.at)} radius={0.045 * pop} color={PLAIN} glow={0.2} />
          <Bars segments={arcs({...A5, edges: [picked]})} radius={0.026 * arc} color={COLORS.yellow} glow={0.4} />
          <Dots points={picked.ends.map((v) => A5.vertices[v].at)} radius={0.064 * arc} color={COLORS.yellow} glow={0.4} />
        </Posed>
      </Stage>
      <Panel title="大円のグラフは">
        <Step at={10} top={186} size={72} style={{fontWeight: 900, color: COLORS.yellow}}>3 色で塗れるか</Step>
        <Step at={t('a1', 0.3)} top={336} size={42}>中心を通る平面 → <span style={{color: COLORS.yellow}}>大円</span></Step>
        <Step at={t('a2', 0.4)} top={410} size={42}>どの 3 本も 1 点で交わらない</Step>
        <Step at={t('a3', 0.02)} top={520} size={46}>交点 → 頂点</Step>
        <Step at={t('a3', 0.25)} top={594} size={46}>間の弧 → 辺</Step>
        <Box at={t('a3', 0.6)} top={706} height={150} size={42}>大円 5 本：頂点 20、辺 40<br />どの頂点にも辺が 4 本</Box>
      </Panel>
    </>
  );
};

const Question = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const flat = ramp(frame, t('b1', 0.12), 50);
  const leave = ramp(frame, t('b3', 0.02), 14);
  const swap = ramp(frame, t('b3', 0.02) + 12, 24);
  const paintIn = (v: number, count: number) => ramp(frame, t('b2', 0.3) + (v / count) * 40, 14);
  const wave = (v: number) => ramp(frame, t('b3', 0.12) + v * 2, 14);
  const pair = [{a: A3, c: C3, x: -1.36, name: '3 本'}, {a: A4, c: C4, x: 1.32, name: '4 本'}];
  return (
    <>
      <Stage>
        {pair.map(({a, c, x}, k) => {
          const scale = 0.98 * (1 - leave);
          return scale < 0.02 ? null : (
            <Posed key={k} pose={{turn: euler(0.38, 0.45 + frame / 130), scale, position: [x, 0.12, 0]}}>
              <Ball opacity={0.72 * (1 - 0.88 * flat)} />
              <Bars segments={arcs(a, flat)} radius={0.02} color="#7dd3fc" />
              <Beads a={a} color={c} size={0.105} shown={(v) => paintIn(v, a.vertices.length)} />
            </Posed>
          );
        })}
        {swap > 0.02 ? (
          <Posed pose={spin(frame, 1.62 * swap, [0, 0.02, 0])}>
            <Ball />
            {SEVEN.map((n, i) => <Ring key={i} normal={n} color="#7dd3fc" radius={0.01} />)}
            <Beads a={A7} color={C7} size={0.062} shown={wave} />
          </Posed>
        ) : null}
      </Stage>
      <Overlay>
        {pair.map(({name, x}) => (
          <text key={name} x={576 + x * 205} y={790} textAnchor="middle" fontSize={46} fontWeight={900} fill={COLORS.text} opacity={ramp(frame, 8, 16) * (1 - leave)}>{name}</text>
        ))}
      </Overlay>
      <Caption opacity={swap}>大円 7 本、交点 42 個</Caption>
      <Panel title="3 色の予想">
        <Step at={t('b1', 0.12)} top={214} size={44}>3 本 = 正八面体</Step>
        <Step at={t('b1', 0.5)} top={284} size={44}>4 本 = 立方八面体</Step>
        <Step at={t('b2', 0.05)} top={392} size={44}>隣どうしは、違う色に</Step>
        <Step at={t('b2', 0.65)} top={462} size={44}>→ <Dot c={0} /><Dot c={1} /><Dot c={2} /> 3 色で塗れる</Step>
        <Box at={t('b3', 0.2)} top={590} height={150} size={46}>どんな大円の配置も<br />3 色で塗れる（予想）</Box>
        <Step at={t('b3', 0.62)} top={766} size={33} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>フェルスナー、ウルタド、<br />ノイ、ストレイヌ（2000）</Step>
      </Panel>
    </>
  );
};

const F5 = regions(A5);
const TRIANGLES = F5.filter((f) => f.length === 3);
const Bounds = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const all = ramp(frame, t('c1', 0.4), 24);
  const ink = ramp(frame, t('c2', 0.5), 30);
  const pose = spin(frame + 40, 1.62, [0, 0.02, 0]);
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Ball />
          {TRIANGLES.map((f, i) => <Patch key={i} points={f.map((v) => A5.vertices[v].at)} color={COLORS.orange} opacity={0.62 * all * (1 - 0.6 * ink)} />)}
          {FIVE.map((n, i) => <Ring key={i} normal={n} color="#7dd3fc" radius={0.012} />)}
          <Beads a={A5} color={C5} size={0.072} shown={() => ink} />
        </Posed>
      </Stage>
      <Caption opacity={all}>三角形の面 {TRIANGLES.length} 枚</Caption>
      <Panel title="何色あればよいか">
        <Step at={t('c1', 0.02)} top={224} size={52}>2 色 … <span style={{color: ROSE}}>足りない</span></Step>
        <Step at={t('c1', 0.3)} top={304} size={38} style={{fontWeight: 500, color: COLORS.muted}}>三角形の 3 頂点には 3 色いる</Step>
        <Step at={t('c1', 0.3)} top={358} size={38} style={{fontWeight: 500, color: COLORS.muted}}>オイラーの定理 → 三角形は 8 枚以上</Step>
        <Step at={t('c2', 0.02)} top={466} size={52}>4 色 … <span style={{color: COLORS.cyan}}>必ず足りる</span></Step>
        <Step at={t('c2', 0.15)} top={546} size={38} style={{fontWeight: 500, color: COLORS.muted}}>平面グラフの 4 色定理</Step>
        <Box at={t('c2', 0.62)} top={668} size={56}>3 色 … ？</Box>
      </Panel>
    </>
  );
};

const ZONES = A5.vertices.map((_, v) => zoneFace(A5, v));
const reach = Math.max(...ZONES.flat().map((p) => Math.hypot(...p)));
const Zone = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const turn = euler(0.3, 0.4 + frame / 150);
  const sticks = ramp(frame, t('d1', 0.2), 30);
  const grow = ramp(frame, t('d1', 0.55), 40);
  const order = ramp(frame, t('d2', 0.02), 10);
  const begin = t('d2', 0.02);
  const step = Math.max(1, (t('d2', 0.95) - begin) / 20);
  const shown = (v: number) => ramp(frame, begin + v * step, 10) * order;
  const scale = 1.2 / reach;
  return (
    <>
      <Stage>
        <Posed pose={{turn, scale: 0.98, position: [-1.36, 0.12, 0]}}>
          <Ball opacity={0.6} />
          {FIVE.map((n, i) => <Ring key={i} normal={n} color={RINGS[i]} radius={0.016} glow={0.1} />)}
          {A5.normals.map((n, i) => <Bars key={i} segments={[[n.map((x) => -x * 1.2 * sticks) as unknown as Vec3, n.map((x) => x * 1.2 * sticks) as unknown as Vec3]]} radius={0.024 * sticks} color={RINGS[i]} glow={0.3} />)}
          <Beads a={A5} color={C5} size={0.092} shown={shown} />
        </Posed>
        <Posed pose={{turn, scale: scale * grow, position: [1.4, 0.12, 0]}}>
          {grow > 0.02 ? ZONES.map((f, v) => (
            <group key={v}>
              <Sheet points={f} color={shown(v) > 0.5 ? INK[C5[v]] : COLORS.blue} opacity={mix(0.4, 0.86, shown(v))} />
              <Bars segments={f.map((p, i) => [p, f[(i + 1) % 4]] as const)} radius={0.014 / scale} color={COLORS.text} />
            </group>
          )) : null}
        </Posed>
      </Stage>
      <Overlay>
        <text x={284} y={800} textAnchor="middle" fontSize={42} fontWeight={900} fill={COLORS.text}>大円の配置</text>
        <text x={868} y={800} textAnchor="middle" fontSize={42} fontWeight={900} fill={COLORS.text} opacity={grow}>ゾーン多面体</text>
      </Overlay>
      <Panel title="多面体で言いかえる">
        <Step at={t('d1', 0.2)} top={224} size={44}>大円 → 垂直な線分</Step>
        <Step at={t('d1', 0.55)} top={298} size={44}>足し合わせる → <span style={{color: COLORS.yellow}}>ゾーン多面体</span></Step>
        <Step at={t('d1', 0.75)} top={372} size={36} style={{fontWeight: 500, color: COLORS.muted}}>面はすべて平行四辺形</Step>
        <Step at={t('d2', 0.05)} top={474} size={44}>交点 ↔ 面、弧 ↔ 辺</Step>
        <Box at={t('d2', 0.6)} top={590} height={150} size={46}>頂点を 3 色で塗る<br />= 面を 3 色で塗る</Box>
        <Step at={t('d2', 0.7)} top={768} size={33} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>面の問題は、ワゴンが提起</Step>
      </Panel>
    </>
  );
};

const FLAT = lineArrangement(LINES);
const FLAT_NEXT = adjacency(FLAT);
const FLAT_COLOR = greedy(FLAT, FLAT.vertices.map((_, i) => i)).color;
const X = (x: number) => 576 + x * 215;
const Y = (y: number) => 440 - y * 190;
const Why = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const [from, to] = [FLAT.vertices[0].x - 0.35, FLAT.vertices[FLAT.count - 1].x + 0.35];
  const p = Math.max(0, Math.min(1, (frame - t('e1', 0.28)) / (t('e1', 0.97) - t('e1', 0.28))));
  const x = mix(from, to, p);
  const now = FLAT.vertices.reduce((k, v, i) => (v.x <= x ? i : k), -1);
  const on = ramp(frame, t('e1', 0.24), 14) * (1 - ramp(frame, t('e1', 0.98), 16));
  return (
    <>
      <Overlay>
        <defs><clipPath id="flat"><rect x={40} y={40} width={1072} height={800} /></clipPath></defs>
        <g clipPath="url(#flat)">
          {LINES.map((l, i) => <line key={i} x1={X(-4)} y1={Y(-4 * l.slope + l.height)} x2={X(4)} y2={Y(4 * l.slope + l.height)} stroke="#7dd3fc" strokeWidth={5} />)}
          <rect x={40} y={40} width={Math.max(0, X(x) - 40)} height={800} fill={COLORS.yellow} opacity={0.06 * on} />
          <line x1={X(x)} x2={X(x)} y1={40} y2={840} stroke={COLORS.yellow} strokeWidth={5} opacity={0.8 * on} />
          {now >= 0 && on > 0.5 ? FLAT_NEXT[now].filter((w) => w < now).map((w) => (
            <line key={w} x1={X(FLAT.vertices[now].x)} y1={Y(FLAT.vertices[now].y)} x2={X(FLAT.vertices[w].x)} y2={Y(FLAT.vertices[w].y)} stroke="#fff" strokeWidth={11} />
          )) : null}
          {FLAT.vertices.map((v, i) => <circle key={i} cx={X(v.x)} cy={Y(v.y)} r={i <= now ? 21 : 11} fill={i <= now ? INK[FLAT_COLOR[i]] : PLAIN} stroke={COLORS.bg} strokeWidth={4} />)}
        </g>
      </Overlay>
      <Panel title="平面の直線なら">
        <Step at={t('e1', 0.25)} top={224} size={48}>左から順に塗る</Step>
        <Step at={t('e1', 0.42)} top={304} size={44}>先に塗った隣は、多くて 2 つ</Step>
        <Step at={t('e1', 0.5)} top={374} size={36} style={{fontWeight: 500, color: COLORS.muted}}>1 本の直線に、左隣は 1 つだけ</Step>
        <Box at={t('e1', 0.75)} top={500} size={52}>必ず 3 色で足りる</Box>
      </Panel>
    </>
  );
};

const ORDER = A7.vertices.map((_, i) => i).sort((i, j) => A7.vertices[j].at[1] - A7.vertices[i].at[1]);
const TRY = greedy(graphOf(A7), ORDER);
const JAM = TRY.stuck!;
const Stuck = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const count = ORDER.indexOf(JAM);
  const [from, to] = [t('e2', 0.32), t('e2', 0.74)];
  const rank = (v: number) => ORDER.indexOf(v);
  const redo = ramp(frame, t('e3', 0.08), 24);
  const shown = (v: number) => (rank(v) < count ? ramp(frame, from + ((to - from) * rank(v)) / count, 8) : 0);
  const jam = ramp(frame, to + 4, 14) * (1 - redo);
  const facing = -Math.atan2(A7.vertices[JAM].at[0], A7.vertices[JAM].at[2]);
  const turn = euler(mix(0.35, -0.42, ramp(frame, from, to - from)), facing - 1.5 * (1 - ramp(frame, 0, to)) + 0.35 * ramp(frame, t('e3', 0.1), 200));
  return (
    <>
      <Stage>
        <Posed pose={{turn, scale: 1.62, position: [0, 0.02, 0]}}>
          <Ball />
          {SEVEN.map((n, i) => <Ring key={i} normal={n} color="#7dd3fc" radius={0.01} />)}
          <Bars segments={arcs({...A7, edges: A7.edges.filter((e) => e.ends.includes(JAM) && e.ends.some((v) => v !== JAM && rank(v) < count))})} radius={0.022 * jam} color="#ffffff" glow={0.3} />
          {redo < 1 ? <Beads a={A7} color={TRY.color} size={0.066 * (1 - redo)} shown={shown} /> : null}
          {redo > 0 ? <Beads a={A7} color={C7} size={0.066 * redo} /> : null}
          <Dots points={[A7.vertices[JAM].at]} radius={0.085 * jam * (1 + 0.14 * Math.sin(frame / 4))} color="#ffffff" glow={0.7} />
        </Posed>
      </Stage>
      <Caption opacity={jam} color={ROSE}>白い頂点に使える色がない</Caption>
      <Panel title="球面では">
        <Step at={t('e2', 0.05)} top={224} size={48}>端がなく、ぐるりとつながる</Step>
        <Step at={to} top={312} size={44}>隣に <Dot c={0} /><Dot c={1} /><Dot c={2} /> → 行き詰まり</Step>
        <Step at={t('e3', 0.05)} top={440} size={44}>この配置は、塗り直せば 3 色</Step>
        <Box at={t('e3', 0.5)} top={556} height={150} size={48}>いつでも塗り直せる？<br />→ 分かっていない</Box>
      </Panel>
    </>
  );
};

const ROUND = discArrangement(DISCS);
/** 1 点だけを 4 色目にして、残りを 3 色で塗る */
const FOURTH = (() => {
  for (let v = 0; v < ROUND.count; v++) {
    const color = paint({count: ROUND.count, edges: ROUND.edges.filter((e) => !e.includes(v))});
    if (color) return {v, color};
  }
  throw new Error('1 点を除いても 3 色で塗れません');
})();
const Discs = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const k = 172;
  const [cx, cy] = [580, 548];
  const fill = (v: number) => ramp(frame, t('f1', 0.42) + v * 2, 10);
  const last = ramp(frame, t('f1', 0.78), 16);
  return (
    <>
      <Overlay>
        {DISCS.map((d, i) => (
          <circle key={i} cx={cx + d.x * k} cy={cy - d.y * k} r={d.r * k} fill="none" stroke={RINGS[i]} strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ramp(frame, i * 14 - 10, 26)} transform={`rotate(-90 ${cx + d.x * k} ${cy - d.y * k})`} />
        ))}
        {ROUND.vertices.map((p, v) => {
          const special = v === FOURTH.v;
          const s = special ? last : fill(v);
          return (
            <g key={v} transform={`translate(${cx + p.x * k} ${cy - p.y * k})`} opacity={ramp(frame, t('f1', 0.36), 12)}>
              <circle r={mix(9, special ? 27 : 19, s)} fill={s > 0.05 ? (special ? '#fff' : INK[FOURTH.color[v]]) : PLAIN} stroke={COLORS.bg} strokeWidth={4} />
              {special ? <text y={11} textAnchor="middle" fontSize={32} fontWeight={900} fill={COLORS.bg} opacity={last}>4</text> : null}
            </g>
          );
        })}
      </Overlay>
      <Panel title="大円でなければ">
        <Step at={t('f1', 0.3)} top={224} size={46}>普通の円 5 つ、交点 20 個</Step>
        <Step at={t('f1', 0.5)} top={298} size={44}>どう塗っても、3 色では無理</Step>
        <Box at={t('f1', 0.72)} top={426} size={52} color={ROSE}>4 色が必要</Box>
        <Step at={t('f1', 0.8)} top={586} size={36} style={{fontWeight: 500, color: COLORS.muted}}>同じ種類の例はケスター（1984 年頃）</Step>
        <Step at={t('f1', 0.86)} top={650} size={40}>「大円」という条件は外せない</Step>
      </Panel>
    </>
  );
};

const Known = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const fade = ramp(frame, t('g2', 0.1), 24);
  const back = (v: number) => ramp(frame, t('g3', 0.3) + v * 3, 16);
  const shown = (v: number) => Math.max(1 - fade, back(v));
  const rows = [
    {at: t('g1', 0.05), top: 214, head: '大円 11 本まで', note: '計算機で確認（2002）', color: COLORS.cyan},
    {at: t('g1', 0.55), top: 350, head: '三角形が特に多い配置', note: '証明あり（2023）', color: COLORS.cyan},
    {at: t('g2', 0.15), top: 486, head: '一般の場合', note: '未解決', color: ROSE},
  ];
  return (
    <>
      <Stage>
        <Posed pose={spin(frame, 1.62, [0, 0.02, 0])}>
          <Ball />
          {SIX.map((n, i) => <Ring key={i} normal={n} color="#7dd3fc" radius={0.012} />)}
          <Beads a={A6} color={C6} size={0.075} shown={shown} />
        </Posed>
      </Stage>
      <Caption opacity={ramp(frame, 10, 16)}>大円 6 本、交点 30 個</Caption>
      <Panel title="分かっていること">
        {rows.map(({at, top, head, note, color}) => (
          <div key={head}>
            <Step at={at} top={top} size={46}>{head}</Step>
            <Step at={at + 6} top={top + 62} size={40} style={{color, paddingLeft: 40}}>{note}</Step>
          </div>
        ))}
        <Box at={t('g3', 0.3)} top={668} height={170} size={48}>大円のグラフは<br />いつも 3 色で塗れるか？</Box>
      </Panel>
    </>
  );
};
export const Video = () => <NarratedVideo id="greatcircles" timeline={TIMELINE} views={{arrange: Arrange, question: Question, bounds: Bounds, zone: Zone, why: Why, stuck: Stuck, discs: Discs, known: Known}} />;
