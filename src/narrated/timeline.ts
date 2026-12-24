/** 映像のタイミングはすべて、ナレーション音声の実測の長さから決まる */
export const FPS = 30;
const LEAD_IN = 0.8;
const GAP = 0.45;
const SCENE_GAP = 1.0;
const TAIL = 2.0;
/** 場面は最初の行より少し早く始まる */
const PRE_ROLL = 18;

export type NarrationLine = {
  id: string;
  scene: string;
  /** 字幕 */
  text: string;
  /** 読み上げ用の文（省略時は text） */
  read?: string;
  /** 声が短くても確保する秒数 */
  min?: number;
};

export type Line = {
  id: string;
  scene: string;
  text: string;
  /** 声が始まるフレーム */
  start: number;
  /** 声の長さ */
  voice: number;
  /** 次の行が始まるフレーム */
  end: number;
};

export type Scene = {name: string; start: number; end: number};
export type Timeline = {lines: Line[]; scenes: Scene[]; duration: number; line: (id: string) => Line};

const f = (seconds: number) => Math.round(seconds * FPS);

export const buildTimeline = (narration: readonly NarrationLine[], durations: Record<string, number>): Timeline => {
  const lines: Line[] = [];
  let t = LEAD_IN;
  narration.forEach((n, i) => {
    const next = narration[i + 1];
    const gap = next === undefined ? TAIL : next.scene === n.scene ? GAP : SCENE_GAP;
    const length = Math.max(durations[n.id], n.min ?? 0) + gap;
    lines.push({
      id: n.id,
      scene: n.scene,
      text: n.text,
      start: f(t),
      voice: f(durations[n.id]),
      end: f(t + length),
    });
    t += length;
  });
  const duration = lines[lines.length - 1].end;
  const scenes = [...new Set(lines.map((l) => l.scene))].map((name, i) => {
    const own = lines.filter((l) => l.scene === name);
    const last = own[own.length - 1];
    return {
      name,
      start: i === 0 ? 0 : own[0].start - PRE_ROLL,
      end: last.end === duration ? duration : last.end - PRE_ROLL,
    };
  });
  const line = (id: string) => {
    const found = lines.find((l) => l.id === id);
    if (!found) throw new Error(`ナレーションに ${id} がありません`);
    return found;
  };
  return {lines, scenes, duration, line};
};
