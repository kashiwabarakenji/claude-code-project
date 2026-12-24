import '@fontsource-variable/noto-sans';
import '@fontsource-variable/noto-sans-jp';
import {cancelRender, continueRender, delayRender} from 'remotion';

/** 日本語・英数字は Noto Sans JP、そこに含まれないギリシャ文字などは同系統の Noto Sans */
const NAMES = ['Noto Sans JP Variable', 'Noto Sans Variable'];
export const fontFamily = NAMES.map((n) => `'${n}'`).join(', ');

/**
 * フォントは npm パッケージから同梱しているので、レンダリング時に通信は不要。
 * 全サブセットの読み込みが終わるまで描画を待たせ、文字の欠けを防ぐ。
 */
const handle = delayRender('Noto Sans を読み込み中');
const faces = NAMES.map((name) => [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === name));
Promise.all(faces.flat().map((f) => f.load()))
  .then(() => {
    if (faces.some((f) => f.length === 0)) throw new Error('Noto Sans が見つかりません');
    continueRender(handle);
  })
  .catch(cancelRender);
