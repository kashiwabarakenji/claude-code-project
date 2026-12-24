import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {RHOMBIC} from '../../geometry/combinatorics';
import {TETRAHEDRON} from '../../geometry/platonic';
import {CUBE, dot, sub} from '../../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../../geometry/polyhedra';
import {unit} from '../../geometry/halfspaces';
import {BODY_CENTERED, FACE_CENTERED, PYRAMIDS, TRUNCATED_OCTAHEDRON} from '../../geometry/tilings';
import {Around, onEdge} from '../../narrated/around';
import {Bars, Body, Box, Caption, Dots, middle, mix, Panel, pointsOf, ROSE, segmentsOf, Sheet, Skin, Stage, Step, VIOLET} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp} from '../../narrated/parts';
import {euler, Posed} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const HUES = [COLORS.cyan, COLORS.orange, ROSE, COLORS.yellow, VIOLET];
const add = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** 格子点に置いた不透明な立体 */
const Block = ({solid, at, color, size = 1, edge}: {solid: Polyhedron; at: Vec3; color: string; size?: number; edge: number}) =>
  size <= 0.01 ? null : (
    <group position={[...at]} scale={size}>
      <Skin solid={solid} color={color} />
      <Bars segments={segmentsOf(solid)} radius={edge / size} color={COLORS.text} />
    </group>
  );

const CUBES = [-2, 0, 2].flatMap((x) => [-2, 0, 2].flatMap((y) => [-2, 0, 2].map((z): Vec3 => [x, y, z])));
const PLACED = {cube: onEdge(CUBE), tetra: onEdge(TETRAHEDRON), rhombic: onEdge(RHOMBIC)};

const Angle = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const near = t('a2') - 6;
  const around = frame >= near;
  const s = 0.55;
  return (
    <>
      <Stage key={around ? 'around' : 'cubes'}>
        {around ? (
          <Posed pose={{turn: euler(-0.6, 0.14 * Math.sin(frame / 45), 0.35), scale: s, position: [0, 0.18, 0]}}>
            <Around placed={PLACED.cube} count={4} colors={HUES} grow={4 * ramp(frame, near, 70)} scale={s} />
          </Posed>
        ) : (
          <Posed pose={{turn: euler(0.5, -0.6 + frame * 0.005), scale: 0.335, position: [0, 0.08, 0]}}>
            {CUBES.map((c, i) => <Block key={i} solid={CUBE} at={add(c, c, 0.25 * (1 - ramp(frame, 20, 60)))} color={(c[0] + c[1] + c[2]) % 4 ? '#2f7fd0' : '#23a6bd'} edge={0.05} />)}
          </Posed>
        )}
      </Stage>
      <Caption opacity={around ? ramp(frame, near + 60, 14) : 0}>90° × 4 = <span style={{color: COLORS.yellow}}>360°</span></Caption>
      <Panel title="空間を、すき間なく">
        <Step at={10} top={186} size={68} style={{fontWeight: 900, color: COLORS.yellow}}>埋める立体</Step>
        <Step at={t('a1', 0.05)} top={372} size={48}>立方体 … <span style={{color: COLORS.cyan}}>埋まる</span></Step>
        <Step at={t('a1', 0.55)} top={452} size={48}>ほかの立体は？</Step>
        <Box at={t('a2', 0.35)} top={600} height={150} size={46}>1 本の辺のまわりの<br />二面角の合計 = 360°</Box>
      </Panel>
    </>
  );
};

const Tetra = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const s = 1.68 / PLACED.tetra.reach;
  const gap = ramp(frame, t('b1', 0.72), 16);
  const half = Math.max(...PLACED.tetra.solid.vertices.map((v) => v[2]));
  const reach = 1.12 * PLACED.tetra.reach;
  const ray = (a: number, z: number): Vec3 => [reach * Math.cos(a), reach * Math.sin(a), z];
  const [from, to] = [5 * PLACED.tetra.angle, 2 * Math.PI];
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(-0.42 + 0.1 * Math.sin(frame / 60), 0.16 * Math.sin(frame / 45), 1.62), scale: s}}>
          <Around placed={PLACED.tetra} count={5} colors={HUES} grow={5 * ramp(frame, 6, t('b1', 0.6))} scale={s} />
          <Sheet points={[[0, 0, half * 0.2], ray(from, 0), ray(to, 0)]} color={COLORS.yellow} opacity={0.9 * gap} />
          <Bars segments={[[[0, 0, 0], ray(from, 0)], [[0, 0, 0], ray(to, 0)]]} radius={(0.016 * gap) / s} color={COLORS.yellow} glow={0.5} />
        </Posed>
      </Stage>
      <Caption opacity={gap} color={COLORS.yellow}>すき間 約 7.4°</Caption>
      <Panel title="正四面体は埋まらない">
        <Step at={t('b1', 0.05)} top={214} size={48}>二面角：約 70.53°</Step>
        <Step at={t('b1', 0.35)} top={300} size={48}>70.53° × 5 ≒ <span style={{color: ROSE}}>352.6°</span></Step>
        <Step at={t('b1', 0.7)} top={386} size={48}>360° に、約 7.4° 足りない</Step>
        <Step at={t('b2', 0.05)} top={530} size={42}>アリストテレス</Step>
        <Step at={t('b2', 0.2)} top={596} size={42} style={{color: COLORS.muted}}>「正四面体は空間を埋める」</Step>
        <Box at={t('b2', 0.68)} top={704} size={54} color={ROSE}>実際には、すき間が残る</Box>
      </Panel>
    </>
  );
};

const NEAR = BODY_CENTERED.filter((c) => dot(c, c) <= 16);
/** 原点・(2,2,2)・(4,0,0) の 3 つは、1 本の辺を共有する */
const TRIO: Vec3[] = [[0, 0, 0], [2, 2, 2], [4, 0, 0]];
const ORDER = [...TRIO, ...NEAR.filter((c) => !TRIO.some((q) => q.every((x, i) => x === c[i])))];
const SHARED = TRUNCATED_OCTAHEDRON.edges.find(([a, b]) => {
  const inside = (v: Vec3, c: Vec3) => TRUNCATED_OCTAHEDRON.vertices.some((w) => w.every((x, i) => Math.abs(x + c[i] - v[i]) < 1e-6));
  return [a, b].every((k) => TRIO.every((c) => inside(TRUNCATED_OCTAHEDRON.vertices[k], c)));
})!;

const EDGE_ENDS = SHARED.map((k) => TRUNCATED_OCTAHEDRON.vertices[k]);
const EDGE_MIDDLE = middle(EDGE_ENDS);
/** 共有する辺が、見る人のほうを向く置き方 */
const TOWARD = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...unit(sub(EDGE_ENDS[1], EDGE_ENDS[0]))), new THREE.Vector3(0, 0, 1));

const Truncated = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const many = t('c1', 0.72);
  const zoom = ramp(frame, many - 10, 40);
  const s = mix(0.43, 0.315, zoom);
  const focus = EDGE_MIDDLE.map((x) => -x * (1 - zoom)) as unknown as Vec3;
  const start = (i: number) => (i === 0 ? -30 : i < 3 ? t('c1', 0.28) + (i - 1) * 24 : many + (i - 3) * 5);
  const turn = euler(-0.42, 0.14 * Math.sin(frame / 45), 0.3).multiply(TOWARD).slerp(euler(0.45, -0.35 + frame * 0.004), zoom);
  const mark = ramp(frame, t('c1', 0.42), 14) * (1 - zoom);
  return (
    <>
      <Stage>
        <Posed pose={{turn, scale: s, position: [0, 0.1 * (1 - zoom), 0]}}>
          <group position={[...focus]}>
            {ORDER.map((c, i) => {
              const p = ramp(frame, start(i), 18);
              const away = i === 0 ? 0 : 0.2 * (1 - p);
              const color = i === 0 ? '#2f7fd0' : c[0] % 4 ? '#d97a2b' : '#23a6bd';
              if (i < 3 && zoom < 1) {
                return p <= 0.01 ? null : (
                  <group key={i} position={[...add(c, c, away)]}>
                    <Body solid={TRUNCATED_OCTAHEDRON} face={() => ({color: [COLORS.blue, COLORS.orange, COLORS.cyan][i], opacity: mix(0.42 * p, 0.95, zoom)})} edge={0.045 * p} dot={0} edgeColor={COLORS.text} />
                  </group>
                );
              }
              return <Block key={i} solid={TRUNCATED_OCTAHEDRON} at={add(c, c, away)} color={color} size={p} edge={0.045} />;
            })}
            <Bars segments={[[EDGE_ENDS[0], EDGE_ENDS[1]]]} radius={0.12 * mark} color={COLORS.yellow} glow={0.5} />
          </group>
        </Posed>
      </Stage>
      <Panel title="切頂八面体は埋まる">
        <Step at={t('c1', 0.05)} top={214} size={44}>正方形 6 枚、正六角形 8 枚</Step>
        <Step at={t('c1', 0.36)} top={320} size={44}><span style={{color: COLORS.yellow}}>1 本の辺</span>に 3 個</Step>
        <Step at={t('c1', 0.55)} top={398} size={44}>125.26° + 125.26° + 109.47°</Step>
        <Box at={t('c1', 0.75)} top={500} size={60}>= 360°</Box>
        <Step at={t('c1', 0.9)} top={670} size={36} style={{fontWeight: 500, color: COLORS.muted}}>置き場所は、立方体の頂点と中心<br />（体心立方格子）</Step>
      </Panel>
    </>
  );
};

const DIRECTIONS = PYRAMIDS.map(({normal}) => normal);
const Rhombic = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const build = t('d2') - 6;
  const building = frame >= build;
  const s = 0.52;
  const split = ramp(frame, t('d2', 0.62), 36);
  const paste = ramp(frame, t('d3', 0.04), 50);
  const fade = 1 - ramp(frame, t('d3', 0.02), 30);
  const done = ramp(frame, t('d3', 0.3), 24);
  const size = mix(0.5, 0.88, done);
  return (
    <>
      <Stage key={building ? 'build' : 'around'}>
        {building ? (
          <Posed pose={{turn: euler(0.42, -0.55 + (frame - build) * 0.003), scale: size}}>
            <Skin solid={CUBE} color="#23a6bd" />
            <Bars segments={segmentsOf(CUBE)} radius={0.03 * (1 - 0.7 * done)} color={COLORS.text} />
            {DIRECTIONS.map((n, i) => {
              const center = add([0, 0, 0], n, 2);
              const show = ramp(frame, build + 24 + i * 5, 14);
              return (
                <group key={i}>
                  <group position={[...center]}>
                    {CUBE.faces.map((_, k) => <Sheet key={k} points={pointsOf(CUBE, k)} color={COLORS.orange} opacity={0.16 * show * fade * (1 - 0.6 * split)} />)}
                    <Bars segments={segmentsOf(CUBE)} radius={0.022 * show * fade} color={COLORS.orange} />
                    {/* 中心と 8 頂点を結ぶと、6 つの四角すいに分かれる */}
                    <Bars segments={CUBE.vertices.map((v) => [[0, 0, 0], v] as const)} radius={0.016 * split * fade} color={COLORS.yellow} progress={split} />
                  </group>
                  {/* 中央の立方体に接する四角すい */}
                  {split > 0.01 ? (() => {
                    const base = PYRAMIDS[i].base;
                    const out = 0.34 * split * (1 - paste);
                    const shift = (v: Vec3) => add(v, n, out);
                    const apex = shift(center);
                    return (
                      <>
                        {base.map((v, k) => <Sheet key={k} points={[shift(v), shift(base[(k + 1) % 4]), apex]} color={COLORS.orange} opacity={0.94 * split} />)}
                        <Bars segments={base.map((v) => [shift(v), apex] as const)} radius={0.03 * split} color={COLORS.text} />
                      </>
                    );
                  })() : null}
                </group>
              );
            })}
          </Posed>
        ) : (
          <Posed pose={{turn: euler(-0.5, 0.14 * Math.sin(frame / 45), 0.3), scale: s, position: [0, 0.16, 0]}}>
            <Around placed={PLACED.rhombic} count={3} colors={HUES} grow={3 * ramp(frame, 20, 90)} scale={s} />
          </Posed>
        )}
      </Stage>
      <Caption opacity={building ? done : ramp(frame, t('d1', 0.6), 14)}>{building ? <span style={{color: COLORS.yellow}}>菱形十二面体</span> : <>120° × 3 = <span style={{color: COLORS.yellow}}>360°</span></>}</Caption>
      <Panel title="菱形十二面体も埋まる">
        <Step at={t('d1', 0.1)} top={206} size={44}>二面角はどこでも 120°</Step>
        <Step at={t('d2', 0.1)} top={316} size={44}>① <span style={{color: COLORS.cyan}}>水色</span>と<span style={{color: COLORS.orange}}>橙</span>の市松模様</Step>
        <Step at={t('d2', 0.6)} top={390} size={44}>② 橙を 6 つの角すいに割る</Step>
        <Step at={t('d3', 0.03)} top={464} size={44}>③ 隣の水色に貼る</Step>
        <Step at={t('d3', 0.3)} top={562} size={42}>体積：8 + 6 × <span style={{color: COLORS.orange}}>8/6</span> = 16</Step>
        <Step at={t('d3', 0.4)} top={626} size={34} style={{fontWeight: 500, color: COLORS.muted}}>1 辺 2 の立方体の、ちょうど 2 個分</Step>
        <Box at={t('d3', 0.62)} top={724} height={116} size={44}>余りも重なりもなく埋まる</Box>
      </Panel>
    </>
  );
};

const SITES = FACE_CENTERED.filter((c) => dot(c, c) <= 8);
const Spheres = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const cells = ramp(frame, t('e1', 0.5), 40);
  const back = ramp(frame, t('e2', 0.05), 40);
  const s = 0.44;
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.42, -0.4 + frame * 0.006), scale: s}}>
          <Dots points={SITES} radius={SITES.map((_, i) => Math.SQRT2 * ramp(frame, i * 4, 14) * mix(1, mix(0.45, 0.62, back), cells))} color={mix(0, 1, cells) > 0.5 ? COLORS.orange : '#5b8fd6'} />
          {cells > 0.01 ? SITES.map((c, i) => (
            <group key={i} position={[...c]}>
              <Body solid={RHOMBIC} face={() => ({color: COLORS.cyan, opacity: (i === 0 ? 0.3 : 0.07) * cells})} edge={(i === 0 ? 0.05 : 0.024) * cells} dot={0} edgeColor={i === 0 ? COLORS.yellow : '#64748b'} />
            </group>
          )) : null}
        </Posed>
      </Stage>
      <Panel title="結晶とのつながり">
        <Step at={t('e1', 0.02)} top={214} size={44}>球を最も密に積む</Step>
        <Step at={t('e1', 0.12)} top={280} size={36} style={{fontWeight: 500, color: COLORS.muted}}>1 つの球に、12 個の球が触れる</Step>
        <Step at={t('e1', 0.45)} top={376} size={44}>最も近い球ごとに区切る</Step>
        <Step at={t('e1', 0.75)} top={446} size={44}>→ 縄張りは<span style={{color: COLORS.yellow}}>菱形十二面体</span></Step>
        <Step at={t('e2', 0.02)} top={570} size={44}>面心立方格子</Step>
        <Step at={t('e2', 0.12)} top={638} size={40} style={{fontWeight: 500}}>アルミニウム、銅、銀、金 など</Step>
        <Box at={t('e2', 0.55)} top={740} size={52}>12 面 ＝ 12 個の隣</Box>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="tiling" timeline={TIMELINE} views={{angle: Angle, tetra: Tetra, truncated: Truncated, rhombic: Rhombic, spheres: Spheres}} />;
