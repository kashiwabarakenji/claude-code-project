import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {
  bitsOf, colorOf, COLORINGS, ESSENTIAL, fixedBy, isThreefold, longestPath, neighbors, RHOMBIC, ROTATIONS, SAMPLES, sidesOfFaces, tour, turned, weight,
} from '../../geometry/combinatorics';
import type {Rotation} from '../../geometry/combinatorics';
import {circumradius, DODECAHEDRON} from '../../geometry/platonic';
import {CUBE, dot, faceCenter} from '../../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../../geometry/polyhedra';
import {Bars, Body, Box, Caption, Dots, EDGE, mix, Panel, pointsOf, ROSE, segmentsOf, Sheet, Stage, Step, VIOLET} from '../../narrated/kit';
import type {Segment} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {Frac, ramp} from '../../narrated/parts';
import {buildTimeline} from '../../narrated/timeline';
import {CANVAS_WIDTH, COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';
import {Binom, euler, Overlay, Posed, project, Tag} from '../../narrated/space';
import type {Pose} from '../../narrated/space';

export const TIMELINE = buildTimeline(narration, durations);

const DODECA = 1.85 / circumradius(DODECAHEDRON);
const add = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const loop = (points: readonly Vec3[]): Segment[] => points.map((p, i) => [p, points[(i + 1) % points.length]]);

const Intro = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const [v, e, f] = [0.17, 0.27, 0.34].map((at) => ramp(frame, t('a1', at), 12));
  const pose: Pose = {turn: euler(0.35, frame * 0.008), scale: DODECA};
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Body
            solid={DODECAHEDRON}
            face={() => ({color: COLORS.blue, opacity: 0.12 + 0.2 * f})}
            edge={(0.016 + 0.018 * e) / DODECA}
            edgeColor={e > 0.5 ? COLORS.text : '#64748b'}
            dot={(0.03 + 0.05 * v) / DODECA}
            dotColor={v > 0.5 ? COLORS.cyan : '#64748b'}
          />
        </Posed>
      </Stage>
      <Panel title="多面体で学ぶ">
        <Step at={10} top={190} size={84} style={{fontWeight: 900, color: COLORS.yellow, lineHeight: 1.25}}>組み合わせ論<br />入門</Step>
        <Step at={t('a2', 0.22)} top={498} size={48}><span style={{color: COLORS.cyan}}>数える</span></Step>
        <Step at={t('a2', 0.5)} top={582} size={48}><span style={{color: COLORS.orange}}>必ずある</span>と示す</Step>
        <Step at={t('a2', 0.72)} top={666} size={48}><span style={{color: ROSE}}>決してできない</span>と示す</Step>
      </Panel>
    </>
  );
};

const CENTERS = DODECAHEDRON.faces.map((_, i) => faceCenter(DODECAHEDRON, i));

const Double = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const apart = 0.42 * ramp(frame, t('b1', 0.38), 40) * (1 - ramp(frame, t('b2', 0.42), 44));
  const counted = Math.min(12, Math.max(0, Math.floor((frame - t('b1', 0.62)) / 5) + 1));
  const share = ramp(frame, t('b2', 0.08), 14) * (1 - ramp(frame, t('b2', 0.95), 14));
  const corners = ramp(frame, t('b3', 0.06), 16);
  // 手前に見える辺と、その両側の面
  const edge = 9;
  const [p, q] = DODECAHEDRON.edges[edge];
  const sides = DODECAHEDRON.faces.flatMap((f, i) => (f.includes(p) && f.includes(q) ? [i] : []));
  const facing = new THREE.Vector3(...add(CENTERS[sides[0]], CENTERS[sides[1]], 1)).normalize();
  const front = new THREE.Quaternion().setFromUnitVectors(facing, new THREE.Vector3(0, 0, 1));
  const pose: Pose = {turn: euler(0.22 + 0.06 * Math.sin(frame / 50), 0.42 * Math.sin(frame / 95)).multiply(front), scale: DODECA * 0.74};
  const k = 1 / pose.scale;
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          {DODECAHEDRON.faces.map((_, i) => {
            const c = CENTERS[i];
            const points = pointsOf(DODECAHEDRON, i).map((v) => add(v, c, apart));
            const on = i < counted && frame < t('b2');
            const shared = share > 0 && sides.includes(i);
            return (
              <group key={i}>
                <Sheet points={points} color={shared ? COLORS.orange : on ? COLORS.cyan : COLORS.blue} opacity={shared ? 0.22 + 0.33 * share : on ? 0.42 : 0.22} />
                <Bars segments={loop(points)} radius={0.024 * k} color={on ? COLORS.text : EDGE} />
              </group>
            );
          })}
          {sides.map((i) => (
            <Bars key={i} segments={[[add(DODECAHEDRON.vertices[p], CENTERS[i], apart), add(DODECAHEDRON.vertices[q], CENTERS[i], apart)]]} radius={0.055 * share * k} color={COLORS.yellow} />
          ))}
          <Dots points={DODECAHEDRON.vertices} radius={0.085 * corners * k} />
        </Posed>
      </Stage>
      <Panel title="① 2 通りに数える">
        <Step at={t('b1', 0.6)} top={218} size={44}>五角形 12 枚：5 × 12 = <span style={{color: COLORS.cyan}}>{counted * 5}</span></Step>
        <Step at={t('b2', 0.1)} top={312} size={44}>1 本の辺を <span style={{color: COLORS.orange}}>2 枚の面</span>が共有</Step>
        <Step at={t('b2', 0.72)} top={384} size={52}>辺：60 ÷ 2 = <span style={{color: COLORS.yellow}}>30 本</span></Step>
        <Step at={t('b3', 0.35)} top={478} size={52}>頂点：60 ÷ 3 = <span style={{color: COLORS.yellow}}>20 個</span></Step>
        <Box at={t('b3', 0.7)} top={630} size={58}>二重数え上げ</Box>
        <Step at={t('b3', 0.8)} top={782} size={34} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>面ごとの辺の数の合計 = 2 × 辺の数</Step>
      </Panel>
    </>
  );
};

const LAYER_COLORS = [COLORS.cyan, COLORS.orange, COLORS.yellow, VIOLET];
const STANDING = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 1, 1).normalize(), new THREE.Vector3(0, 1, 0));
const nameOf = (bits: string) => (bits === '000' ? '∅' : [...bits].map((b, i) => (b === '1' ? 'ABC'[i] : '')).join(''));

const Bijection = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const label = ramp(frame, t('c1', 0.2), 20);
  const read = frame >= t('c2', 0.42);
  const stand = ramp(frame, t('c3', 0.02), 56);
  const layered = ramp(frame, t('c3', 0.36), 20);
  const lying = euler(0.42, -0.5 + 0.12 * Math.sin(frame / 60));
  const upright = euler(0.16, 0.32 + 0.1 * Math.sin(frame / 60)).multiply(STANDING);
  const pose: Pose = {turn: lying.slerp(upright, stand), scale: mix(1.04, 1.0, stand)};
  const bits = CUBE.vertices.map(bitsOf);
  const color = (b: string) => (layered > 0.5 ? LAYER_COLORS[weight(b)] : COLORS.cyan);
  const placed = CUBE.vertices.map((v, i) => ({...project(v, pose), b: bits[i]})).sort((a, b) => b.depth - a.depth);
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Body solid={CUBE} face={() => ({color: COLORS.blue, opacity: 0.16})} dot={0.05} />
          {[1, 2].map((w) => (
            <Sheet key={w} points={CUBE.vertices.filter((_, i) => weight(bits[i]) === w)} color={LAYER_COLORS[w]} opacity={0.34 * layered} />
          ))}
        </Posed>
      </Stage>
      <Overlay>
        {placed.map(({x, y, b}) => (
          <Tag key={b} x={x} y={y} color={color(b)} opacity={label} size={36}>{read ? nameOf(b) : b}</Tag>
        ))}
      </Overlay>
      <Panel title="② 対応させる">
        <Step at={t('c1', 0.3)} top={218} size={48}>頂点 ⇔ 0 と 1 の 3 桁</Step>
        <Step at={t('c1', 0.62)} top={294} size={48}>2 × 2 × 2 = <span style={{color: COLORS.yellow}}>8 個</span></Step>
        <Step at={t('c2', 0.42)} top={392} size={48}>⇔ A, B, C からの選び方</Step>
        <Step at={t('c2', 0.75)} top={468} size={48} style={{color: COLORS.cyan}}>全単射（1 対 1 対応）</Step>
        <Step at={t('c3', 0.42)} top={580} size={56} style={{textAlign: 'center', fontWeight: 900}}>
          {[1, 3, 3, 1].map((n, i) => (
            <span key={i}>{i ? ' + ' : ''}<span style={{color: LAYER_COLORS[i]}}>{n}</span></span>
          ))}{' = 2³'}
        </Step>
        <Box at={t('c3', 0.75)} top={688} height={154} size={48}>
          <Binom n="n" k="0" />&nbsp;+&nbsp;<Binom n="n" k="1" />&nbsp;+ ⋯ +&nbsp;<Binom n="n" k="n" />&nbsp;= 2ⁿ
        </Box>
      </Panel>
    </>
  );
};

const PAINT = [COLORS.blue, ROSE];
const PaintedCube = ({coloring, pose, edge = 0.03}: {coloring: number; pose: Pose; edge?: number}) => (
  <Posed pose={pose}>
    {CUBE.faces.map((_, i) => (
      <Sheet key={i} points={pointsOf(CUBE, i)} color={PAINT[colorOf(coloring, i)]} opacity={0.8} />
    ))}
    <Bars segments={segmentsOf(CUBE)} radius={edge} color={COLORS.text} />
    <Dots points={CUBE.vertices} radius={edge * 1.4} color={COLORS.text} />
  </Posed>
);

const VIEW = euler(0.5, -0.55);
const KINDS: {kind: Rotation['kind']; name: string}[] = [
  {kind: 'identity', name: '回さない'},
  {kind: 'face90', name: '面の軸 90°'},
  {kind: 'face180', name: '面の軸 180°'},
  {kind: 'vertex', name: '頂点の軸 120°'},
  {kind: 'edge', name: '辺の軸 180°'},
];
const ROWS = KINDS.map(({kind, name}) => {
  const own = ROTATIONS.filter((r) => r.kind === kind);
  // 画面上で軸が長く、上向きに見えるものを代表にする
  const seen = ({axis}: Rotation) => {
    const v = new THREE.Vector3(...axis).normalize().applyQuaternion(VIEW);
    return v.y > 0 ? Math.hypot(v.x, v.y) : -1;
  };
  const best = [...own].sort((a, b) => seen(b) - seen(a))[0];
  const coloring = COLORINGS.find((c) => weight(c.toString(2)) === 2 && turned(c, best) === c) ?? COLORINGS.find((c) => weight(c.toString(2)) === 3 && turned(c, best) === c)!;
  return {name, count: own.length, fixed: fixedBy(best), rotation: best, coloring};
});
const TOTAL = ROWS.reduce((s, r) => s + r.count * r.fixed, 0);
/** 回して重なる 2 つの塗り方（上の面だけ、手前の面だけ） */
const [SAME_A, SAME_B] = [1 << 0, 1 << 1];

const Symmetry = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const pair = t('d1', 0.46);
  const table = t('d2', 0.06);
  const slot = 40;
  const row = Math.min(4, Math.floor((frame - table) / slot));
  const gallery = t('d2', 0.86);
  const listed = Math.floor(frame / 14);
  const tip = ramp(frame, t('d1', 0.66), 44);
  const current = ROWS[Math.max(0, row)];
  const spin = ramp(frame, table + row * slot + 6, 28);
  const own = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...current.rotation.axis).normalize(), (current.rotation.degrees * Math.PI * spin) / 180);
  const reach = 1.75 / Math.sqrt(dot(current.rotation.axis, current.rotation.axis));
  const mode = frame < pair ? 'list' : frame < table ? 'pair' : frame < gallery ? 'rotate' : 'gallery';
  return (
    <>
      <Stage key={mode} y={mode === 'gallery' ? 0 : -0.2}>
        {mode === 'list' ? (
          <PaintedCube coloring={(listed * 37 + 11) % 64} pose={{turn: euler(0.5, -0.55 + frame * 0.006), scale: 1.15}} />
        ) : mode === 'pair' ? (
          <>
            <PaintedCube coloring={SAME_A} pose={{turn: VIEW, scale: 0.68, position: [-1.22, 0.1, 0]}} />
            <PaintedCube coloring={SAME_B} pose={{turn: VIEW.clone().multiply(euler((-Math.PI / 2) * tip, 0)), scale: 0.68, position: [1.22, 0.1, 0]}} />
          </>
        ) : mode === 'rotate' ? (
          <>
            <PaintedCube coloring={current.coloring} pose={{turn: VIEW.clone().multiply(own), scale: 1.05}} />
            {row > 0 ? (
              <Posed pose={{turn: VIEW, scale: 1.05}}>
                <Bars segments={[[add([0, 0, 0], current.rotation.axis, -reach), add([0, 0, 0], current.rotation.axis, reach)]]} radius={0.03} color={COLORS.yellow} />
              </Posed>
            ) : null}
          </>
        ) : (
          ESSENTIAL.map((c, i) => {
            const p = ramp(frame, gallery + i * 4, 16);
            const position: Vec3 = [(i % 4 - (i < 8 ? 1.5 : 0.5)) * 1.16, 1.22 - Math.floor(i / 4) * 1.26, 0];
            return p === 0 ? null : <PaintedCube key={i} coloring={c} pose={{turn: euler(0.62 * Math.cos((frame - gallery) / 42), -0.55 + (frame - gallery) * 0.022), scale: 0.33 * p, position}} edge={0.045} />;
          })
        )}
      </Stage>
      {mode === 'pair' ? <Caption opacity={ramp(frame, t('d1', 0.8), 14)} color={COLORS.yellow}>回すと重なる → 同じ</Caption> : null}
      <Panel title="③ 対称性で数える">
        <Step at={t('d1', 0.3)} top={206} size={46}>2⁶ = <span style={{color: COLORS.yellow}}>64 通り</span></Step>
        <Step at={table - 6} top={290} size={28} style={{color: COLORS.muted, fontWeight: 500}}>
          <span style={{display: 'inline-block', width: 330}}>回転の種類</span>個数 × 変わらない塗り方
        </Step>
        {ROWS.map(({name, count, fixed}, i) => (
          <Step key={name} at={table + i * slot} top={334 + i * 58} size={40}>
            <span style={{color: i === row && mode === 'rotate' ? COLORS.yellow : COLORS.text}}>
              <span style={{display: 'inline-block', width: 330}}>{name}</span>
              <span style={{display: 'inline-block', width: 34, textAlign: 'right'}}>{count}</span> × {fixed}
            </span>
          </Step>
        ))}
        <Step at={t('d2', 0.8)} top={638} size={48}>
          平均：<Frac n={TOTAL} d="24" /> = <span style={{color: COLORS.yellow}}>{TOTAL / 24} 種類</span>
        </Step>
        <Box at={t('d3', 0.4)} top={770} height={116} size={50}>バーンサイドの補題</Box>
      </Panel>
    </>
  );
};

const SIDE_COLORS: Record<number, string> = {3: VIOLET, 4: COLORS.cyan, 5: COLORS.orange, 6: COLORS.yellow};
const MAIN = SAMPLES[2];
const SIDES = sidesOfFaces(MAIN);
const F = SIDES.length;
const BINS = Array.from({length: F - 3}, (_, i) => i + 3);
/** 辺の数の順に箱へ入れる */
const ORDER = SIDES.map((_, i) => i).sort((a, b) => SIDES[a] - SIDES[b] || a - b);
const HEX = SIDES.indexOf(6);
const TWIN = [5, 3, 4];

const Pigeon = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const move = ramp(frame, t('e2', 0) - 10, 36);
  const boxes = ramp(frame, t('e2', 0.72), 20);
  const drop = t('e3', 0.12);
  const example = Math.min(2, Math.max(0, Math.floor((frame - 6) / 66)));
  const early = frame < t('e2') - 10;
  const solid = early ? SAMPLES[example] : MAIN;
  const sides = sidesOfFaces(solid);
  const start = 6 + example * 66;
  const lit = ramp(frame, start + 22, 12);
  const colored = ramp(frame, t('e2', 0.7), 18);
  const focus = ramp(frame, t('e2', 0.12), 14) * (1 - ramp(frame, t('e2', 0.62), 14));
  const pose: Pose = {
    turn: euler(0.42, -0.45 + (early ? 0.3 * Math.sin(frame / 60) : 0.22 * Math.sin(frame / 60))),
    scale: early ? 1.06 * (0.9 + 0.1 * ramp(frame, start, 14)) : mix(1.06, 0.92, move),
    position: [0, early ? 0.14 : mix(0.14, 0.62, move), 0],
  };
  const twins = sides.flatMap((n, i) => (n === TWIN[example] ? [i] : [])).slice(0, 2);
  const touching = (i: number) => solid.faces[i].filter((v) => solid.faces[HEX].includes(v)).length === 2;
  const size = 150;
  const x0 = (CANVAS_WIDTH - size * BINS.length) / 2;
  const face = (i: number) => {
    if (early) return twins.includes(i) ? {color: lit > 0.3 ? COLORS.orange : COLORS.blue, opacity: 0.24 + 0.4 * lit} : {color: COLORS.blue, opacity: 0.24};
    if (focus > 0.02) return i === HEX ? {color: COLORS.yellow, opacity: 0.24 + 0.46 * focus} : {color: COLORS.blue, opacity: touching(i) ? 0.24 + 0.2 * focus : 0.16};
    return {color: colored > 0.3 ? SIDE_COLORS[sides[i]] : COLORS.blue, opacity: 0.24 + 0.24 * colored};
  };
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Body solid={solid} face={face} edge={0.026} dot={0.045} />
        </Posed>
      </Stage>
      <Overlay>
        {BINS.map((n, i) => {
          const inside = ORDER.filter((f) => SIDES[f] === n);
          const full = ramp(frame, drop + ORDER.length * 9 + 10, 14) * (inside.length > 1 ? 1 : 0);
          return (
            <g key={n} opacity={boxes} transform={`translate(${x0 + size * i} 0)`}>
              <path d={`M12 690 V868 H${size - 12} V690`} fill={full > 0.5 ? `${COLORS.yellow}22` : 'none'} stroke={full > 0.5 ? COLORS.yellow : '#94a3b8'} strokeWidth={5} strokeLinejoin="round" />
              <text x={size / 2} y={912} textAnchor="middle" fontSize={32} fontWeight={700} fill={COLORS.text}>{n} 本</text>
              {inside.map((f, level) => {
                const p = ramp(frame, drop + ORDER.indexOf(f) * 9, 16);
                return <rect key={f} x={28} y={mix(560, 828 - level * 34, p)} width={size - 56} height={28} rx={8} fill={SIDE_COLORS[n]} opacity={Math.min(1, p * 4)} />;
              })}
            </g>
          );
        })}
      </Overlay>
      {early ? <Caption opacity={lit} color={COLORS.orange}>{`どちらも、辺が ${TWIN[example]} 本`}</Caption> : null}
      <Panel title="④ 必ずあると示す">
        <Step at={t('e1', 0.35)} top={214} size={42}>どんな凸多面体にも、</Step>
        <Step at={t('e1', 0.35)} top={274} size={42}><span style={{color: COLORS.orange}}>辺の数が同じ面</span>がある</Step>
        <Step at={t('e2', 0.08)} top={380} size={44}>面は F 枚<span style={{color: COLORS.muted, fontSize: 34}}>（左の例は F = {F}）</span></Step>
        <Step at={t('e2', 0.35)} top={452} size={44}>隣り合う面は最大 F − 1 枚</Step>
        <Step at={t('e2', 0.72)} top={524} size={44}>辺の数：3, 4, …, F − 1</Step>
        <Step at={t('e3', 0.12)} top={596} size={44}>→ 箱は <span style={{color: COLORS.yellow}}>F − 3</span> 個だけ</Step>
        <Box at={t('e3', 0.8)} top={714} size={58}>鳩の巣原理</Box>
      </Panel>
    </>
  );
};

const TOUR = tour(DODECAHEDRON)!;
const WALK = longestPath(RHOMBIC);
const MISSED = RHOMBIC.vertices.findIndex((_, i) => !WALK.includes(i));
const RHOMBIC_SCALE = 0.86;

/** たどった道。done は通った辺の本数（小数は途中） */
const Trail = ({solid, path, done, radius, color}: {solid: Polyhedron; path: readonly number[]; done: number; radius: number; color: string}) => {
  const whole = Math.floor(done);
  const step = (i: number): Segment => [solid.vertices[path[i % path.length]], solid.vertices[path[(i + 1) % path.length]]];
  return (
    <>
      <Bars segments={Array.from({length: whole}, (_, i) => step(i))} radius={radius} color={color} />
      {done > whole ? <Bars segments={[step(whole)]} radius={radius} color={color} progress={done - whole} /> : null}
    </>
  );
};

const Tour = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const second = t('f2') - 8;
  const go = t('f1', 0.4);
  const done = 20 * Math.min(1, Math.max(0, (frame - go) / 130));
  const paint = ramp(frame, t('f2', 0.42), 18);
  const go2 = t('f3', 0.02);
  const done2 = 12 * Math.min(1, Math.max(0, (frame - go2) / 120));
  const missed = ramp(frame, go2 + 126, 14);
  const first = frame < second;
  const enter = ramp(frame, second, 18);
  const visited = (i: number) => frame >= go2 && WALK.indexOf(i) >= 0 && WALK.indexOf(i) <= done2 + 0.05;
  const k = 1 / DODECA;
  const groups = [
    {pick: isThreefold, color: COLORS.orange},
    {pick: (v: Vec3) => !isThreefold(v), color: COLORS.cyan},
  ];
  return (
    <>
      <Stage key={first ? 'dodeca' : 'rhombic'}>
        {first ? (
          <Posed pose={{turn: euler(0.4, 0.3 + frame * 0.005), scale: DODECA}}>
            <Body solid={DODECAHEDRON} face={() => ({color: COLORS.blue, opacity: 0.12})} edge={0.018 * k} dot={0.05 * k} edgeColor="#64748b" dotColor="#94a3b8" />
            <Trail solid={DODECAHEDRON} path={TOUR} done={done} radius={0.05 * k} color={COLORS.yellow} />
            <Dots points={TOUR.slice(0, Math.min(20, Math.floor(done) + (frame >= go ? 1 : 0))).map((i) => DODECAHEDRON.vertices[i])} radius={0.085 * k} color={COLORS.yellow} />
          </Posed>
        ) : (
          <Posed pose={{turn: euler(0.38, 0.5 + 0.35 * Math.sin((frame - second) / 75)), scale: RHOMBIC_SCALE * (0.9 + 0.1 * enter), position: [0, 0.16, 0]}}>
            <Body solid={RHOMBIC} face={() => ({color: COLORS.blue, opacity: 0.16})} edge={0.024} dot={0.05} edgeColor="#94a3b8" dotColor="#94a3b8" />
            {groups.map(({pick, color}) => (
              <Dots key={color} points={RHOMBIC.vertices.filter(pick)} radius={0.115 * paint} color={color} />
            ))}
            {frame >= go2 ? <Trail solid={RHOMBIC} path={WALK} done={done2} radius={0.055} color={COLORS.yellow} /> : null}
            <Dots points={RHOMBIC.vertices.filter((_, i) => visited(i) && isThreefold(RHOMBIC.vertices[i]))} radius={0.15} color={COLORS.orange} glow={0.3} />
            <Dots points={RHOMBIC.vertices.filter((_, i) => visited(i) && !isThreefold(RHOMBIC.vertices[i]))} radius={0.15} color={COLORS.cyan} glow={0.3} />
            <Dots points={[RHOMBIC.vertices[MISSED]]} radius={0.2 * missed} color={ROSE} glow={0.3} />
          </Posed>
        )}
      </Stage>
      {first ? <Caption opacity={ramp(frame, go + 132, 14)} color={COLORS.yellow}>20 個の頂点を 1 周</Caption> : (
        <Caption opacity={missed} color={ROSE}>1 個残り、出発点にも戻れない</Caption>
      )}
      <Panel title="⑤ できないと示す">
        <Step at={t('f1', 0.28)} top={214} size={42}>全部の頂点を 1 度ずつ通って 1 周</Step>
        <Step at={t('f1', 0.85)} top={284} size={42}>正十二面体：<span style={{color: COLORS.yellow}}>できる</span></Step>
        <Step at={t('f2', 0.1)} top={354} size={42}>菱形十二面体：{frame >= t('f3', 0.78) ? <span style={{color: ROSE}}>できない</span> : '？'}</Step>
        <Step at={t('f2', 0.45)} top={456} size={42}><span style={{color: COLORS.orange}}>● 3 本の辺が集まる頂点</span>：8 個</Step>
        <Step at={t('f2', 0.55)} top={522} size={42}><span style={{color: COLORS.cyan}}>● 4 本の辺が集まる頂点</span>：6 個</Step>
        <Step at={t('f3', 0.05)} top={604} size={42}>1 周すると、2 色は交互 → 同数</Step>
        <Box at={t('f3', 0.78)} top={712} size={58} color={ROSE}>8 ≠ 6 → 不可能</Box>
      </Panel>
    </>
  );
};

const CLIMB_TURN = euler(0.3, 0.4, 0.62);
const heightOf = (v: Vec3) => new THREE.Vector3(...v).applyQuaternion(CLIMB_TURN).y;
/** 一番低い頂点から、辺に沿って高いほうへ少しずつ上る道 */
const CLIMB = (() => {
  const next = neighbors(MAIN);
  const h = MAIN.vertices.map(heightOf);
  const path = [h.indexOf(Math.min(...h))];
  for (;;) {
    const here = path[path.length - 1];
    const up = next[here].filter((v) => h[v] > h[here] + 1e-9).sort((a, b) => h[a] - h[b]);
    if (up.length === 0) return path;
    path.push(up[0]);
  }
})();

const Outro = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const climb = t('g2', 0.08);
  const done = (CLIMB.length - 1) * Math.min(1, Math.max(0, (frame - climb) / 130));
  const top = ramp(frame, climb + 132, 14);
  const pose: Pose = {turn: euler(0, 0.16 * Math.sin(frame / 60)).multiply(CLIMB_TURN), scale: 1.02, position: [0, 0.16, 0]};
  const words = [
    {at: 0, name: '2 通りに数える', idea: '二重数え上げ', color: COLORS.cyan},
    {at: 0.19, name: '対応させる', idea: '全単射', color: COLORS.cyan},
    {at: 0.32, name: '平均をとる', idea: 'バーンサイド', color: COLORS.cyan},
    {at: 0.45, name: '箱に入れる', idea: '鳩の巣原理', color: COLORS.orange},
    {at: 0.58, name: '色を塗る', idea: '不可能の証明', color: ROSE},
  ];
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Body solid={MAIN} face={() => ({color: COLORS.blue, opacity: 0.2})} dot={0.05} />
          <Trail solid={MAIN} path={CLIMB} done={done} radius={0.052} color={COLORS.yellow} />
          <Dots points={CLIMB.slice(0, frame >= climb ? Math.floor(done) + 1 : 0).map((i) => MAIN.vertices[i])} radius={0.085} color={COLORS.yellow} />
          <Dots points={[MAIN.vertices[CLIMB[CLIMB.length - 1]]]} radius={0.15 * top} color={COLORS.orange} glow={0.3} />
        </Posed>
      </Stage>
      <Caption opacity={top} color={COLORS.orange}>最も高い頂点 ＝ 最適解</Caption>
      <Panel title="見方を変える">
        {words.map(({at, name, idea, color}, i) => (
          <Step key={name} at={t('g1', at)} top={222 + i * 80} size={44}>
            <span style={{display: 'inline-block', width: 360}}>{name}</span><span style={{color}}>{idea}</span>
          </Step>
        ))}
        <Box at={t('g2', 0.3)} top={672} size={58}>線形計画法</Box>
        <Step at={t('g2', 0.55)} top={816} size={34} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>単体法：辺をたどって最適な頂点へ</Step>
      </Panel>
    </>
  );
};

export const Video = () => (
  <NarratedVideo id="combinatorics" timeline={TIMELINE} views={{intro: Intro, double: Double, bijection: Bijection, symmetry: Symmetry, pigeon: Pigeon, tour: Tour, outro: Outro}} />
);
