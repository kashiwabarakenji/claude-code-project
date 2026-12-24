import type {ReactNode} from 'react';
import * as THREE from 'three';
import type {Vec3} from '../../geometry/polyhedra';
import {STAGE_HEIGHT} from '../../narrated/parts';
import {CANVAS_WIDTH, COLORS} from '../../theme';

/** 3D の群の置き方。図と、上に重ねる文字とで共有する */
export type Pose = {turn: THREE.Quaternion; scale: number; position?: Vec3};

export const euler = (x: number, y: number, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

/** Stage の既定のカメラで、点が画面のどこに見えるか */
export const project = (p: Vec3, {turn, scale, position = [0, 0, 0]}: Pose, distance = 7.6, y = -0.2) => {
  const camera = new THREE.PerspectiveCamera(32, CANVAS_WIDTH / STAGE_HEIGHT, 0.1, 100);
  camera.position.set(0, y, distance);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const v = new THREE.Vector3(...p).multiplyScalar(scale).applyQuaternion(turn).add(new THREE.Vector3(...position));
  const depth = v.distanceTo(camera.position);
  v.project(camera);
  return {x: ((v.x + 1) / 2) * CANVAS_WIDTH, y: ((1 - v.y) / 2) * STAGE_HEIGHT, depth};
};

export const Posed = ({pose, children}: {pose: Pose; children: ReactNode}) => (
  <group position={[...(pose.position ?? [0, 0, 0])]} quaternion={pose.turn} scale={pose.scale}>
    {children}
  </group>
);

export const Overlay = ({children}: {children: ReactNode}) => (
  <svg width={CANVAS_WIDTH} height={STAGE_HEIGHT} style={{position: 'absolute', left: 0, top: 0}}>
    {children}
  </svg>
);

/** 頂点に重ねる札 */
export const Tag = ({x, y, color, opacity = 1, size = 34, children}: {x: number; y: number; color: string; opacity?: number; size?: number; children: string}) => {
  const width = size * (0.62 * children.length + 0.9);
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <rect x={-width / 2} y={-size * 0.8} width={width} height={size * 1.6} rx={size * 0.5} fill={COLORS.bg} stroke={color} strokeWidth={4} />
      <text y={size * 0.36} textAnchor="middle" fontSize={size} fontWeight={900} fill={color}>{children}</text>
    </g>
  );
};

/** 二項係数 */
export const Binom = ({n, k}: {n: ReactNode; k: ReactNode}) => (
  <span style={{display: 'inline-flex', alignItems: 'center', verticalAlign: 'middle', margin: '0 0.06em'}}>
    <Paren />
    <span style={{display: 'inline-flex', flexDirection: 'column', alignItems: 'center', fontSize: '0.78em', lineHeight: 1.12, margin: '0 0.04em'}}>
      <span>{n}</span>
      <span>{k}</span>
    </span>
    <Paren flip />
  </span>
);
const Paren = ({flip = false}: {flip?: boolean}) => (
  <svg viewBox="0 0 20 100" style={{height: '1.75em', width: '0.35em', transform: flip ? 'scaleX(-1)' : undefined}}>
    <path d="M17 4 Q-5 50 17 96" fill="none" stroke="currentColor" strokeWidth={5.5} strokeLinecap="round" />
  </svg>
);
