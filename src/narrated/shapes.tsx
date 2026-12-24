import type {ReactNode} from 'react';
import * as THREE from 'three';
import type {Polyhedron, Vec3} from '../geometry/polyhedra';
import {areaVector} from '../geometry/minkowski';
import {unit} from '../geometry/halfspaces';
import {triangulate} from '../geometry/szilassi';
import {Bars, EDGE, Skin, segmentsOf, Stage as KitStage} from './kit';
import type {Segment} from './kit';

export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const times = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const loop = (points: readonly Vec3[]): Segment[] => points.map((p, i) => [p, points[(i + 1) % points.length]]);

/** 直交する 3 つの向きを、画面の右・上・手前に向ける回転 */
export const facing = (right: Vec3, up: Vec3, front: Vec3) =>
  new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...right), new THREE.Vector3(...up), new THREE.Vector3(...front))).invert();

/** 遠くから見て、遠近のゆがみをほぼ無くした Stage。大きさは既定の Stage と同じ */
export const FlatStage = ({children}: {children: ReactNode}) => (
  <KitStage distance={60} y={0} fov={(2 * Math.atan((Math.tan((16 * Math.PI) / 180) * 7.6) / 60) * 180) / Math.PI}>{children}</KitStage>
);

/** 多角形の集まりを、1 つの不透明な表面として描く */
export const Shell = ({polygons, color}: {polygons: readonly (readonly Vec3[])[]; color: string}) => {
  const vertices = polygons.flat();
  let k = 0;
  const faces = polygons.map((p) => p.map(() => k++));
  return <Skin solid={{vertices, faces, edges: []}} color={color} />;
};

/** 不透明な多面体 */
export const Block = ({solid, color, edge = 0.012, edgeColor = EDGE}: {solid: Polyhedron; color: string; edge?: number; edgeColor?: string}) => (
  <>
    <Skin solid={solid} color={color} />
    <Bars segments={segmentsOf(solid)} radius={edge} color={edgeColor} />
  </>
);

/** へこみのある平らな多角形 */
export const Plate = ({points, color, opacity}: {points: readonly Vec3[]; color: string; opacity: number}) => {
  if (opacity <= 0.001) return null;
  const triangles = triangulate(points).map((t) => t.map((i) => points[i]));
  const solid = opacity > 0.99;
  const n = unit(areaVector(points));
  const position = new Float32Array(triangles.flat(2));
  const normal = new Float32Array(triangles.flatMap(() => [...n, ...n, ...n]));
  return (
    <mesh>
      <bufferGeometry key={position.length}>
        <bufferAttribute attach="attributes-position" args={[position, 3]} />
        <bufferAttribute attach="attributes-normal" args={[normal, 3]} />
      </bufferGeometry>
      <meshStandardMaterial key={solid ? 'solid' : 'clear'} color={color} emissive={color} emissiveIntensity={0.25} roughness={0.6} side={THREE.DoubleSide} transparent={!solid} opacity={solid ? 1 : opacity} depthWrite={solid} />
    </mesh>
  );
};

/** 矢印 */
export const Arrow = ({from, to, radius, color}: {from: Vec3; to: Vec3; radius: number; color: string}) => {
  const d = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  const length = d.length();
  if (length < 1e-3) return null;
  const u = d.clone().divideScalar(length);
  const head = Math.min(radius * 6, length * 0.45);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
  const neck = new THREE.Vector3(...from).addScaledVector(u, length - head);
  return (
    <>
      <Bars segments={[[from, neck.toArray() as Vec3]]} radius={radius} color={color} glow={0.2} />
      <mesh position={neck.clone().addScaledVector(u, head / 2)} quaternion={q}>
        <coneGeometry args={[radius * 2.6, head, 24]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} roughness={0.5} />
      </mesh>
    </>
  );
};
