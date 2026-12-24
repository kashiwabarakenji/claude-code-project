import durations from './durations.json';
import narration from './narration.json';

/** 映像のタイミングはすべて、ナレーション音声の実測の長さから決まる */
export const FPS = 30;
const LEAD_IN = 0.8;
const GAP = 0.45;
const SCENE_GAP = 1.0;
const TAIL = 2.0;

export type SceneName = 'intro' | 'define' | 'fold' | 'grid' | 'euler' | 'finale';
export type LineId = keyof typeof durations;
export type Line = {
  id: LineId;
  scene: SceneName;
  text: string;
  /** 声が始まるフレーム */
  start: number;
  /** 声の長さ */
  voice: number;
  /** 次の行が始まるフレーム */
  end: number;
};

const f = (seconds: number) => Math.round(seconds * FPS);

export const LINES: readonly Line[] = (() => {
  const lines: Line[] = [];
  let t = LEAD_IN;
  narration.forEach((n, i) => {
    const id = n.id as LineId;
    const next = narration[i + 1];
    const gap = next === undefined ? TAIL : next.scene === n.scene ? GAP : SCENE_GAP;
    const length = Math.max(durations[id], n.min ?? 0) + gap;
    lines.push({
      id,
      scene: n.scene as SceneName,
      text: n.text,
      start: f(t),
      voice: f(durations[id]),
      end: f(t + length),
    });
    t += length;
  });
  return lines;
})();

export const DURATION = LINES[LINES.length - 1].end;

export const line = (id: LineId) => LINES.find((l) => l.id === id)!;

/** 場面は最初の行より少し早く始まり、次の場面の直前まで続く */
const PRE_ROLL = 18;
export const SCENES = (['intro', 'define', 'fold', 'grid', 'euler', 'finale'] as const).map((name) => {
  const own = LINES.filter((l) => l.scene === name);
  const last = own[own.length - 1];
  const start = name === 'intro' ? 0 : own[0].start - PRE_ROLL;
  const end = last.end === DURATION ? DURATION : last.end - PRE_ROLL;
  return {name, start, end};
});
