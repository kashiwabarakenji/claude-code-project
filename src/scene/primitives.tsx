import {useMemo} from 'react';
import * as THREE from 'three';
import {faceCenter, sub} from '../geometry/polyhedra';
import type {Polyhedron, Vec3} from '../geometry/polyhedra';

type Look = {color: string; glow?: number};

const Surface = ({color, glow = 0}: Look) => (
  <meshStandardMaterial
    color={color}
    emissive={color}
    emissiveIntensity={0.25 + glow}
    roughness={0.45}
  />
);

export const Vertex = ({at, radius, ...look}: Look & {at: Vec3; radius: number}) =>
  radius <= 0.001 ? null : (
    <mesh position={[...at]}>
      <sphereGeometry args={[radius, 40, 28]} />
      <Surface {...look} />
    </mesh>
  );

const UP = new THREE.Vector3(0, 1, 0);

/** from から to へ progress (0〜1) の割合だけ伸びた円柱 */
export const EdgeBar = ({
  from,
  to,
  radius,
  progress = 1,
  ...look
}: Look & {from: Vec3; to: Vec3; radius: number; progress?: number}) => {
  const {quaternion, length, direction} = useMemo(() => {
    const d = new THREE.Vector3(...sub(to, from));
    const len = d.length();
    d.normalize();
    return {
      quaternion: new THREE.Quaternion().setFromUnitVectors(UP, d),
      length: len,
      direction: d,
    };
  }, [from, to]);
  if (progress <= 0.001) return null;
  const position = new THREE.Vector3(...from).addScaledVector(direction, (length * progress) / 2);
  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length * progress, 24]} />
      <Surface {...look} />
    </mesh>
  );
};

/** 半透明の面。面ごとに中心を原点に置くことで、three.js の奥行きソートを正しく効かせる */
export const FacePanel = ({
  solid,
  index,
  color,
  opacity,
  scale = 1,
}: {
  solid: Polyhedron;
  index: number;
  color: string;
  opacity: number;
  scale?: number;
}) => {
  const {center, positions, normals} = useMemo(() => {
    const c = faceCenter(solid, index);
    const pts = solid.faces[index].map((i) => sub(solid.vertices[i], c));
    const n = new THREE.Vector3(...c).normalize(); // 原点中心の正多面体なので面の法線と一致
    const triangles = pts.slice(2).flatMap((_, i) => [pts[0], pts[i + 1], pts[i + 2]]);
    return {
      center: c,
      positions: new Float32Array(triangles.flat()),
      normals: new Float32Array(triangles.flatMap(() => n.toArray())),
    };
  }, [solid, index]);
  if (opacity <= 0.001 || scale <= 0.001) return null;
  return (
    <mesh position={[...center]} scale={scale}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-normal" args={[normals, 3]} />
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
