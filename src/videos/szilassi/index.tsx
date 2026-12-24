import {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {TETRAHEDRON} from '../../geometry/platonic';
import {SZILASSI, tileColor, touching} from '../../geometry/szilassi';
import {Bars, Box, Caption, mix, Panel, pointsOf, ROSE, segmentsOf, Sheet, Stage, Step, VIOLET} from '../../narrated/kit';
import {NarratedVideo} from '../../narrated/NarratedVideo';
import type {SceneProps} from '../../narrated/NarratedVideo';
import {Frac, ramp} from '../../narrated/parts';
import {Plate} from '../../narrated/shapes';
import {euler, Overlay, Posed} from '../../narrated/space';
import {buildTimeline} from '../../narrated/timeline';
import {COLORS} from '../../theme';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);

const SEVEN = ['#fb7185', '#fb923c', '#facc15', '#4ade80', '#22d3ee', '#60a5fa', '#c084fc'];
const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const TETRA_EDGES = touching(TETRAHEDRON);

const Tetra = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const from = t('a1', 0.35);
  const step = (t('a1', 1) + 20 - from) / 6;
  const now = Math.floor((frame - from) / step);
  const on = now >= 0 && now < 6 ? PAIRS[now] : null;
  const edge = on ? segmentsOf(TETRAHEDRON)[TETRA_EDGES.get(on.join('-'))!] : null;
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.35, 0.5 + frame / 75), scale: 0.98, position: [0, 0.2, 0]}}>
          {TETRAHEDRON.faces.map((_, i) => <Sheet key={i} points={pointsOf(TETRAHEDRON, i)} color={SEVEN[i * 2]} opacity={on ? (on.includes(i) ? 0.85 : 0.12) : 0.6} />)}
          <Bars segments={segmentsOf(TETRAHEDRON)} radius={0.02} />
          {edge ? <Bars segments={[edge]} radius={0.06} color="#ffffff" glow={0.5} /> : null}
        </Posed>
      </Stage>
      <Caption opacity={ramp(frame, from, 14)}>2 枚の組 {Math.max(0, Math.min(6, now + 1))} / 6</Caption>
      <Panel title="どの 2 面も隣り合う">
        <Step at={10} top={186} size={72} style={{fontWeight: 900, color: COLORS.yellow}}>7 面の多面体</Step>
        <Step at={t('a1', 0.1)} top={350} size={46}>正四面体：面 4 枚</Step>
        <Step at={t('a1', 0.5)} top={424} size={44}>どの 2 枚も、辺を共有する</Step>
        <Box at={t('a2', 0.2)} top={556} size={48}>面を増やしてもできる？</Box>
      </Panel>
    </>
  );
};

const HOLES = Array.from({length: 9}, (_, i) => i + 4).map((f) => ({f, top: (f - 3) * (f - 4)}));
const Count = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const at = t('b2', 0.35);
  const pick = t('b3', 0.1);
  return (
    <>
      <Overlay>
        <text x={330} y={120} textAnchor="middle" fontSize={42} fontWeight={700} fill={COLORS.muted}>面 F</text>
        <text x={760} y={120} textAnchor="middle" fontSize={42} fontWeight={700} fill={COLORS.muted} opacity={ramp(frame, at, 14)}>穴の数</text>
        {HOLES.map(({f, top}, i) => {
          const whole = top % 12 === 0;
          const lit = whole ? ramp(frame, pick + (f === 4 ? 0 : f === 7 ? t('b3', 0.62) - pick : 10000), 14) : 0;
          const dim = ramp(frame, pick, 20) * (whole ? 0 : 0.6);
          const y = 196 + i * 76;
          return (
            <g key={f} opacity={ramp(frame, 8 + i * 5, 14) * (1 - dim)}>
              {lit > 0 ? <rect x={150} y={y - 50} width={800} height={70} rx={16} fill={COLORS.yellow} opacity={0.16 * lit} /> : null}
              <text x={330} y={y} textAnchor="middle" fontSize={48} fontWeight={900} fill={lit > 0.5 ? COLORS.yellow : COLORS.text}>{f}</text>
              <text x={760} y={y} textAnchor="middle" fontSize={48} fontWeight={900} fill={lit > 0.5 ? COLORS.yellow : COLORS.text} opacity={ramp(frame, at + i * 5, 14)}>{whole ? top / 12 : `${top} / 12`}</text>
            </g>
          );
        })}
      </Overlay>
      <Panel title="数えてみる">
        <Step at={t('b1', 0.02)} top={214} size={42}>どの頂点にも 3 枚：3V = 2E</Step>
        <Step at={t('b1', 0.6)} top={296} size={46}>E = <Frac n="F(F − 1)" d="2" /></Step>
        <Step at={t('b2', 0.02)} top={424} size={46}>V − E + F = 2 − 2 × 穴</Step>
        <Box at={t('b2', 0.4)} top={530} height={170} size={52}>穴 = <Frac n="(F − 3)(F − 4)" d="12" /></Box>
        <Step at={t('b3', 0.25)} top={742} size={46}>F = 4 … 穴 0</Step>
        <Step at={t('b3', 0.62)} top={810} size={46} style={{color: COLORS.yellow}}>F = 7 … 穴 1</Step>
      </Panel>
    </>
  );
};

const LINKS = touching(SZILASSI);
const linkOf = (a: number, b: number) => segmentsOf(SZILASSI)[LINKS.get(`${Math.min(a, b)}-${Math.max(a, b)}`)!];
/** 縦の z を画面の上に向ける */
const Szilassi = ({opacity, edge = 0.16}: {opacity: (i: number) => number; edge?: number}) => (
  <group rotation={[-Math.PI / 2, 0, 0]}>
    {SZILASSI.faces.map((_, i) => <Plate key={i} points={pointsOf(SZILASSI, i)} color={SEVEN[i]} opacity={opacity(i)} />)}
    <Bars segments={segmentsOf(SZILASSI)} radius={edge} color="#f8fafc" />
  </group>
);
const PICK = 6;
const ORDER = [0, 1, 2, 3, 4, 5];
const Solid = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const open = ramp(frame, t('c2', 0.18), 20);
  const from = t('c2', 0.4);
  const step = (t('c2') + 315 - from) / 6;
  const now = Math.min(5, Math.floor((frame - from) / step));
  const other = now >= 0 ? ORDER[now] : -1;
  return (
    <>
      <Stage>
        <Posed pose={{turn: euler(0.42 + 0.12 * Math.sin(frame / 100), 4.9 + frame / 110), scale: 0.108, position: [0, 0.26, 0]}}>
          <Szilassi opacity={(i) => (open < 0.02 ? 1 : i === PICK ? 0.92 : i === other ? 0.85 : mix(0.98, 0.1, open))} />
          <group rotation={[-Math.PI / 2, 0, 0]}>
            {other >= 0 ? <Bars segments={[linkOf(PICK, other)]} radius={0.45} color="#ffffff" glow={0.6} /> : null}
          </group>
        </Posed>
      </Stage>
      <Caption opacity={ramp(frame, from, 14)}>共有する辺 {Math.max(0, now + 1)} / 6</Caption>
      <Panel title="シラッシの多面体">
        <Step at={t('c1', 0.3)} top={214} size={46}>1977 年に発見</Step>
        <Step at={t('c1', 0.5)} top={288} size={44}>V = 14、E = 21、F = 7</Step>
        <Step at={t('c1', 0.7)} top={362} size={44}>14 − 21 + 7 = <span style={{color: COLORS.yellow}}>0</span> → 穴 1 つ</Step>
        <Step at={t('c2', 0.05)} top={476} size={46}>面は、7 枚とも六角形</Step>
        <Box at={t('c2', 0.6)} top={590} height={150} size={48}>どの 2 枚も、<br />ちょうど 1 本の辺を共有</Box>
      </Panel>
    </>
  );
};

/** 六角形のマスを貼った平面を、色の周期でドーナツに巻きつける。各点の色を画像にする */
const torusTexture = () => {
  const [W, H] = [1536, 768];
  const data = new Uint8Array(W * H * 4);
  const colors = SEVEN.map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)));
  const S = Math.sqrt(3) / 2;
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      // 周期 (1, 2) と (2, −3) の平行四辺形
      const [u, v] = [px / W, py / H];
      const [i, j] = [2 * u + v, -3 * u + 2 * v];
      const [x, y] = [i + j / 2, j * S];
      let near = 9;
      let second = 9;
      let color = 0;
      for (let b = Math.floor(j) - 1; b <= Math.floor(j) + 2; b++) {
        for (let a = Math.floor(i) - 1; a <= Math.floor(i) + 2; a++) {
          const d = Math.hypot(a + b / 2 - x, b * S - y);
          if (d < near) [second, near, color] = [near, d, tileColor(a, b)];
          else if (d < second) second = d;
        }
      }
      const line = second - near < 0.045 ? 0.12 : 1;
      colors[color].forEach((c, k) => (data[(py * W + px) * 4 + k] = c * line));
      data[(py * W + px) * 4 + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
};
const Donut = ({opacity}: {opacity: number}) => {
  const texture = useMemo(torusTexture, []);
  return (
    <mesh scale={opacity}>
      <torusGeometry args={[1.25, 0.62, 64, 160]} />
      <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={0.3} roughness={0.6} />
    </mesh>
  );
};
const Color = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const swap = ramp(frame, t('d2', 0.35), 30);
  return (
    <>
      <Stage>
        {swap < 0.99 ? (
          <Posed pose={{turn: euler(0.42, 5.6 + frame / 110), scale: 0.108 * (1 - swap), position: [0, 0.26, 0]}}>
            <Szilassi opacity={() => 1} />
          </Posed>
        ) : null}
        {swap > 0.01 ? (
          <Posed pose={{turn: euler(-0.85 + 0.25 * Math.sin(frame / 60), 0.2 * Math.sin(frame / 80)), scale: 0.98, position: [0, 0.3, 0]}}>
            <group rotation={[0, 0, frame / 90]}><Donut opacity={swap} /></group>
          </Posed>
        ) : null}
      </Stage>
      <Caption opacity={ramp(frame, t('d2', 0.55), 16)}>7 つの国が、すべて隣り合う地図</Caption>
      <Panel title="7 色の地図">
        <Step at={t('d1', 0.2)} top={224} size={46}>7 枚が、すべて隣どうし</Step>
        <Step at={t('d1', 0.6)} top={298} size={46}>→ 塗り分けに <span style={{color: COLORS.yellow}}>7 色</span></Step>
        <Step at={t('d2', 0.02)} top={420} size={46}>平面の地図 … 4 色で足りる</Step>
        <Box at={t('d2', 0.5)} top={534} height={150} size={46}>ドーナツの地図 …<br />7 色必要なものがある</Box>
        <Step at={t('d2', 0.8)} top={724} size={36} style={{fontWeight: 500, color: COLORS.muted, textAlign: 'center'}}>逆に、7 色あれば必ず足りる</Step>
      </Panel>
    </>
  );
};

const Next = ({t}: SceneProps) => {
  const frame = useCurrentFrame();
  const ask = ramp(frame, t('e1', 0.05), 18);
  const pulse = 1 + 0.03 * Math.sin(frame / 9);
  const columns = [{x: 200, f: '4 面', h: '穴 0'}, {x: 576, f: '7 面', h: '穴 1'}, {x: 952, f: '12 面', h: '穴 6'}];
  const turn = (k: number) => euler(0.4, k + frame / 85);
  return (
    <>
      <Stage>
        <Posed pose={{turn: turn(0.4), scale: 0.44, position: [-1.74, 0.62, 0]}}>
          {TETRAHEDRON.faces.map((_, i) => <Sheet key={i} points={pointsOf(TETRAHEDRON, i)} color={SEVEN[i * 2]} opacity={0.7} />)}
          <Bars segments={segmentsOf(TETRAHEDRON)} radius={0.034} />
        </Posed>
        <Posed pose={{turn: turn(1.4), scale: 0.058, position: [0, 0.62, 0]}}><Szilassi opacity={() => 1} edge={0.24} /></Posed>
      </Stage>
      <Overlay>
        <g transform={`translate(952 330) scale(${pulse})`} opacity={ask}>
          <circle r={140} fill="none" stroke={ROSE} strokeWidth={6} strokeDasharray="22 16" />
          <text y={48} textAnchor="middle" fontSize={140} fontWeight={900} fill={ROSE}>?</text>
        </g>
        {columns.map(({x, f, h}, i) => (
          <g key={f} opacity={i === 2 ? ask : 1}>
            <text x={x} y={640} textAnchor="middle" fontSize={56} fontWeight={900} fill={i === 2 ? ROSE : COLORS.text}>{f}</text>
            <text x={x} y={706} textAnchor="middle" fontSize={42} fontWeight={700} fill={COLORS.muted}>{h}</text>
          </g>
        ))}
      </Overlay>
      <Panel title="その次は？">
        <Step at={t('e1', 0.05)} top={224} size={46}>F = 12 → 穴 <Frac n="9 × 8" d="12" /> = 6</Step>
        <Step at={t('e1', 0.5)} top={330} size={46}>頂点 44 個、辺 66 本</Step>
        <Box at={t('e2', 0.15)} top={450} height={150} size={48} color={ROSE}>平らな面で作れるかは<br />分かっていない</Box>
        <Step at={t('e2', 0.6)} top={644} size={42}>知られているのは <span style={{color: VIOLET}}>2 種類だけ</span></Step>
      </Panel>
    </>
  );
};

export const Video = () => <NarratedVideo id="szilassi" timeline={TIMELINE} views={{tetra: Tetra, count: Count, solid: Solid, color: Color, next: Next}} />;
