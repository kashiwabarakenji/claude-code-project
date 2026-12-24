import type {CSSProperties, ReactNode} from 'react';
import {Easing, interpolate, spring, useVideoConfig} from 'remotion';
import {circumradius} from '../geometry/platonic';
import type {Polyhedron} from '../geometry/polyhedra';
import {EdgeBar, FacePanel, Vertex} from '../scene/primitives';
import {COLORS, PANEL_WIDTH} from '../theme';

export const CONTENT_LEFT = 24;
export const CONTENT_WIDTH = PANEL_WIDTH - CONTENT_LEFT - 72;
/** 字幕の上端。映像と解説はこれより上に収める */
export const STAGE_HEIGHT = 940;

export const ramp = (frame: number, start: number, duration = 18) =>
  interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

export const usePop = () => {
  const {fps} = useVideoConfig();
  return (frame: number, start: number, damping = 14) =>
    spring({frame: frame - start, fps, config: {damping, stiffness: 150, mass: 0.7}});
};

/** 下から浮かび上がるフェードイン */
export const Rise = ({
  frame,
  at,
  style,
  children,
}: {
  frame: number;
  at: number;
  style?: CSSProperties;
  children: ReactNode;
}) => {
  const p = ramp(frame, at, 20);
  return <div style={{...style, opacity: p, transform: `translateY(${(1 - p) * 20}px)`}}>{children}</div>;
};

export const Frac = ({n, d}: {n: ReactNode; d: ReactNode}) => (
  <span
    style={{
      display: 'inline-flex',
      flexDirection: 'column',
      alignItems: 'center',
      verticalAlign: 'middle',
      lineHeight: 1.12,
      margin: '0 0.12em',
    }}
  >
    <span style={{padding: '0 0.18em', borderBottom: '0.06em solid currentColor'}}>{n}</span>
    <span style={{padding: '0 0.18em'}}>{d}</span>
  </span>
);

/** 外接球の半径が size になるように描いた立体。太さは size によらず一定 */
export const Solid = ({
  solid,
  size,
  vertex = 0.05,
  edge = 0.02,
  faceOpacity = 0.2,
  faceColor = COLORS.blue,
}: {
  solid: Polyhedron;
  size: number;
  vertex?: number;
  edge?: number;
  faceOpacity?: number;
  faceColor?: string;
}) => {
  const scale = size / circumradius(solid);
  if (scale < 0.001) return null;
  return (
    <group scale={scale}>
      {solid.vertices.map((v, i) => (
        <Vertex key={i} at={v} radius={vertex / scale} color={COLORS.cyan} />
      ))}
      {solid.edges.map(([a, b], i) => (
        <EdgeBar
          key={i}
          from={solid.vertices[a]}
          to={solid.vertices[b]}
          radius={edge / scale}
          color="#cbd5e1"
        />
      ))}
      {solid.faces.map((_, i) => (
        <FacePanel key={i} solid={solid} index={i} color={faceColor} opacity={faceOpacity} />
      ))}
    </group>
  );
};

export const Lights = () => (
  <>
    <ambientLight intensity={1.1} />
    <directionalLight position={[3, 5, 6]} intensity={2} />
    <directionalLight position={[-5, -2, 3]} intensity={0.6} />
  </>
);

/** 根号。横線と記号がずれないように、記号も線で描く */
export const Sqrt = ({children}: {children: ReactNode}) => (
  <span style={{display: 'inline-block', position: 'relative', lineHeight: 1, padding: '0 0.05em 0 0.56em', whiteSpace: 'nowrap'}}>
    <svg viewBox="0 0 56 100" style={{position: 'absolute', left: 0, top: 0, width: '0.56em', height: '1em', overflow: 'visible'}}>
      <path d="M4 60 L14 54 L30 92 L52 7 H56" fill="none" stroke="currentColor" strokeWidth={6.5} strokeLinejoin="round" />
    </svg>
    <span style={{position: 'absolute', left: '0.55em', right: 0, top: '0.0375em', height: '0.065em', backgroundColor: 'currentColor'}} />
    {children}
  </span>
);

/** 下付きの文字 */
export const Sub = ({children}: {children: ReactNode}) => <span style={{fontSize: '0.62em', position: 'relative', top: '0.32em', marginLeft: '0.04em'}}>{children}</span>;

/** 上付きの文字 */
export const Sup = ({children}: {children: ReactNode}) => <span style={{fontSize: '0.62em', position: 'relative', top: '-0.52em', marginLeft: '0.04em'}}>{children}</span>;
