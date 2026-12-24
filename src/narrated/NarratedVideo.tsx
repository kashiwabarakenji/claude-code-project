import type {ReactNode} from 'react';
import {AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {fontFamily} from '../fonts';
import {COLORS} from '../theme';
import {ramp} from './parts';
import type {Line, Timeline} from './timeline';

export type SceneProps = {
  /** 場面が始まるフレーム */
  offset: number;
  /** 行 id の声が始まるフレーム（場面の先頭から数える）。at は行の中の位置 0〜1 */
  t: (id: string, at?: number) => number;
};
export type SceneView = (props: SceneProps) => React.JSX.Element;

const FADE = 10;

/** 場面の頭と終わりを暗転でつなぐ。動画の最初と最後は切らない */
const SceneFade = ({duration, first, last, children}: {duration: number; first: boolean; last: boolean; children: ReactNode}) => {
  const frame = useCurrentFrame();
  const fadeIn = first ? 1 : ramp(frame, 0, FADE);
  const fadeOut = last ? 1 : 1 - ramp(frame, duration - FADE, FADE);
  return <AbsoluteFill style={{opacity: Math.min(fadeIn, fadeOut)}}>{children}</AbsoluteFill>;
};

const Subtitles = ({lines}: {lines: readonly Line[]}) => {
  const frame = useCurrentFrame();
  const current = lines.find((l) => frame >= l.start - 4 && frame < l.start + l.voice + 12);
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

/** ナレーション・字幕・場面転換をまとめた動画の外枠。id は public/narration/<id>/ に対応する */
export const NarratedVideo = ({id, timeline, views}: {id: string; timeline: Timeline; views: Record<string, SceneView>}) => {
  const frame = useCurrentFrame();
  const {lines, scenes, line} = timeline;
  return (
    <AbsoluteFill style={{backgroundColor: COLORS.bg, color: COLORS.text, fontFamily}}>
      {scenes.map(({name, start, end}, i) => {
        const View = views[name];
        return (
          <Sequence key={name} name={name} from={start} durationInFrames={end - start}>
            <SceneFade duration={end - start} first={i === 0} last={i === scenes.length - 1}>
              <View offset={start} t={(l, at = 0) => Math.round(line(l).start + at * line(l).voice) - start} />
            </SceneFade>
          </Sequence>
        );
      })}
      <Subtitles lines={lines} />
      {/* 音声モデルのライセンス (CC BY 3.0) に基づく表示 */}
      <div
        style={{
          position: 'absolute',
          right: 40,
          top: 1030,
          fontSize: 20,
          color: COLORS.muted,
          opacity: ramp(frame, lines[lines.length - 1].start, 20),
        }}
      >
        音声：Open JTalk / HTS Voice “Mei” © Nagoya Institute of Technology (CC BY 3.0)
      </div>
      {lines.map((l) => (
        <Sequence key={l.id} name={`voice:${l.id}`} from={l.start} layout="none">
          <Html5Audio src={staticFile(`narration/${id}/${l.id}.mp3`)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
