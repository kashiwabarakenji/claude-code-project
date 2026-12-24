import {ThreeCanvas} from '@remotion/three';
import {useMemo} from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {alignToFan, azimuthStep, between, edgeDirection, interiorAngle, polygonAt} from '../../geometry/fan';
import {circumradius, edgeLength, PLATONIC} from '../../geometry/platonic';
import type {Vec3} from '../../geometry/polyhedra';
import {EdgeBar, FacePanel, Vertex} from '../../scene/primitives';
import {CANVAS_WIDTH, COLORS} from '../../theme';
import {CONTENT_LEFT, CONTENT_WIDTH, Lights, ramp, Rise, STAGE_HEIGHT, usePop} from '../../narrated/parts';
import {line} from './timeline';
import type {LineId} from './timeline';

const FLAT_COLOR = '#fb7185';

type Case = {id: LineId; p: number; q: number; side: number};
const CASES: readonly Case[] = [
  {id: 't3', p: 3, q: 3, side: 1.9},
  {id: 't4', p: 3, q: 4, side: 1.75},
  {id: 't5', p: 3, q: 5, side: 1.45},
  {id: 't6', p: 3, q: 6, side: 1.48},
  {id: 's3', p: 4, q: 3, side: 1.5},
  {id: 'p3', p: 5, q: 3, side: 1.05},
  {id: 'h3', p: 6, q: 3, side: 0.84},
];
const degrees = (p: number) => (180 * (p - 2)) / p;
const regular = (c: Case) => PLATONIC.find(({p, q}) => p === c.p && q === c.q);

/** 任意の凸多角形（平面上の点列）を半透明で塗る。先頭の点から扇形に三角形分割する */
const Sheet = ({points, color, opacity, lift = 0}: {points: Vec3[]; color: string; opacity: number; lift?: number}) => {
  const n = new THREE.Vector3(...points[1]).cross(new THREE.Vector3(...points[points.length - 1])).normalize();
  if (n.y < 0) n.negate();
  const triangles = points.slice(2).flatMap((_, i) => [points[0], points[i + 1], points[i + 2]]);
  return (
    <mesh position={n.clone().multiplyScalar(lift)} renderOrder={lift > 0 ? 1 : 0}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[new Float32Array(triangles.flat()), 3]} />
        <bufferAttribute attach="attributes-normal" args={[new Float32Array(triangles.flatMap(() => n.toArray())), 3]} />
      </bufferGeometry>
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.35}
        transparent
        opacity={opacity}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
};

/** 扇の中心の方位。開いたすき間が視聴者の側に来る */
const AXIS = -Math.PI / 2;

export const FanModel = ({
  c,
  side,
  count,
  closure,
  reveal,
  alarm,
}: {
  c: Case;
  side: number;
  /** 置かれた面の枚数（小数は出現途中） */
  count: number;
  /** 0 = 平ら, 1 = 閉じた */
  closure: number;
  /** 立体の残りの部分の出現度 */
  reveal: number;
  /** 360° で閉じられないことを示す色の変化 */
  alarm: number;
}) => {
  const step = azimuthStep(c.p, c.q, closure);
  const first = AXIS - (Math.max(1, count) * step) / 2;
  const direction = (k: number) => edgeDirection(c.p, step, first + k * step);
  const alpha = interiorAngle(c.p);
  const target = regular(c);
  const placement = useMemo(() => {
    if (!target) return null;
    const closed = azimuthStep(c.p, c.q, 1);
    const {origin, scale, columns} = alignToFan(target.solid, c.p, c.q, side, AXIS - (c.q * closed) / 2);
    const matrix = new THREE.Matrix4()
      .makeBasis(...(columns.map((v) => new THREE.Vector3(...v)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3]))
      .scale(new THREE.Vector3(scale, scale, scale))
      .multiply(new THREE.Matrix4().makeTranslation(-origin[0], -origin[1], -origin[2]));
    return {matrix, scale};
  }, [c, side, target]);

  return (
    <>
      <Vertex at={[0, 0, 0]} radius={0.085} color={COLORS.yellow} />
      {Array.from({length: Math.ceil(count)}, (_, k) => {
        const shown = Math.min(1, count - k);
        const u = direction(k);
        const v = direction(k + 1);
        const points = polygonAt(c.p, side * (0.4 + 0.6 * shown), u, v);
        const arc = Array.from({length: 13}, (_, i) => {
          const d = between(u, v, (alpha * i) / 12);
          return [d[0] * 0.42, d[1] * 0.42, d[2] * 0.42] as Vec3;
        });
        return (
          <group key={k}>
            <Sheet points={points} color={COLORS.blue} opacity={0.4 * shown * (1 - alarm)} />
            <Sheet points={points} color={FLAT_COLOR} opacity={0.4 * shown * alarm} />
            <Sheet points={[[0, 0, 0], ...arc]} color={COLORS.yellow} opacity={0.85 * shown} lift={0.004} />
            {points.map((a, i) => (
              <EdgeBar key={i} from={a} to={points[(i + 1) % c.p]} radius={0.024 * shown} color={COLORS.text} />
            ))}
            {points.slice(1).map((a, i) => (
              <Vertex key={i} at={a} radius={0.05 * shown} color={COLORS.cyan} />
            ))}
          </group>
        );
      })}
      {target && placement && reveal > 0.001 ? (
        <group matrixAutoUpdate={false} matrix={placement.matrix}>
          {target.solid.vertices.map((v, i) =>
            i === 0 ? null : (
              <Vertex key={i} at={v} radius={(0.05 * reveal) / placement.scale} color={COLORS.cyan} />
            ),
          )}
          {target.solid.edges.map(([a, b], i) => (
            <EdgeBar
              key={i}
              from={target.solid.vertices[a]}
              to={target.solid.vertices[b]}
              progress={reveal}
              radius={0.018 / placement.scale}
              color="#94a3b8"
            />
          ))}
          {target.solid.faces.map((_, i) => (
            <FacePanel key={i} solid={target.solid} index={i} color={COLORS.blue} opacity={0.14 * reveal} />
          ))}
        </group>
      ) : null}
    </>
  );
};

/** 各ケースの動き。フレームは場面の先頭から数える */
const schedule = (index: number, offset: number) => {
  const c = CASES[index];
  const l = line(c.id);
  const start = l.start - offset;
  const end = l.end - offset;
  const samePrev = index > 0 && CASES[index - 1].p === c.p;
  const sameNext = index < CASES.length - 1 && CASES[index + 1].p === c.p;
  // t3 は「3枚なら180度。」を言い終えてから閉じる
  const close = start + (c.id === 't3' ? 78 : 66);
  return {c, start, end, samePrev, sameNext, close, settled: close + 34};
};

const Stage = ({frame, offset}: {frame: number; offset: number}) => {
  const pop = usePop();
  const plans = CASES.map((_, i) => schedule(i, offset));
  let index = plans.findIndex((s) => frame < s.end - (s.sameNext ? 0 : 8));
  if (index < 0) index = plans.length - 1;
  const s = plans[index];
  const {c} = s;
  const solid = regular(c);
  const key = line('key').start - offset;

  // 同じ正多角形が続くときは、閉じた角をいったん開いてから 1 枚足す
  const opening = s.samePrev ? 1 - ramp(frame, s.start, 16) : 0;
  const previous = s.samePrev ? plans[index - 1].c : c;
  const isOpening = opening > 0;
  const shape = isOpening ? previous : c;

  let count = shape.q;
  if (!isOpening) {
    if (s.samePrev) count = c.q - 1 + ramp(frame, s.start + 16, 14);
    else if (index === 0) {
      count = ramp(frame, key + 70, 16) + ramp(frame, s.start, 14) + ramp(frame, s.start + 14, 14);
    } else {
      count = [0, 1, 2].reduce((sum, k) => sum + ramp(frame, s.start - 8 + k * 11, 13), 0);
    }
  }
  const closing = solid ? ramp(frame, s.close, 34) : 0;
  const closure = isOpening ? opening : closing;
  const reveal = isOpening ? Math.max(0, opening * 2 - 1) : solid ? ramp(frame, s.settled - 4, 22) : 0;
  const alarm = solid || isOpening ? 0 : ramp(frame, s.close, 14);
  const leave = s.sameNext ? 0 : ramp(frame, s.end - 20, 12);

  const target = regular(shape);
  // 次の枚数に移るあいだに、大きさもなめらかに切り替える
  const side = s.samePrev ? c.side + (previous.side - c.side) * (1 - ramp(frame, s.start, 30)) : c.side;
  const radius = target ? (circumradius(target.solid) * side) / edgeLength(target.solid) : 0;
  // 平らな扇の重心を画面の中央へ寄せる
  const half = interiorAngle(shape.p) / 2;
  const n = Math.max(1, count);
  const centroid = ((side / (2 * Math.sin(Math.PI / shape.p))) * Math.sin(n * half)) / (n * Math.sin(half));
  const tilt = interpolate(closure, [0, 1], [1.02, 0.5]);
  const sway = 0.32 * Math.sin(frame / 48);
  const caption = solid ? s.settled : s.close;
  const captionOn = isOpening ? 0 : ramp(frame, caption, 12) * (1 - leave);

  return (
    <>
      <ThreeCanvas
        width={CANVAS_WIDTH}
        height={STAGE_HEIGHT}
        camera={{fov: 32, position: [0, -0.22, 7.6]}}
        flat
      >
        <Lights />
        {count > 0.001 ? (
          <group rotation={[tilt, 0, 0]} scale={(1 - leave) * (index === 0 ? 1 : pop(frame, s.samePrev ? 0 : s.start - 10, 200))}>
            <group rotation={[0, sway, 0]}>
              <group position={[0, radius * closure, centroid * (1 - closure)]}>
                <FanModel c={shape} side={side} count={count} closure={closure} reveal={reveal} alarm={alarm} />
              </group>
            </group>
          </group>
        ) : null}
      </ThreeCanvas>
      <div
        style={{
          position: 'absolute',
          top: 846,
          width: CANVAS_WIDTH,
          textAlign: 'center',
          fontSize: 44,
          fontWeight: 900,
          lineHeight: 1.3,
          opacity: captionOn,
          color: solid ? COLORS.text : FLAT_COLOR,
        }}
      >
        {solid ? solid.name : '平面になり、立体の角ができない'}
      </div>
    </>
  );
};

const ROW_HEIGHT = 84;
const cell = {display: 'inline-block', whiteSpace: 'pre'} as const;

export const Fold = ({offset}: {offset: number}) => {
  const frame = useCurrentFrame();
  return (
    <>
      <Stage frame={frame} offset={offset} />
      <div style={{position: 'absolute', left: CANVAS_WIDTH + CONTENT_LEFT, top: 0, width: CONTENT_WIDTH}}>
        <Rise frame={frame} at={6} style={{position: 'absolute', top: 110, fontSize: 50, fontWeight: 900, whiteSpace: 'nowrap'}}>
          1つの頂点に集まる角の和
        </Rise>
        {CASES.map((c, i) => {
          const s = schedule(i, offset);
          const solid = regular(c);
          const sum = degrees(c.p) * c.q;
          const active = ramp(frame, s.start - 6, 12) * (1 - ramp(frame, s.end - 6, 12));
          return (
            <Rise
              key={c.id}
              frame={frame}
              at={s.start}
              style={{
                position: 'absolute',
                top: 226 + i * (ROW_HEIGHT + 8),
                width: CONTENT_WIDTH,
                height: ROW_HEIGHT,
                boxSizing: 'border-box',
                padding: '0 20px',
                display: 'flex',
                alignItems: 'center',
                borderRadius: 14,
                backgroundColor: `rgba(148, 163, 184, ${0.06 + 0.15 * active})`,
                fontSize: 36,
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              <span style={{...cell, width: 128, color: COLORS.yellow}}>{`{ ${c.p}, ${c.q} }`}</span>
              <span style={{...cell, width: 156, textAlign: 'right'}}>{`${degrees(c.p)}° × ${c.q}`}</span>
              <span style={{...cell, width: 142, textAlign: 'right', opacity: ramp(frame, s.start + 30, 12), color: solid ? COLORS.text : FLAT_COLOR}}>
                {`= ${sum}°`}
              </span>
              <span
                style={{
                  ...cell,
                  flex: 1,
                  textAlign: 'right',
                  fontSize: 32,
                  opacity: ramp(frame, solid ? s.settled : s.close, 12),
                  color: solid ? COLORS.cyan : FLAT_COLOR,
                }}
              >
                {solid ? solid.name : '平面'}
              </span>
            </Rise>
          );
        })}
      </div>
    </>
  );
};
