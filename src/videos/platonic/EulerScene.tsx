import {ThreeCanvas} from '@remotion/three';
import type {CSSProperties} from 'react';
import {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {circumradius, DODECAHEDRON} from '../../geometry/platonic';
import {EdgeBar, FacePanel, Vertex} from '../../scene/primitives';
import {CANVAS_WIDTH, COLORS} from '../../theme';
import {CONTENT_LEFT, CONTENT_WIDTH, Frac, Lights, ramp, Rise, STAGE_HEIGHT} from '../../narrated/parts';
import {line} from './timeline';

const SOLID = DODECAHEDRON;
const EDGE = 0;
const [A, B] = SOLID.edges[EDGE];
const SIDES = SOLID.faces.flatMap((f, i) => (f.includes(A) && f.includes(B) ? [i] : []));
const SCALE = 1.6 / circumradius(SOLID);

export const Euler = ({offset}: {offset: number}) => {
  const frame = useCurrentFrame();
  const t = (id: 'eul1' | 'eul2' | 'eul3' | 'eul4') => line(id).start - offset;
  // 注目する辺を正面に、横向きに置く
  const facing = useMemo(() => {
    const a = new THREE.Vector3(...SOLID.vertices[A]);
    const b = new THREE.Vector3(...SOLID.vertices[B]);
    const z = a.clone().add(b).normalize();
    const x = b.clone().sub(a).normalize();
    const basis = new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z);
    return new THREE.Quaternion().setFromRotationMatrix(basis).invert();
  }, []);
  const edge = ramp(frame, t('eul2'), 14);
  const faces = ramp(frame, t('eul2') + 18, 16);
  const ends = ramp(frame, t('eul2') + 45, 16);
  const step: CSSProperties = {position: 'absolute', whiteSpace: 'nowrap', fontWeight: 700, fontSize: 50};
  const boxed = ramp(frame, t('eul3') + 90, 16);

  return (
    <>
      <ThreeCanvas width={CANVAS_WIDTH} height={STAGE_HEIGHT} camera={{fov: 32, position: [0, -0.25, 7.8]}} flat>
        <Lights />
        <group rotation={[0.3 + 0.1 * Math.sin(frame / 60), 0.45 * Math.sin(frame / 75), 0.25]} scale={SCALE}>
          <group quaternion={facing}>
            {SOLID.vertices.map((v, i) => {
              const hit = i === A || i === B ? ends : 0;
              return (
                <Vertex
                  key={i}
                  at={v}
                  radius={(0.055 + 0.055 * hit) / SCALE}
                  color={hit > 0.5 ? COLORS.orange : COLORS.cyan}
                  glow={0.4 * hit}
                />
              );
            })}
            {SOLID.edges.map(([a, b], i) => (
              <EdgeBar
                key={i}
                from={SOLID.vertices[a]}
                to={SOLID.vertices[b]}
                radius={(0.022 + (i === EDGE ? 0.022 * edge : 0)) / SCALE}
                color={i === EDGE && edge > 0.5 ? COLORS.yellow : '#94a3b8'}
              />
            ))}
            {SOLID.faces.map((_, i) => (
              <FacePanel
                key={i}
                solid={SOLID}
                index={i}
                color={COLORS.blue}
                opacity={0.13 + (SIDES.includes(i) ? 0.45 * faces : 0)}
              />
            ))}
          </group>
        </group>
      </ThreeCanvas>
      <Rise
        frame={frame}
        at={14}
        style={{position: 'absolute', top: 856, width: CANVAS_WIDTH, textAlign: 'center', fontSize: 34, fontWeight: 700, whiteSpace: 'pre'}}
      >
        例：正十二面体 {'{ 5, 3 }'}
        <span style={{color: COLORS.muted}}>{'   V = 20, E = 30, F = 12'}</span>
      </Rise>
      <div style={{position: 'absolute', left: CANVAS_WIDTH + CONTENT_LEFT, top: 0, width: CONTENT_WIDTH}}>
        <Rise frame={frame} at={6} style={{...step, top: 110, fontWeight: 900}}>
          オイラーの定理から
        </Rise>
        <Rise frame={frame} at={t('eul1') + 30} style={{...step, top: 222}}>
          V − E + F = 2
        </Rise>
        <Rise frame={frame} at={t('eul2') + 100} style={{...step, top: 318}}>
          <span style={{color: COLORS.blue}}>pF</span> = <span style={{color: COLORS.yellow}}>2E</span> ={' '}
          <span style={{color: COLORS.orange}}>qV</span>
        </Rise>
        <Rise frame={frame} at={t('eul3')} style={{...step, top: 424, fontSize: 48}}>
          <Frac n="1" d="p" /> + <Frac n="1" d="q" /> = <Frac n="1" d="2" /> + <Frac n="1" d="E" />
          <span style={{color: COLORS.yellow}}> &gt; <Frac n="1" d="2" /></span>
        </Rise>
        <div
          style={{
            position: 'absolute',
            top: 602,
            width: CONTENT_WIDTH,
            height: 124,
            boxSizing: 'border-box',
            borderRadius: 20,
            border: `3px solid ${COLORS.yellow}`,
            backgroundColor: 'rgba(250, 204, 21, 0.12)',
            color: COLORS.yellow,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            whiteSpace: 'nowrap',
            fontSize: 54,
            fontWeight: 900,
            opacity: boxed,
            transform: `scale(${0.94 + 0.06 * boxed})`,
          }}
        >
          ⇔ (p − 2)(q − 2) &lt; 4
        </div>
        <Rise frame={frame} at={t('eul4')} style={{...step, top: 772, fontSize: 36, lineHeight: 1.5}}>
          長さ・角度は不要。<br />つながり方だけで決まる
        </Rise>
      </div>
    </>
  );
};
