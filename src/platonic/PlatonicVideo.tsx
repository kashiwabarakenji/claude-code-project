import {AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {fontFamily} from '../fonts';
import {COLORS} from '../theme';
import {Define} from './DefineScene';
import {Euler} from './EulerScene';
import {Fold} from './FoldScene';
import {Grid} from './GridScene';
import {ramp} from './parts';
import {Finale, Intro} from './RowScene';
import {DURATION, line, LINES, SCENES} from './timeline';
import type {SceneName} from './timeline';

const SCENE_VIEWS: Record<SceneName, (props: {offset: number}) => React.JSX.Element> = {
  intro: Intro,
  define: Define,
  fold: Fold,
  grid: Grid,
  euler: Euler,
  finale: Finale,
};

const FADE = 10;

/** 場面の頭と終わりを暗転でつなぐ。動画の最初と最後は切らない */
const SceneFade = ({duration, first, last, children}: {duration: number; first: boolean; last: boolean; children: React.ReactNode}) => {
  const frame = useCurrentFrame();
  const fadeIn = first ? 1 : ramp(frame, 0, FADE);
  const fadeOut = last ? 1 : 1 - ramp(frame, duration - FADE, FADE);
  return <AbsoluteFill style={{opacity: Math.min(fadeIn, fadeOut)}}>{children}</AbsoluteFill>;
};

const Subtitles = () => {
  const frame = useCurrentFrame();
  const current = LINES.find((l) => frame >= l.start - 4 && frame < l.start + l.voice + 12);
  if (!current) return null;
  const inOut = Math.min(ramp(frame, current.start - 4, 6), 1 - ramp(frame, current.start + current.voice + 6, 6));
  return (
    <div
      style={{
        position: 'absolute',
        top: 962,
        width: '100%',
        textAlign: 'center',
        fontSize: 36,
        fontWeight: 500,
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
        opacity: inOut,
      }}
    >
      {current.text}
    </div>
  );
};

export const PlatonicVideo = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: COLORS.bg, color: COLORS.text, fontFamily}}>
      {SCENES.map(({name, start, end}) => {
        const View = SCENE_VIEWS[name];
        return (
          <Sequence key={name} name={name} from={start} durationInFrames={end - start}>
            <SceneFade duration={end - start} first={name === 'intro'} last={name === 'finale'}>
              <View offset={start} />
            </SceneFade>
          </Sequence>
        );
      })}
      <Subtitles />
      {/* 音声モデルのライセンス (CC BY 3.0) に基づく表示 */}
      <div
        style={{
          position: 'absolute',
          right: 40,
          top: 1030,
          fontSize: 20,
          color: COLORS.muted,
          opacity: ramp(frame, line('fin3').start, 20),
        }}
      >
        音声：Open JTalk / HTS Voice “Mei” © Nagoya Institute of Technology (CC BY 3.0)
      </div>
      {LINES.map(({id, start}) => (
        <Sequence key={id} name={`voice:${id}`} from={start} layout="none">
          <Html5Audio src={staticFile(`narration/${id}.mp3`)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

export {DURATION};
