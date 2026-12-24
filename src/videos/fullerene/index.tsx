import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {countSides, FAMILY, meanRadius, SOCCER} from '../../geometry/fullerenes';
import {unit} from '../../geometry/halfspaces';
import {circumradius} from '../../geometry/platonic';
import {cross, sub} from '../../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../../geometry/polyhedra';
import {Bars, Box, Caption, Dots, middle, mix, Panel, pointsOf, segmentsOf, Sheet, Skin, Stage, Step} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {Frac, ramp, Sub} from '../../narrated/parts';
import {euler, Overlay, Posed, project} from '../../narrated/space';
import type {Pose} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const PENTA = COLORS.orange;
const HEXA = '#3b6fb6';
const P = <span style={{color: PENTA}}>P</span>;
const H = <span style={{color: COLORS.blue}}>H</span>;

const only = (solid: Polyhedron, keep: (f: readonly number[], i: number) => boolean): Polyhedron => ({...solid, faces: solid.faces.filter(keep)});
/** 五角形と六角形を塗り分けた不透明な立体 */
const Ball = ({solid, edge = 0.02, scale, except = []}: {solid: Polyhedron; edge?: number; scale: number; except?: readonly number[]}) => (
  <>
    <Skin solid={only(solid, (f, i) => f.length === 5 && !except.includes(i))} color={PENTA} />
    {countSides(solid, 6) ? <Skin solid={only(solid, (f, i) => f.length === 6 && !except.includes(i))} color={HEXA} /> : null}
    <Bars segments={segmentsOf(solid)} radius={edge / scale} color={COLORS.text} />
    <Dots points={solid.vertices} radius={(edge * 1.25) / scale} color={COLORS.text} />
  </>
);
const SOCCER_SCALE = 1.85 / circumradius(SOCCER);

const Intro = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const count = (at: number, total: number) => Math.max(0, Math.min(total, Math.floor((frame - at) / 2)));
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.35, frame * 0.012), scale: SOCCER_SCALE}}><Ball solid={SOCCER} scale={SOCCER_SCALE} /></Posed>
      </Stage>
      <Panel title="サッカーボールの五角形は">
        <Step at={10} top={186} size={68} style={{fontWeight: 900, color: COLORS.yellow}}>なぜ 12 枚？</Step>
        <Step at={t('a2', 0.02)} top={380} size={54}><span style={{color: PENTA}}>五角形</span>：{count(t('a2', 0.02), 12)} 枚</Step>
        <Step at={t('a2', 0.22)} top={472} size={54}><span style={{color: COLORS.blue}}>六角形</span>：{count(t('a2', 0.22), 20)} 枚</Step>
        <Box at={t('a2', 0.55)} top={620} size={50}>12 は変えられない</Box>
      </Panel>
    </>
  );
};

/** 五角形と六角形にはさまれた辺と、その端の頂点 */
const EDGE = SOCCER.edges.find(([a, b]) => SOCCER.faces.filter((f) => f.includes(a) && f.includes(b)).some((f) => f.length === 5))!;
const EDGE_FACES = SOCCER.faces.flatMap((f, i) => (f.includes(EDGE[0]) && f.includes(EDGE[1]) ? [i] : []));
const VERTEX_FACES = SOCCER.faces.flatMap((f, i) => (f.includes(EDGE[0]) ? [i] : []));
const FRONT = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...unit(SOCCER.vertices[EDGE[0]])), new THREE.Vector3(0, 0, 1));

const Proof = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const three = ramp(frame, t('b1', 0.5), 14) * (1 - ramp(frame, t('b1', 1), 10));
  const two = ramp(frame, t('b2', 0.02), 14) * (1 - ramp(frame, t('b2', 0.3), 10));
  const again = ramp(frame, t('b2', 0.34), 12) * (1 - ramp(frame, t('b3'), 12));
  const corner = Math.max(three, again);
  const lifted = corner > two ? VERTEX_FACES : EDGE_FACES;
  const amount = Math.max(corner, two);
  const pose: Pose = {turn: euler(0.12 + 0.06 * Math.sin(frame / 50), 0.3 * Math.sin(frame / 90)).multiply(FRONT), scale: SOCCER_SCALE * 0.86, position: [0, 0.18, 0]};
  const k = 1 / pose.scale;
  return (
    <>
      <Stage>
        <Posed pose={pose}>
          <Ball solid={SOCCER} scale={pose.scale} except={amount > 0.01 ? lifted : []} />
          {amount > 0.01 ? lifted.map((i) => {
            const c = middle(pointsOf(SOCCER, i));
            const points = pointsOf(SOCCER, i).map((v): Vec3 => v.map((x, j) => c[j] * (1 + 0.12 * amount) + (x - c[j]) * (1 - 0.1 * amount)) as unknown as Vec3);
            return (
              <group key={i}>
                <Sheet points={points} color={SOCCER.faces[i].length === 5 ? PENTA : COLORS.blue} opacity={0.95} />
                <Bars segments={points.map((p, j) => [p, points[(j + 1) % points.length]])} radius={0.026 * k} color={COLORS.yellow} glow={0.3} />
              </group>
            );
          }) : null}
          <Bars segments={[[SOCCER.vertices[EDGE[0]], SOCCER.vertices[EDGE[1]]]]} radius={0.05 * two * k} color={COLORS.yellow} glow={0.4} />
          <Dots points={[SOCCER.vertices[EDGE[0]]]} radius={0.1 * corner * k} color={COLORS.yellow} glow={0.4} />
        </Posed>
      </Stage>
      <Caption opacity={amount}>{corner > two ? '1 つの頂点に 3 枚' : '1 本の辺に 2 枚'}</Caption>
      <Panel title="数えてみる">
        <Step at={t('b1', 0.03)} top={204} size={46}>面：F = {P} + {H}</Step>
        <Step at={t('b2', 0.05)} top={286} size={46}>辺：2E = 5{P} + 6{H}</Step>
        <Step at={t('b2', 0.35)} top={368} size={46}>頂点：3V = 5{P} + 6{H}</Step>
        <Step at={t('b3', 0.02)} top={478} size={46}>V − E + F = 2 に入れると</Step>
        <Step at={t('b3', 0.2)} top={552} size={38}>
          <Frac n={<>5{P}+6{H}</>} d="3" /> − <Frac n={<>5{P}+6{H}</>} d="2" /> + {P} + {H} = <Frac n={P} d="6" />
        </Step>
        <Box at={t('b3', 0.62)} top={690} height={150} size={54}><Frac n="P" d="6" />&nbsp;= 2&nbsp;→&nbsp;P = 12</Box>
      </Panel>
    </>
  );
};

const Family = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const slot = Math.floor((t('c2') - 14) / 4);
  const stage = Math.min(3, Math.floor(frame / slot));
  const grid = frame >= t('c2') - 14;
  return (
    <>
      <Stage key={grid ? 'grid' : 'one'}>
        {grid ? FAMILY.map(({name, solid}, i) => {
          const s = 0.88 / circumradius(solid);
          return <Posed key={name} pose={{turn: euler(0.35, frame * 0.012 + i), scale: s, position: [i % 2 ? 1.18 : -1.18, i < 2 ? 1.05 : -1.0, 0]}}><Ball solid={solid} scale={s} edge={0.012} /></Posed>;
        }) : (() => {
          const {solid} = FAMILY[stage];
          const p = ramp(frame, stage * slot, 14);
          const s = ((1.25 + 0.2 * stage) * (0.6 + 0.4 * p)) / meanRadius(solid);
          return <Posed pose={{turn: euler(0.35, frame * 0.012), scale: s}}><Ball key={stage} solid={solid} scale={s} edge={0.02 - 0.002 * stage} /></Posed>;
        })()}
      </Stage>
      <Panel title="六角形は増やせる">
        <Step at={6} top={206} size={34} style={{fontWeight: 500, color: COLORS.muted}}>
          <span style={{display: 'inline-block', width: 210}}>頂点</span><span style={{display: 'inline-block', width: 220}}>六角形</span>五角形
        </Step>
        {FAMILY.map(({name, solid}, i) => (
          <Step key={name} at={i * slot + 6} top={264 + i * 78} size={52} style={{color: !grid && i === stage ? COLORS.text : grid ? COLORS.text : COLORS.muted}}>
            <span style={{display: 'inline-block', width: 210}}>{solid.vertices.length}</span>
            <span style={{display: 'inline-block', width: 220}}>{countSides(solid, 6)}</span>
            <span style={{color: PENTA}}>{countSides(solid, 5)}</span>
          </Step>
        ))}
        <Step at={t('c2', 0.05)} top={620} size={40}>炭素の分子：C<Sub>60</Sub> フラーレン</Step>
        <Step at={t('c2', 0.42)} top={688} size={40}>ウイルスの殻：正二十面体型</Step>
        <Box at={t('c2', 0.7)} top={776} height={100} size={46}>五角形はいつも 12 枚</Box>
      </Panel>
    </>
  );
};

/** 五角形とまわりの 5 枚の六角形。五角形の辺をちょうつがいにして開く */
const CENTER_FACE = SOCCER.faces.findIndex((f) => f.length === 5);
const CORE = pointsOf(SOCCER, CENTER_FACE);
const AXIS = unit(middle(CORE));
const PETALS = CORE.map((a, i) => {
  const b = CORE[(i + 1) % 5];
  const f = SOCCER.faces.find((g, j) => j !== CENTER_FACE && [a, b].every((v) => g.some((k) => SOCCER.vertices[k] === v)))!;
  return {a, b, points: f.map((k) => SOCCER.vertices[k])};
});
const OPEN = (() => {
  const {a, b, points} = PETALS[0];
  const c = sub(middle(points), a);
  const out = unit(cross(sub(b, a), AXIS));
  const flat = Math.abs(c[0] * out[0] + c[1] * out[1] + c[2] * out[2]);
  const down = Math.abs(c[0] * AXIS[0] + c[1] * AXIS[1] + c[2] * AXIS[2]);
  return Math.atan2(down, flat);
})();
const petal = (i: number, open: number): Vec3[] => {
  const {a, b, points} = PETALS[i];
  const axis = new THREE.Vector3(...unit(sub(b, a)));
  const lift = (angle: number) => {
    const q = new THREE.Quaternion().setFromAxisAngle(axis, angle);
    return points.map((p) => new THREE.Vector3(...sub(p, a)).applyQuaternion(q).add(new THREE.Vector3(...a)));
  };
  const height = (ps: THREE.Vector3[]) => ps.reduce((s, p) => s + p.dot(new THREE.Vector3(...AXIS)), 0);
  const sign = height(lift(OPEN)) > height(lift(-OPEN)) ? 1 : -1;
  return lift(sign * OPEN * open).map((v) => [v.x, v.y, v.z]);
};
const FACING = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...AXIS), new THREE.Vector3(0, 0, 1));
const hexagon = (cx: number, cy: number): Vec3[] => Array.from({length: 6}, (_, i) => [cx + Math.cos((i * Math.PI) / 3 + Math.PI / 6), cy + Math.sin((i * Math.PI) / 3 + Math.PI / 6), 0]);
const HONEYCOMB = [[0, 0], ...Array.from({length: 6}, (_, i) => [Math.sqrt(3) * Math.cos((i * Math.PI) / 3), Math.sqrt(3) * Math.sin((i * Math.PI) / 3)])].map(([x, y]) => hexagon(x, y));
const outline = (points: readonly Vec3[]) => points.map((p, i) => [p, points[(i + 1) % points.length]] as const);

const Curve = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const swap = t('d2') - 8;
  const flat = frame < swap;
  const close = ramp(frame, t('d2', 0.55), 60);
  const full = ramp(frame, t('d3', 0.05), 40);
  const s = SOCCER_SCALE * mix(0.98, 1, full);
  // 五角形の面の高さだけ手前に出ているので、開いた図では原点へ寄せる
  const depth = Math.sqrt(middle(CORE).reduce((a, x) => a + x * x, 0));
  const tilt = euler(-0.5 * close * (1 - full) + 0.35 * full, 0).multiply(euler(0, 0.012 * Math.max(0, frame - t('d3', 0.1))));
  const pose: Pose = {turn: tilt.multiply(FACING), scale: s, position: [0, 0, -depth * s * (1 - full)]};
  const flatPose: Pose = {turn: euler(-0.25 + 0.05 * Math.sin(frame / 40), 0.1 * Math.sin(frame / 60)), scale: 0.6, position: [0, 0.18, 0]};
  const mark = ramp(frame, t('d1', 0.45), 14);
  return (
    <>
      <Stage key={flat ? 'flat' : 'curve'}>
        {flat ? (
          <Posed pose={flatPose}>
            {HONEYCOMB.map((h, i) => (
              <group key={i}>
                <Sheet points={h} color={COLORS.blue} opacity={i < 1 || i === 1 || i === 2 ? 0.3 + 0.3 * mark : 0.3} />
                <Bars segments={outline(h)} radius={0.035} color={COLORS.text} />
              </group>
            ))}
            <Dots points={[HONEYCOMB[0][0]]} radius={0.12 * mark} color={COLORS.yellow} glow={0.3} />
          </Posed>
        ) : (
          <Posed pose={pose}>
            <Sheet points={CORE} color={PENTA} opacity={0.9} />
            <Bars segments={outline(CORE)} radius={0.026 / s} color={COLORS.text} />
            {PETALS.map((_, i) => {
              const points = petal(i, 1 - close);
              return (
                <group key={i}>
                  <Sheet points={points} color={HEXA} opacity={0.9} />
                  <Bars segments={outline(points)} radius={0.026 / s} color={COLORS.text} />
                </group>
              );
            })}
            {full >= 1 ? <Ball solid={SOCCER} scale={s} /> : null}
            {full > 0.01 && full < 1 ? SOCCER.faces.map((f, i) => <Sheet key={i} points={pointsOf(SOCCER, i)} color={f.length === 5 ? PENTA : HEXA} opacity={0.9 * full} />) : null}
            <Bars segments={segmentsOf(SOCCER)} radius={(0.02 * full) / s} color={COLORS.text} />
          </Posed>
        )}
      </Stage>
      {flat ? (
        <Overlay>
          {[0, 1, 2].map((i) => {
            // 頂点に集まる 3 枚の六角形の中心へ向けて、角度を書く
            const v = HONEYCOMB[0][0];
            const c = middle(HONEYCOMB[i]);
            const {x, y} = project([v[0] + (c[0] - v[0]) * 0.46, v[1] + (c[1] - v[1]) * 0.46, 0], flatPose);
            return <text key={i} x={x} y={y + 13} textAnchor="middle" fontSize={36} fontWeight={900} fill={COLORS.yellow} opacity={mark}>120°</text>;
          })}
        </Overlay>
      ) : null}
      <Caption opacity={flat ? ramp(frame, t('d1', 0.75), 14) : ramp(frame, swap + 10, 12) * (1 - full)} color={flat ? COLORS.text : COLORS.yellow}>
        {flat ? '六角形だけなら平ら' : close < 0.5 ? 'すき間 12° が 5 か所' : '閉じると、丸まる'}
      </Caption>
      <Panel title="角度で考える">
        <Step at={t('d1', 0.4)} top={206} size={46}>120° × 3 = 360° … 平ら</Step>
        <Step at={t('d2', 0.1)} top={306} size={42}>108° + 120° + 120° = 348°</Step>
        <Step at={t('d2', 0.35)} top={376} size={42}>頂点 1 つで <span style={{color: PENTA}}>12° 不足</span></Step>
        <Step at={t('d2', 0.5)} top={446} size={42}>五角形 1 枚で 12° × 5 = <span style={{color: PENTA}}>60°</span></Step>
        <Step at={t('d3', 0.1)} top={556} size={42}>閉じた立体の不足の合計：<span style={{color: COLORS.cyan}}>720°</span></Step>
        <Box at={t('d3', 0.6)} top={672} size={56}>720° ÷ 60° = 12 枚</Box>
        <Step at={t('d3', 0.72)} top={814} size={32} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>デカルトの定理（V − E + F = 2 と同じ内容）</Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="fullerene" timeline={TIMELINE} views={{ball: Intro, proof: Proof, family: Family, curve: Curve}} />;
