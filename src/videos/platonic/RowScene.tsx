import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame} from 'remotion';
import {PLATONIC} from '../../geometry/platonic';
import {COLORS, VIDEO} from '../../theme';
import {Lights, ramp, Rise, Solid, usePop} from '../../narrated/parts';
import {line} from './timeline';

const FOV = 20;
const DISTANCE = 20;
const CANVAS = {top: 210, height: 380};
const PIXELS_PER_UNIT = CANVAS.height / 2 / (Math.tan((FOV * Math.PI) / 360) * DISTANCE);
const SPACING = 360 / PIXELS_PER_UNIT;
/** 双対どうしが隣り合う順に並んでいる（PLATONIC の並び） */
const centerX = (i: number) => VIDEO.width / 2 + (i - 2) * 360;

const Row = ({frame, start}: {frame: number; start: (i: number) => number}) => {
  const pop = usePop();
  return (
    <div style={{position: 'absolute', left: 0, top: CANVAS.top}}>
      <ThreeCanvas
        width={VIDEO.width}
        height={CANVAS.height}
        camera={{fov: FOV, position: [0, 0, DISTANCE]}}
        flat
      >
        <Lights />
        {PLATONIC.map(({name, solid}, i) => (
          <group key={name} position={[(i - 2) * SPACING, 0, 0]} rotation={[0.4, 0, 0]}>
            <group rotation={[0, 0.4 + i * 0.5 + frame * 0.012, 0]}>
              <Solid
                solid={solid}
                size={2.4 * pop(frame, start(i))}
                vertex={0.13}
                edge={0.05}
                faceOpacity={0.22}
              />
            </group>
          </group>
        ))}
      </ThreeCanvas>
    </div>
  );
};

const title = {
  position: 'absolute',
  width: '100%',
  textAlign: 'center',
  fontWeight: 900,
  lineHeight: 1.3,
  whiteSpace: 'nowrap',
} as const;

export const Intro = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <Row frame={frame} start={(i) => 4 + i * 12} />
      <Rise frame={frame} at={line('intro1').start} style={{...title, top: 660, fontSize: 52}}>
        正多面体は、たった <span style={{color: COLORS.yellow, fontSize: 76}}>5</span> 種類
      </Rise>
      <Rise frame={frame} at={line('intro2').start - 4} style={{...title, top: 780, fontSize: 84, color: COLORS.yellow}}>
        なぜ？
      </Rise>
    </>
  );
};

/** 立体 i と i+1 を結ぶ「双対」の括弧 */
const DualBracket = ({i, p}: {i: number; p: number}) => (
  <div style={{position: 'absolute', top: 806, left: centerX(i), width: 360, opacity: p}}>
    <div style={{height: 22, border: `4px solid ${COLORS.yellow}`, borderTop: 'none', borderRadius: '0 0 12px 12px'}} />
    <div style={{textAlign: 'center', color: COLORS.yellow, fontSize: 32, fontWeight: 700, marginTop: 8}}>双対</div>
  </div>
);

export const Finale = ({offset}: {offset: number}) => {
  const frame = useCurrentFrame();
  const pop = usePop();
  const t = (id: 'fin1' | 'fin2' | 'fin3') => line(id).start - offset;
  const appear = (i: number) => t('fin1') + 70 + i * 14;
  const dual = ramp(frame, t('fin2'), 20);
  const last = pop(frame, t('fin3'));
  return (
    <>
      <div style={{...title, top: 84, fontSize: 60, opacity: 1 - ramp(frame, t('fin3') - 12, 12)}}>
        <Rise frame={frame} at={0}>5つの組は、すべて実在する</Rise>
      </div>
      <div
        style={{
          ...title,
          top: 76,
          fontSize: 72,
          color: COLORS.yellow,
          opacity: Math.min(1, last),
          transform: `scale(${0.85 + 0.15 * last})`,
        }}
      >
        正多面体は、ちょうど 5 種類
      </div>
      <Row frame={frame + 60} start={(i) => appear(i) + 60} />
      {PLATONIC.map(({name, p, q, solid}, i) => (
        <Rise
          key={name}
          frame={frame}
          at={appear(i)}
          style={{
            position: 'absolute',
            left: centerX(i) - 180,
            top: 600,
            width: 360,
            textAlign: 'center',
            whiteSpace: 'nowrap',
          }}
        >
          <div style={{fontSize: 38, fontWeight: 700, lineHeight: 1.3}}>{name}</div>
          <div style={{fontSize: 48, fontWeight: 900, lineHeight: 1.35, color: COLORS.yellow}}>
            {`{ ${p}, ${q} }`}
          </div>
          <div style={{fontSize: 27, fontWeight: 500, lineHeight: 1.5, color: COLORS.muted, whiteSpace: 'pre'}}>
            {`V=${solid.vertices.length}  E=${solid.edges.length}  F=${solid.faces.length}`}
          </div>
        </Rise>
      ))}
      <DualBracket i={1} p={dual} />
      <DualBracket i={3} p={dual} />
      <div
        style={{
          position: 'absolute',
          left: centerX(0) - 180,
          width: 360,
          top: 836,
          textAlign: 'center',
          color: COLORS.yellow,
          fontSize: 32,
          fontWeight: 700,
          opacity: ramp(frame, t('fin2') + 75, 20),
        }}
      >
        自分自身と双対
      </div>
    </>
  );
};
