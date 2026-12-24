import {useCurrentFrame} from 'remotion';
import {canonical, cubeNets, FACE_PAIRS, fold, foldsToCube, NORMALS, polyominoes, spanningTrees, unfold} from '../../geometry/nets';
import type {Cell} from '../../geometry/nets';
import {CUBE} from '../../geometry/polyhedra';
import {Bars, Box, Dots, middle, mix, Panel, ROSE, segmentsOf, Sheet, Stage, Step} from '../../narrated/kit';
import type {Segment} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {Frac, ramp, Rise} from '../../narrated/parts';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS, VIDEO} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

/** 折った展開図。マスが隣り合う辺が「残す辺」、それ以外が「切る辺」 */
const netPieces = (cells: readonly Cell[], root: number, angle: number) => {
  const folded = fold(cells, root, angle);
  const has = (x: number, y: number) => cells.some((c) => c[0] === x && c[1] === y);
  const kept: Segment[] = [];
  const cut: Segment[] = [];
  folded.forEach(({corners: [a, b, c, d]}, i) => {
    const [x, y] = cells[i];
    if (has(x + 1, y)) kept.push([b, c]);
    else cut.push([b, c]);
    if (has(x, y + 1)) kept.push([d, c]);
    else cut.push([d, c]);
    if (!has(x - 1, y)) cut.push([a, d]);
    if (!has(x, y - 1)) cut.push([a, b]);
  });
  return {folded, kept, cut, center: middle(folded.flatMap((f) => f.corners))};
};

const CROSS: Cell[] = [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]];

const Unfold = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const open = ramp(frame, t('a1', 0.4), 80);
  const paint = ramp(frame, t('a2', 0.35), 16);
  const {folded, kept, cut, center} = netPieces(CROSS, 2, (Math.PI / 2) * (1 - open));
  return (
    <>
      <Stage distance={7.6} y={-0.05}>
        <group rotation={[mix(0.5, 1.15, open), mix(0.6, 0.12, open) + 0.06 * Math.sin(frame / 40), 0]} scale={mix(1.6, 0.92, Math.min(1, open * 1.6))}>
          <group position={[-center[0], -center[1], -center[2]]}>
            {folded.map(({corners}, i) => (
              <Sheet key={i} points={corners} color={COLORS.blue} opacity={0.36} />
            ))}
            <Bars segments={cut} radius={0.02 + 0.008 * paint} color={paint > 0.4 ? ROSE : COLORS.text} />
            <Bars segments={kept} radius={0.02 + 0.016 * paint} color={paint > 0.4 ? COLORS.cyan : COLORS.text} />
          </group>
        </group>
      </Stage>
      <Panel title="立方体を切り開く">
        <Step at={t('a1', 0.05)} top={222} size={64} style={{fontWeight: 900}}>
          展開図は <span style={{color: COLORS.yellow, fontSize: 88}}>11</span> 種類
        </Step>
        <Step at={t('a2', 0.45)} top={430} size={48}><span style={{color: COLORS.cyan}}>残す辺</span>：5 本</Step>
        <Step at={t('a2', 0.75)} top={516} size={48}><span style={{color: ROSE}}>切る辺</span>：12 − 5 = 7 本</Step>
      </Panel>
    </>
  );
};

const TREES = spanningTrees();
/** 十字形の展開図になる全域木から見せ始める */
const CROSS_KEY = canonical(CROSS).join(' ');
const FIRST = TREES.findIndex((tree) => canonical(unfold(tree)).join(' ') === CROSS_KEY);

const NetDrawing = ({cells, unit, color = COLORS.cyan, opacity = 0.35}: {cells: readonly Cell[]; unit: number; color?: string; opacity?: number}) => {
  const xs = cells.map((c) => c[0]);
  const ys = cells.map((c) => c[1]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x0 + 1, Math.max(...ys) - y0 + 1];
  return (
    <svg width={w * unit + 6} height={h * unit + 6} style={{display: 'block'}}>
      {cells.map(([x, y], i) => (
        <rect key={i} x={(x - x0) * unit + 3} y={(y - y0) * unit + 3} width={unit} height={unit} fill={color} fillOpacity={opacity} stroke={color} strokeWidth={3} />
      ))}
    </svg>
  );
};

const Graph = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const nodes = ramp(frame, t('b1', 0.05), 24);
  const links = ramp(frame, t('b1', 0.4), 36);
  const chosen = ramp(frame, t('b2', 0.05), 40);
  const counting = ramp(frame, t('b3', 0.1), 130);
  const count = Math.max(1, Math.round(384 * counting));
  const step = counting > 0 && counting < 1 ? Math.floor((frame - t('b3', 0.1)) / 8) : 0;
  const tree = TREES[(FIRST + step * 37) % TREES.length];
  const inTree = (p: Cell) => tree.some((e) => e[0] === p[0] && e[1] === p[1]);
  const toSegment = ([a, b]: Cell): Segment => [NORMALS[a], NORMALS[b]];
  return (
    <>
      <Stage distance={7.4}>
        <group rotation={[0.42, 0.55 + 0.35 * Math.sin(frame / 80), 0]} scale={1.08}>
          {CUBE.faces.map((f, i) => (
            <Sheet key={i} points={f.map((v) => CUBE.vertices[v])} color={COLORS.blue} opacity={0.24 - 0.14 * nodes} />
          ))}
          <Bars segments={segmentsOf(CUBE)} radius={0.012} color="#475569" />
          <Dots points={NORMALS} radius={0.13 * nodes} color={COLORS.orange} />
          <Bars segments={FACE_PAIRS.filter((p) => chosen === 0 || !inTree(p)).map(toSegment)} radius={0.022} color="#94a3b8" progress={links} />
          {chosen > 0 ? <Bars segments={tree.map(toSegment)} radius={0.022 + 0.032 * chosen} color={COLORS.cyan} /> : null}
        </group>
      </Stage>
      <Panel title="開き方は「全域木」">
        <Step at={t('b1', 0.1)} top={206} size={34} style={{fontWeight: 500}}>
          <span style={{color: COLORS.orange}}>点</span>＝面、線＝隣り合う関係
        </Step>
        <Step at={t('b2', 0.05)} top={266} size={34} style={{fontWeight: 500}}>
          <span style={{color: COLORS.cyan}}>全域木</span>：全部の点をつなぎ、輪がない
        </Step>
        <Step at={t('b2', 0.35)} top={346}>
          <div style={{height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <NetDrawing cells={canonical(unfold(tree))} unit={52} />
          </div>
        </Step>
        <Step at={t('b3', 0.4)} top={588} size={34} style={{fontWeight: 500}}>
          ラプラシアンの固有値 0, 4, 4, 4, 6, 6
        </Step>
        <Step at={t('b3', 0.55)} top={644} size={42}>
          <Frac n="1" d="6" /> × 4³ × 6² = 384
        </Step>
        <Box at={t('b3', 0.1)} top={770} height={116} size={58}>{count} 通り</Box>
      </Panel>
    </>
  );
};

const NETS = cubeNets().sort((a, b) => b.trees - a.trees);
const UNIT = 64;
const CELL = {width: 440, height: 262};
const TOP = 110;
const HEIGHT = 820;
const FOV = 12;
const DISTANCE = HEIGHT / UNIT / 2 / Math.tan((FOV * Math.PI) / 360);
const cellX = (i: number) => ((i % 4) - 1.5) * CELL.width;
const cellY = (i: number) => (Math.floor(i / 4) - 1) * CELL.height;

const Eleven = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const bend = ramp(frame, t('c1', 0.45), 60) * (1 - ramp(frame, t('c1', 0.45) + 90, 60));
  const summed = NETS.reduce((s, n, i) => s + (frame >= t('c2', 0.1) + i * 9 ? n.trees : 0), 0);
  return (
    <>
      <div style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center', fontSize: 56, fontWeight: 900}}>
        回転・裏返しを除くと <span style={{color: COLORS.yellow}}>11</span> 種類
      </div>
      <div style={{position: 'absolute', left: 0, top: TOP}}>
        <Stage width={VIDEO.width} height={HEIGHT} distance={DISTANCE} y={0} fov={FOV}>
          {NETS.map(({cells}, i) => {
            const root = cells.findIndex((c) => c[0] === (Math.max(...cells.map((k) => k[0])) >= 4 ? 2 : 1) && c[1] === 1);
            const {folded, kept, cut, center} = netPieces(cells, Math.max(0, root), (Math.PI / 2) * bend);
            const p = ramp(frame, 8 + i * 7, 18);
            return p === 0 ? null : (
              <group key={i} position={[cellX(i) / UNIT, -(cellY(i) - 14) / UNIT, 0]} rotation={[1.12, 0, 0]} scale={p * 0.98}>
                <group rotation={[0, 0.5 * bend, 0]}>
                  <group position={[-center[0], -center[1], -center[2]]}>
                    {folded.map(({corners}, k) => (
                      <Sheet key={k} points={corners} color={COLORS.blue} opacity={0.42} />
                    ))}
                    <Bars segments={cut} radius={0.028} color={COLORS.text} />
                    <Bars segments={kept} radius={0.034} color={COLORS.cyan} />
                  </group>
                </group>
              </group>
            );
          })}
        </Stage>
      </div>
      {NETS.map(({trees}, i) => (
        <Rise
          key={i}
          frame={frame}
          at={t('c2', 0.1) + i * 9}
          style={{
            position: 'absolute',
            left: VIDEO.width / 2 + cellX(i) - 100,
            top: TOP + HEIGHT / 2 + cellY(i) + 78,
            width: 200,
            textAlign: 'center',
            fontSize: 32,
            fontWeight: 700,
            color: COLORS.orange,
          }}
        >
          {trees} 通り
        </Rise>
      ))}
      <Rise
        frame={frame}
        at={t('c2')}
        style={{position: 'absolute', left: VIDEO.width / 2 + cellX(11) - 200, top: TOP + HEIGHT / 2 + cellY(11) - 80, width: 400, textAlign: 'center'}}
      >
        <div style={{fontSize: 34, fontWeight: 500, color: COLORS.muted}}>合計</div>
        <div style={{fontSize: 92, fontWeight: 900, lineHeight: 1.2, color: COLORS.yellow}}>{summed}</div>
      </Rise>
    </>
  );
};

const HEXOMINOES = polyominoes(6).map((cells) => ({cells, ok: foldsToCube(cells)}));

const Hexo = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const pick = ramp(frame, t('d2', 0.1), 24);
  return (
    <>
      <div style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center', fontSize: 56, fontWeight: 900}}>
        <span style={{opacity: 1 - ramp(frame, t('d2', 0) - 12, 12)}}>
          正方形 6 枚のつなぎ方は <span style={{color: COLORS.yellow}}>35</span> 種類
        </span>
      </div>
      <div style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center', fontSize: 56, fontWeight: 900, opacity: ramp(frame, t('d2', 0.02), 14)}}>
        そのうち、立方体になるのは <span style={{color: COLORS.cyan}}>11</span> 種類
      </div>
      {HEXOMINOES.map(({cells, ok}, i) => {
        const p = ramp(frame, 6 + i * 2.4, 14);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 60 + (i % 9) * 200,
              top: 146 + Math.floor(i / 9) * 196,
              width: 200,
              height: 196,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: p * (ok ? 1 : 1 - 0.72 * pick),
              transform: `scale(${0.8 + 0.2 * p})`,
            }}
          >
            <NetDrawing cells={cells} unit={29} color={ok && pick > 0.3 ? COLORS.cyan : '#94a3b8'} opacity={ok ? 0.25 + 0.3 * pick : 0.2} />
          </div>
        );
      })}
    </>
  );
};

export const Video = () => <NarratedVideo id="nets" timeline={TIMELINE} views={{unfold: Unfold, graph: Graph, eleven: Eleven, hexo: Hexo}} />;
