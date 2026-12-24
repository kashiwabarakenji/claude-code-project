import {Easing, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CUBE, OCTAHEDRON} from '../geometry/polyhedra';
import {COLORS} from '../theme';
import {COUNT, DUAL} from '../timeline';
import type {Sequence} from '../timeline';
import {EdgeBar, FacePanel, Vertex} from './primitives';

const FOV = 35;
const DISTANCE = 7.4;
/** 視点をわずかに下へずらし、モデルの下にキャプション用の余白をつくる */
const TARGET_Y = -0.28;

export const CAMERA = {
  fov: FOV,
  position: [0, TARGET_Y, DISTANCE] as [number, number, number],
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = {...clamp, easing: Easing.inOut(Easing.cubic)};

export const PolyhedronScene = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const pop = ({start, stagger}: Sequence, i: number) =>
    spring({frame: frame - start - i * stagger, fps, config: {damping: 13, stiffness: 160, mass: 0.7}});
  const grow = ({start, stagger}: Sequence, i: number, duration: number) =>
    interpolate(frame - start - i * stagger, [0, duration], [0, 1], ease);
  /** 出現直後に光り、すぐ落ち着く */
  const flash = ({start, stagger}: Sequence, i: number) =>
    interpolate(frame - start - i * stagger, [0, 5, 28], [0, 1, 0], clamp);

  const enter = spring({frame, fps, config: {damping: 200}, durationInFrames: 45});
  const dim = interpolate(frame, [COUNT.dim, COUNT.dim + 20], [0, 1], ease);
  const ghost = interpolate(frame, [DUAL.fadeCube, DUAL.fadeCube + 30], [0, 1], ease);

  const spin = 0.45 + frame * 0.0105;
  const tilt = 0.42 + 0.06 * Math.sin((frame / 900) * Math.PI * 2);

  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 5, 6]} intensity={2} />
      <directionalLight position={[-5, -2, 3]} intensity={0.6} />

      <group rotation={[tilt, 0, 0]} scale={0.88 + 0.12 * enter}>
        <group rotation={[0, spin, 0]}>
          {CUBE.vertices.map((v, i) => {
            const p = pop(COUNT.vertices, i);
            const lit = interpolateColors(Math.min(1, p), [0, 1], [
              interpolateColors(dim, [0, 1], [COLORS.cyan, COLORS.line]),
              COLORS.cyan,
            ]);
            const base = 0.09 - 0.02 * dim;
            return (
              <Vertex
                key={i}
                at={v}
                radius={(base + (0.125 - base) * p) * (1 - 0.5 * ghost)}
                color={interpolateColors(ghost, [0, 1], [lit, '#1d6478'])}
                glow={flash(COUNT.vertices, i)}
              />
            );
          })}

          {CUBE.edges.map(([a, b], i) => {
            const p = grow(COUNT.edges, i, 14);
            const from = CUBE.vertices[a];
            const to = CUBE.vertices[b];
            return (
              <group key={i}>
                <EdgeBar
                  from={from}
                  to={to}
                  radius={0.03 - 0.012 * Math.max(dim, ghost)}
                  color={interpolateColors(frame, [COUNT.dim, COUNT.dim + 20], [COLORS.muted, COLORS.line])}
                />
                <EdgeBar
                  from={from}
                  to={to}
                  progress={p}
                  radius={0.042 - 0.024 * ghost}
                  color={interpolateColors(ghost, [0, 1], [COLORS.text, '#1d6478'])}
                  glow={0.5 * flash(COUNT.edges, i) * (1 - ghost)}
                />
              </group>
            );
          })}

          {CUBE.faces.map((_, i) => {
            const intro = 0.1 * enter * (1 - dim);
            const counted = grow(COUNT.faces, i, 14);
            const hit = flash(DUAL.vertices, i);
            return (
              <group key={i}>
                <FacePanel solid={CUBE} index={i} color={COLORS.blue} opacity={intro} />
                <FacePanel
                  solid={CUBE}
                  index={i}
                  color={COLORS.blue}
                  scale={counted}
                  opacity={(0.24 + 0.4 * flash(COUNT.faces, i)) * (1 - ghost) + (0.035 + 0.16 * hit) * ghost}
                />
              </group>
            );
          })}

          {OCTAHEDRON.vertices.map((v, i) => (
            <Vertex
              key={i}
              at={v}
              radius={0.125 * pop(DUAL.vertices, i)}
              color={COLORS.orange}
              glow={0.6 * flash(DUAL.vertices, i)}
            />
          ))}
          {OCTAHEDRON.edges.map(([a, b], i) => (
            <EdgeBar
              key={i}
              from={OCTAHEDRON.vertices[a]}
              to={OCTAHEDRON.vertices[b]}
              progress={grow(DUAL.edges, i, 12)}
              radius={0.042}
              color="#fdba74"
            />
          ))}
          {OCTAHEDRON.faces.map((_, i) => (
            <FacePanel
              key={i}
              solid={OCTAHEDRON}
              index={i}
              color={COLORS.orange}
              scale={grow(DUAL.faces, i, 14)}
              opacity={0.36 + 0.35 * flash(DUAL.faces, i)}
            />
          ))}
        </group>
      </group>
    </>
  );
};
