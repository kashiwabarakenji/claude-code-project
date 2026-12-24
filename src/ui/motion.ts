import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const useMotion = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {
    frame,
    /** 0→1 のなめらかな進行度 */
    progress: (start: number, duration = 20) =>
      interpolate(frame, [start, start + duration], [0, 1], {
        ...clamp,
        easing: Easing.inOut(Easing.cubic),
      }),
    /** 少し下から浮かび上がるフェードイン */
    fadeUp: (start: number) => {
      const p = spring({frame: frame - start, fps, config: {damping: 200}, durationInFrames: 28});
      return {opacity: p, transform: `translateY(${(1 - p) * 24}px)`};
    },
    pop: (start: number) =>
      spring({frame: frame - start, fps, config: {damping: 11, stiffness: 150, mass: 0.7}}),
  };
};
