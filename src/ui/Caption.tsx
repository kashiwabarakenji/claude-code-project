import {TEXT} from '../text';
import {COLORS} from '../theme';
import {DUAL} from '../timeline';
import {useMotion} from './motion';

/** 3D モデルの下に置く立体名 */
export const Caption = () => {
  const {progress} = useMotion();
  const dual = progress(DUAL.vertices.start, 24);
  const base = {
    position: 'absolute',
    bottom: 40,
    width: '100%',
    textAlign: 'center',
    fontSize: 36,
    fontWeight: 700,
    lineHeight: 1.3,
  } as const;
  return (
    <>
      <div style={{...base, color: COLORS.cyan, opacity: progress(5) * (1 - progress(DUAL.fadeCube, 20))}}>
        {TEXT.cube}
      </div>
      <div style={{...base, opacity: dual}}>
        <span style={{color: COLORS.cyan}}>{TEXT.cube}</span>
        <span style={{color: COLORS.muted, margin: '0 24px'}}>{TEXT.arrow}</span>
        <span style={{color: COLORS.orange}}>{TEXT.octahedron}</span>
      </div>
    </>
  );
};
