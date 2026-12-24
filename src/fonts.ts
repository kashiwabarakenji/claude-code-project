import '@fontsource-variable/noto-sans-jp';
import {cancelRender, continueRender, delayRender} from 'remotion';

const NAME = 'Noto Sans JP Variable';
export const fontFamily = `'${NAME}'`; // 代替フォントは指定しない（読み込み失敗を見逃さないため）

/**
 * フォントは npm パッケージから同梱しているので、レンダリング時に通信は不要。
 * 全サブセット（計 6MB 弱）の読み込みが終わるまで描画を待たせ、文字の欠けを防ぐ。
 */
const handle = delayRender('Noto Sans JP を読み込み中');
const faces = [...document.fonts].filter((f) => f.family.includes(NAME));
Promise.all(faces.map((f) => f.load()))
  .then((loaded) => {
    if (loaded.length === 0) throw new Error('Noto Sans JP が見つかりません');
    continueRender(handle);
  })
  .catch(cancelRender);
