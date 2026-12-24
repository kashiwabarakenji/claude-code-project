import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {fontFamily} from './fonts';
import {CAMERA, PolyhedronScene} from './scene/PolyhedronScene';
import {CANVAS_WIDTH, COLORS, VIDEO} from './theme';
import {Caption} from './ui/Caption';
import {Panel} from './ui/Panel';

export const PolyhedronVideo = () => (
  <AbsoluteFill style={{backgroundColor: COLORS.bg, color: COLORS.text, fontFamily}}>
    <div style={{position: 'absolute', inset: 0, width: CANVAS_WIDTH}}>
      {/* flat: トーンマッピングを切り、指定のアクセントカラーをそのまま出す */}
      <ThreeCanvas width={CANVAS_WIDTH} height={VIDEO.height} camera={CAMERA} flat>
        <PolyhedronScene />
      </ThreeCanvas>
      <Caption />
    </div>
    <Panel />
  </AbsoluteFill>
);
