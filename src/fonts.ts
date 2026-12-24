import '@fontsource-variable/noto-sans-jp';
import {cancelRender, continueRender, delayRender} from 'remotion';
import {TEXT} from './text';

const NAME = 'Noto Sans JP Variable';
export const fontFamily = `'${NAME}'`; // 代替フォントは指定しない（読み込み失敗を見逃さないため）

/**
 * フォントは npm パッケージから同梱しているので、レンダリング時に通信は不要。
 * TEXT の文字を含むサブセットの読み込みが終わるまで、描画を待たせる。
 */
const handle = delayRender('Noto Sans JP を読み込み中');
document.fonts
  .load(`700 40px '${NAME}'`, JSON.stringify(TEXT))
  .then((faces) => {
    if (faces.length === 0) throw new Error('Noto Sans JP を読み込めませんでした');
    continueRender(handle);
  })
  .catch(cancelRender);
