export const COLORS = {
  bg: '#0f172a',
  text: '#f8fafc',
  muted: '#94a3b8',
  line: '#334155',
  cyan: '#22d3ee',
  orange: '#fb923c',
  yellow: '#facc15',
  blue: '#60a5fa',
} as const;

export const VIDEO = {width: 1920, height: 1080, fps: 30, durationInFrames: 900} as const;

/** 左 60% が 3D、右 40% が解説 */
export const CANVAS_WIDTH = 1152;
export const PANEL_WIDTH = VIDEO.width - CANVAS_WIDTH;
