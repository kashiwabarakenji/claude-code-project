import {ThreeCanvas} from '@remotion/three';
import type {CSSProperties, ReactNode} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {cross, sub} from '../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../geometry/polyhedra';
import {CANVAS_WIDTH, COLORS} from '../theme';
import {CONTENT_LEFT, CONTENT_WIDTH, Lights, ramp, Rise, STAGE_HEIGHT} from './parts';

export const ROSE = '#fb7185';
export const VIOLET = '#a78bfa';
export const EDGE = '#cbd5e1';

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixVec = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const middle = (points: readonly Vec3[]): Vec3 =>
  [0, 1, 2].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length) as unknown as Vec3;

/** 左 60% の 3D 領域 */
export const Stage = ({
  children,
  distance = 7.6,
  y = -0.2,
  fov = 32,
  width = CANVAS_WIDTH,
  height = STAGE_HEIGHT,
}: {
  children: ReactNode;
  distance?: number;
  y?: number;
  fov?: number;
  width?: number;
  height?: number;
}) => (
  <ThreeCanvas width={width} height={height} camera={{fov, position: [0, y, distance]}} flat>
    <Lights />
    {children}
  </ThreeCanvas>
);

const normalOf = (points: readonly Vec3[]) => {
  const c = middle(points);
  const n = new THREE.Vector3();
  points.forEach((p, i) => n.add(new THREE.Vector3(...cross(sub(p, c), sub(points[(i + 1) % points.length], c)))));
  return n.normalize();
};

/** 半透明の平らな多角形（凸）。重心を原点に置き、奥行きソートを正しく効かせる */
export const Sheet = ({
  points,
  color,
  opacity,
  lift = 0,
}: {
  points: readonly Vec3[];
  color: string;
  opacity: number;
  lift?: number;
}) => {
  if (opacity <= 0.001 || points.length < 3) return null;
  const c = middle(points);
  const n = normalOf(points);
  const p = points.map((v) => sub(v, c));
  const triangles = p.slice(2).flatMap((_, i) => [p[0], p[i + 1], p[i + 2]]);
  return (
    <mesh position={[c[0] + n.x * lift, c[1] + n.y * lift, c[2] + n.z * lift]}>
      <bufferGeometry key={points.length}>
        <bufferAttribute attach="attributes-position" args={[new Float32Array(triangles.flat()), 3]} />
        <bufferAttribute attach="attributes-normal" args={[new Float32Array(triangles.flatMap(() => n.toArray())), 3]} />
      </bufferGeometry>
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.35}
        roughness={0.6}
        transparent
        opacity={opacity}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
};

/** 多数の面をまとめて描く不透明な表面（面ごとに平らな陰影） */
export const Skin = ({solid, color}: {solid: Polyhedron; color: string}) => {
  const position: number[] = [];
  const normal: number[] = [];
  for (const f of solid.faces) {
    const p = f.map((i) => solid.vertices[i]);
    const n = normalOf(p).toArray();
    for (let i = 1; i < p.length - 1; i++) {
      position.push(...p[0], ...p[i], ...p[i + 1]);
      normal.push(...n, ...n, ...n);
    }
  }
  return (
    <mesh>
      <bufferGeometry key={position.length}>
        <bufferAttribute attach="attributes-position" args={[new Float32Array(position), 3]} />
        <bufferAttribute attach="attributes-normal" args={[new Float32Array(normal), 3]} />
      </bufferGeometry>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.18} roughness={0.6} side={THREE.DoubleSide} />
    </mesh>
  );
};

const Paint = ({color, glow}: {color: string; glow: number}) => (
  <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25 + glow} roughness={0.45} />
);

export type Segment = readonly [Vec3, Vec3];
const UP = new THREE.Vector3(0, 1, 0);

/** 太さのある線分をまとめて描く。progress で始点から伸びる */
export const Bars = ({
  segments,
  radius,
  color = EDGE,
  glow = 0,
  progress = 1,
}: {
  segments: readonly Segment[];
  radius: number;
  color?: string;
  glow?: number;
  progress?: number;
}) =>
  segments.length === 0 || progress <= 0.001 || radius <= 0.0005 ? null : (
    <instancedMesh
      key={segments.length}
      args={[undefined, undefined, segments.length]}
      frustumCulled={false}
      ref={(mesh: THREE.InstancedMesh | null) => {
        if (!mesh) return;
        segments.forEach(([a, b], i) => {
          const from = new THREE.Vector3(...a);
          const d = new THREE.Vector3(...b).sub(from);
          const length = Math.max(1e-6, d.length());
          mesh.setMatrixAt(
            i,
            new THREE.Matrix4().compose(
              from.addScaledVector(d, progress / 2),
              new THREE.Quaternion().setFromUnitVectors(UP, d.clone().divideScalar(length)),
              new THREE.Vector3(radius, length * progress, radius),
            ),
          );
        });
        mesh.instanceMatrix.needsUpdate = true;
      }}
    >
      <cylinderGeometry args={[1, 1, 1, 16]} />
      <Paint color={color} glow={glow} />
    </instancedMesh>
  );

export const Dots = ({
  points,
  radius,
  color = COLORS.cyan,
  glow = 0,
}: {
  points: readonly Vec3[];
  /** 全体で共通、または点ごとの半径 */
  radius: number | readonly number[];
  color?: string;
  glow?: number;
}) =>
  points.length === 0 || (typeof radius === 'number' && radius <= 0.0005) ? null : (
    <instancedMesh
      key={points.length}
      args={[undefined, undefined, points.length]}
      frustumCulled={false}
      ref={(mesh: THREE.InstancedMesh | null) => {
        if (!mesh) return;
        points.forEach((p, i) => {
          const r = Math.max(1e-5, typeof radius === 'number' ? radius : radius[i]);
          mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(r, r, r).setPosition(...p));
        });
        mesh.instanceMatrix.needsUpdate = true;
      }}
    >
      <sphereGeometry args={[1, 28, 20]} />
      <Paint color={color} glow={glow} />
    </instancedMesh>
  );

export const segmentsOf = ({vertices, edges}: Pick<Polyhedron, 'vertices' | 'edges'>): Segment[] =>
  edges.map(([a, b]) => [vertices[a], vertices[b]]);
export const pointsOf = (solid: Polyhedron, face: number) => solid.faces[face].map((i) => solid.vertices[i]);

/** 半透明の面・辺・頂点を持つ多面体 */
export const Body = ({
  solid,
  face = () => ({color: COLORS.blue, opacity: 0.25}),
  edge = 0.026,
  dot = 0.055,
  edgeColor = EDGE,
  dotColor = COLORS.cyan,
}: {
  solid: Polyhedron;
  face?: (i: number) => {color: string; opacity: number};
  edge?: number;
  dot?: number;
  edgeColor?: string;
  dotColor?: string;
}) => (
  <>
    {solid.faces.map((_, i) => (
      <Sheet key={i} points={pointsOf(solid, i)} {...face(i)} />
    ))}
    <Bars segments={segmentsOf(solid)} radius={edge} color={edgeColor} />
    <Dots points={solid.vertices} radius={dot} color={dotColor} />
  </>
);

/** 右 40% の解説領域 */
export const Panel = ({title, children}: {title: ReactNode; children: ReactNode}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: CANVAS_WIDTH + CONTENT_LEFT, top: 0, width: CONTENT_WIDTH}}>
      <Rise frame={frame} at={6} style={{position: 'absolute', top: 104, fontSize: 52, fontWeight: 900, whiteSpace: 'nowrap'}}>
        {title}
      </Rise>
      {children}
    </div>
  );
};

/** 時刻 at に浮かび上がる 1 行 */
export const Step = ({at, top, size = 44, style, children}: {at: number; top: number; size?: number; style?: CSSProperties; children: ReactNode}) => {
  const frame = useCurrentFrame();
  return (
    <Rise
      frame={frame}
      at={at}
      style={{position: 'absolute', top, width: CONTENT_WIDTH, whiteSpace: 'nowrap', fontSize: size, fontWeight: 700, lineHeight: 1.4, ...style}}
    >
      {children}
    </Rise>
  );
};

/** 結論の式を囲む枠 */
export const Box = ({at, top, height = 124, size = 56, color = COLORS.yellow, children}: {at: number; top: number; height?: number; size?: number; color?: string; children: ReactNode}) => {
  const p = ramp(useCurrentFrame(), at, 16);
  return (
    <div
      style={{
        position: 'absolute',
        top,
        width: CONTENT_WIDTH,
        height,
        boxSizing: 'border-box',
        borderRadius: 20,
        border: `3px solid ${color}`,
        backgroundColor: `${color}1f`,
        color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        whiteSpace: 'nowrap',
        fontSize: size,
        fontWeight: 900,
        opacity: p,
        transform: `scale(${0.94 + 0.06 * p})`,
      }}
    >
      {children}
    </div>
  );
};

/** V, E, F の現在値と V − E + F */
export const Counts = ({at, top, V, E, F, result = true, emphasis = COLORS.yellow}: {at: number; top: number; V: number; E: number; F: number; result?: boolean; emphasis?: string}) => {
  const frame = useCurrentFrame();
  const cells = [
    {label: 'V 頂点', value: V, color: COLORS.cyan},
    {label: 'E 辺', value: E, color: COLORS.text},
    {label: 'F 面', value: F, color: COLORS.blue},
  ];
  return (
    <Rise frame={frame} at={at} style={{position: 'absolute', top, width: CONTENT_WIDTH}}>
      <div style={{display: 'flex', gap: 15}}>
        {cells.map(({label, value, color}) => (
          <div key={label} style={{flex: 1, height: 142, borderRadius: 16, backgroundColor: 'rgba(148, 163, 184, 0.1)', textAlign: 'center'}}>
            <div style={{fontSize: 28, fontWeight: 500, color: COLORS.muted, lineHeight: 1.3, paddingTop: 10}}>{label}</div>
            <div style={{fontSize: 72, fontWeight: 900, color, lineHeight: 1.15}}>{value}</div>
          </div>
        ))}
      </div>
      <div style={{marginTop: 14, fontSize: 56, fontWeight: 900, textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.4, opacity: result ? 1 : 0}}>
        {`${V} − ${E} + ${F} `}
        <span style={{color: emphasis}}>{`= ${V - E + F}`}</span>
      </div>
    </Rise>
  );
};

/** 3D 領域の下に置く見出し */
export const Caption = ({opacity, color = COLORS.text, size = 44, children}: {opacity: number; color?: string; size?: number; children: ReactNode}) => (
  <div
    style={{
      position: 'absolute',
      top: 850,
      width: CANVAS_WIDTH,
      textAlign: 'center',
      whiteSpace: 'nowrap',
      fontSize: size,
      fontWeight: 900,
      lineHeight: 1.3,
      opacity,
      color,
    }}
  >
    {children}
  </div>
);
