import * as THREE from 'three';
import {onCircle} from '../geometry/circles';
import type {Arrangement} from '../geometry/circles';
import {unit} from '../geometry/halfspaces';
import type {Vec3} from '../geometry/polyhedra';
import {Bars, middle, mixVec} from './kit';
import type {Segment} from './kit';

/** 半透明の球。裏側の線や点は、球を透かして暗く見える */
export const Ball = ({opacity = 0.72, radius = 0.985, color = '#1e3a5f'}: {opacity?: number; radius?: number; color?: string}) =>
  opacity <= 0.001 ? null : (
    <mesh>
      <sphereGeometry args={[radius, 72, 48]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.15} roughness={0.7} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );

const STEPS = 96;
/** 大円。progress で 1 周が描かれていく */
export const Ring = ({normal, color, radius, progress = 1, glow = 0}: {normal: Vec3; color: string; radius: number; progress?: number; glow?: number}) => {
  const count = Math.ceil(STEPS * progress);
  if (count <= 0) return null;
  const at = (k: number) => onCircle(normal, Math.min(k / STEPS, progress));
  return <Bars segments={Array.from({length: count}, (_, k): Segment => [at(k), at(k + 1)])} radius={radius} color={color} glow={glow} />;
};

/** グラフの辺。flat = 0 で弧、1 でまっすぐな線分 */
export const arcOf = (a: Vec3, b: Vec3, flat = 0, steps = 12): Segment[] => {
  const point = (t: number): Vec3 => {
    const chord = mixVec(a, b, t);
    return flat >= 1 ? chord : mixVec(unit(chord), chord, flat);
  };
  return Array.from({length: steps}, (_, k) => [point(k / steps), point((k + 1) / steps)]);
};
export const arcs = ({vertices, edges}: Arrangement, flat = 0) => edges.flatMap(({ends: [a, b]}) => arcOf(vertices[a].at, vertices[b].at, flat));

/** 球面の多角形（凸）。中心から放射状に細かく分けて、球に沿わせる */
export const Patch = ({points, color, opacity, radius = 1.002}: {points: readonly Vec3[]; color: string; opacity: number; radius?: number}) => {
  if (opacity <= 0.001) return null;
  const c = unit(middle(points));
  const rim = points.flatMap((p, i) => arcOf(p, points[(i + 1) % points.length], 0, 10).map(([a]) => a));
  const at = (p: Vec3, t: number) => unit(mixVec(c, p, t)).map((x) => x * radius);
  const rows = 6;
  const position: number[] = [];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % rim.length];
    for (let k = 0; k < rows; k++) {
      const [s, t] = [k / rows, (k + 1) / rows];
      position.push(...at(p, s), ...at(p, t), ...at(q, t), ...at(p, s), ...at(q, t), ...at(q, s));
    }
  });
  return (
    <mesh renderOrder={1}>
      <bufferGeometry key={position.length}>
        <bufferAttribute attach="attributes-position" args={[new Float32Array(position), 3]} />
        <bufferAttribute attach="attributes-normal" args={[new Float32Array(position), 3]} />
      </bufferGeometry>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};

/** 中心を通る平面を表す円板 */
export const Disk = ({normal, color, opacity, radius}: {normal: Vec3; color: string; opacity: number; radius: number}) =>
  opacity <= 0.001 ? null : (
    <mesh quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...unit(normal)))}>
      <circleGeometry args={[radius, 96]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
