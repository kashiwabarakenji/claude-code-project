import {useCurrentFrame} from 'remotion';
import {countOf, DIAGONALS, FLAT, OPEN_FACES, REMOVAL, sidesOf, TREE_COTREE, TRIANGLES} from '../../geometry/cauchy';
import {CUBE, faceCenter} from '../../geometry/polyhedra';
import type {Face, Vec3} from '../../geometry/polyhedra';
import {edgesOf} from '../../geometry/surfaces';
import {Bars, Box, Counts, Dots, middle, mix, mixVec, Panel, ROSE, Sheet, Stage, Step} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {ramp} from '../../narrated/parts';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const Flat = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const lifted = ramp(frame, t('a2', 0.08), 36);
  const flat = ramp(frame, t('a2', 0.45), 100);
  const position = CUBE.vertices.map((v, i) => mixVec(v, FLAT[i], flat));
  const at = (f: Face) => f.map((i) => position[i]);

  // 三角形を取り除く時刻
  const first = t('b2', 0.35);
  const gap = (t('b4') - 14 - first) / REMOVAL.length;
  const removedAt = (order: number) => first + order * gap;
  const removed = REMOVAL.map((_, k) => ramp(frame, removedAt(k), 18));
  const gone = REMOVAL.filter((_, k) => frame >= removedAt(k));
  const rest = TRIANGLES.flatMap(({face}, i) => (gone.includes(i) ? [] : [face]));
  const kind = (order: number) => {
    const before = TRIANGLES.flatMap(({face}, i) => (REMOVAL.slice(0, order).includes(i) ? [] : [face]));
    const after = before.filter((f) => f !== TRIANGLES[REMOVAL[order]].face);
    return countOf(before).V === countOf(after).V ? 'edge' : 'vertex';
  };

  const cutStart = (k: number) => t('b1', 0.2) + k * 22;
  const lines = DIAGONALS.map((_, k) => ramp(frame, cutStart(k), 16));
  const drawn = lines.filter((p) => p >= 1).length;
  const triangulated = drawn === DIAGONALS.length;

  const counts = !triangulated
    ? {V: 8, E: 12 + drawn, F: (lifted > 0.4 ? 5 : 6) + drawn}
    : countOf(rest);
  const restored = ramp(frame, t('b4', 0.62), 16);
  const visibleEdges = (triangulated ? edgesOf(rest) : CUBE.edges).map(([a, b]) => [position[a], position[b]] as const);
  const visibleDots = triangulated ? [...new Set(rest.flat())].map((i) => position[i]) : position;
  const lastKind = gone.length > 0 ? kind(gone.length - 1) : null;
  const removing = frame >= first && frame < t('b4');

  return (
    <>
      <Stage distance={7.6} y={-0.1}>
        <group
          rotation={[mix(0.5, Math.PI / 2, flat), mix(0.55 + 0.12 * Math.sin(frame / 50), 0, flat), 0]}
          scale={mix(1, 0.82, flat)}
        >
          {/* 外す面 */}
          <group position={[0, 0.42 * lifted, 0]}>
            <Sheet points={CUBE.faces[0].map((i) => CUBE.vertices[i])} color={ROSE} opacity={lifted > 0 ? 0.55 * (1 - ramp(frame, t('a2', 0.35), 24)) : 0} />
          </group>
          {lifted === 0 ? <Sheet points={at(CUBE.faces[0])} color={COLORS.blue} opacity={0.28} /> : null}
          {triangulated
            ? TRIANGLES.map(({face}, i) => {
                const order = REMOVAL.indexOf(i);
                const p = order < 0 ? 0 : removed[order];
                const next = order >= 0 && frame >= removedAt(order) - gap * 0.7 && removing;
                const points = at(face);
                const c = middle(points);
                const push = 0.3 * p;
                const color = next ? (kind(order) === 'edge' ? COLORS.yellow : COLORS.orange) : COLORS.blue;
                return (
                  <group key={i} position={[c[0] * push, p * 0.15, c[2] * push]}>
                    <Sheet points={points} color={color} opacity={(next ? 0.6 : 0.32) * (1 - p)} />
                  </group>
                );
              })
            : OPEN_FACES.map((f, i) => <Sheet key={i} points={at(f)} color={COLORS.blue} opacity={0.3} />)}
          <Bars segments={visibleEdges} radius={0.03} />
          {triangulated
            ? null
            : DIAGONALS.map(([a, b], k) => (
                <Bars key={k} segments={[[position[a], position[b]]]} radius={0.03} color={COLORS.yellow} progress={lines[k]} />
              ))}
          <Dots points={visibleDots} radius={0.08} />
        </group>
      </Stage>
      <Panel title="コーシーの証明">
        <Counts at={10} top={210} {...counts} />
        <Step at={t('a2', 0.1)} top={478} size={34} style={{color: COLORS.muted}}>
          <span style={{color: COLORS.text}}>1. 面を 1 枚外して平面に広げる</span>
        </Step>
        <Step at={t('b1')} top={544} size={34}>
          2. 三角形に分ける <span style={{color: COLORS.yellow}}>（辺 +1、面 +1）</span>
        </Step>
        <Step at={t('b2')} top={610} size={34}>
          3. 外側から 1 枚ずつ取り除く
        </Step>
        <Step at={t('b3', 0.05)} top={672} size={32} style={{opacity: undefined, paddingLeft: 44, boxSizing: 'border-box'}}>
          <span style={{color: COLORS.yellow, opacity: lastKind === 'vertex' && removing ? 0.45 : 1}}>辺 −1、面 −1</span>
          <span style={{color: COLORS.muted, margin: '0 14px'}}>か</span>
          <span style={{color: COLORS.orange, opacity: lastKind === 'edge' && removing ? 0.45 : 1}}>頂点 −1、辺 −2、面 −1</span>
        </Step>
        <Box at={t('b4', 0.55)} top={764} height={112} size={50}>
          <span style={{opacity: restored, whiteSpace: 'pre'}}>1 + 1（外した面）= 2</span>
        </Box>
      </Panel>
    </>
  );
};

const Tree = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const {tree, cotree} = TREE_COTREE;
  const segment = (e: number): [Vec3, Vec3] => [CUBE.vertices[CUBE.edges[e][0]], CUBE.vertices[CUBE.edges[e][1]]];
  const treeStart = t('c2', 0.15);
  const dualStart = t('c3', 0.18);
  const dots = ramp(frame, t('c3'), 16);
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.42, 0.62 + 0.45 * Math.sin(frame / 90), 0]} scale={1.08}>
          {CUBE.faces.map((f, i) => (
            <Sheet key={i} points={f.map((v) => CUBE.vertices[v])} color={COLORS.blue} opacity={0.1} />
          ))}
          <Bars segments={CUBE.edges.map((_, e) => segment(e))} radius={0.014} color="#64748b" />
          {tree.map((e, k) => (
            <Bars key={e} segments={[segment(e)]} radius={0.05} color={COLORS.cyan} progress={ramp(frame, treeStart + k * 13, 16)} />
          ))}
          <Dots points={CUBE.vertices} radius={0.09} />
          {cotree.map((e, k) => {
            const [f, g] = sidesOf(e);
            const [a, b] = segment(e);
            const mid = mixVec(a, b, 0.5);
            const p = ramp(frame, dualStart + k * 15, 24);
            return (
              <group key={e}>
                <Bars segments={[[faceCenter(CUBE, f), mid]]} radius={0.045} color={COLORS.orange} progress={Math.min(1, p * 2)} />
                <Bars segments={[[mid, faceCenter(CUBE, g)]]} radius={0.045} color={COLORS.orange} progress={Math.max(0, p * 2 - 1)} />
                <Dots points={[mid]} radius={p >= 0.5 ? 0.045 : 0} color={COLORS.orange} />
              </group>
            );
          })}
          <Dots points={CUBE.faces.map((_, i) => faceCenter(CUBE, i))} radius={0.1 * dots} color={COLORS.orange} />
        </group>
      </Stage>
      <Panel title="木を使った証明">
        <Step at={t('c2', 0.6)} top={236} size={46}>
          <span style={{color: COLORS.cyan}}>頂点をつなぐ木</span>：V − 1 = 7 本
        </Step>
        <Step at={t('c3', 0.75)} top={336} size={46}>
          <span style={{color: COLORS.orange}}>面をつなぐ木</span>：F − 1 = 5 本
        </Step>
        <Step at={t('c4', 0.35)} top={470} size={50}>
          E = <span style={{color: COLORS.cyan}}>(V − 1)</span> + <span style={{color: COLORS.orange}}>(F − 1)</span>
        </Step>
        <Step at={t('c4', 0.7)} top={556} size={36} style={{color: COLORS.muted}}>
          12 = 7 + 5
        </Step>
        <Box at={t('c5')} top={680} size={66} height={140}>V − E + F = 2</Box>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="eulerproof" timeline={TIMELINE} views={{flat: Flat, tree: Tree}} />;
