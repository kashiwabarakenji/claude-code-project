/** 3D と右側 UI の同期はすべてこのファイルのフレーム番号で決まる */

/** count 個の要素を start から stagger フレームおきに出す */
export type Sequence = {start: number; stagger: number; count: number};

export const INTRO = {title: 15, formula: 50, legend: 100} as const;

export const COUNT = {
  dim: 240,
  vertices: {start: 262, stagger: 8, count: 8},
  edges: {start: 340, stagger: 6, count: 12},
  faces: {start: 424, stagger: 10, count: 6},
  equation: 505,
  result: 530,
} as const;

export const DUAL = {
  panelOut: 592,
  panelIn: 608,
  fadeCube: 600,
  vertices: {start: 628, stagger: 7, count: 6},
  edges: {start: 672, stagger: 3, count: 12},
  faces: {start: 712, stagger: 4, count: 8},
  swap: 756,
  equation: 800,
  result: 820,
} as const;

/** そのフレームまでに出現した要素数 */
export const countAt = (frame: number, {start, stagger, count}: Sequence) =>
  Math.min(count, Math.max(0, Math.floor((frame - start) / stagger) + 1));
