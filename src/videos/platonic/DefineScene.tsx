import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame} from 'remotion';
import {CUBE} from '../../geometry/polyhedra';
import {EdgeBar, FacePanel, Vertex} from '../../scene/primitives';
import {CANVAS_WIDTH, COLORS} from '../../theme';
import {CONTENT_LEFT, CONTENT_WIDTH, Lights, ramp, Rise, STAGE_HEIGHT} from '../../narrated/parts';
import {line} from './timeline';

const CORNER = 1; // (1, 1, 1)
const AROUND = CUBE.faces.flatMap((f, i) => (f.includes(CORNER) ? [i] : []));

export const Define = ({offset}: {offset: number}) => {
  const frame = useCurrentFrame();
  const d1 = line('def1').start - offset;
  const d2 = line('def2').start - offset;
  const d3 = line('def3').start - offset;
  const facesOn = d1 + 60;
  const cornerOn = d1 + 130;
  const corner = ramp(frame, cornerOn, 15);

  const conditions = [
    {at: facesOn - 6, body: <>すべての面が合同な<b style={{color: COLORS.blue}}> 正 p 角形</b></>},
    {at: cornerOn - 6, body: <>どの頂点にも<b style={{color: COLORS.orange}}> q 枚 </b>の面が集まる</>},
    {at: d1 + 215, body: <>凸である</>},
  ];

  return (
    <>
      <ThreeCanvas
        width={CANVAS_WIDTH}
        height={STAGE_HEIGHT}
        camera={{fov: 35, position: [0, 0, 7.2]}}
        flat
      >
        <Lights />
        <group rotation={[0.5, 0, 0]}>
          <group rotation={[0, -Math.PI / 4 + 0.38 * Math.sin(frame / 55), 0]}>
            {CUBE.vertices.map((v, i) => (
              <Vertex
                key={i}
                at={v}
                radius={i === CORNER ? 0.09 + 0.07 * corner : 0.09}
                color={i === CORNER && corner > 0.5 ? COLORS.orange : COLORS.cyan}
                glow={i === CORNER ? 0.4 * corner : 0}
              />
            ))}
            {CUBE.edges.map(([a, b], i) => (
              <EdgeBar key={i} from={CUBE.vertices[a]} to={CUBE.vertices[b]} radius={0.032} color="#cbd5e1" />
            ))}
            {CUBE.faces.map((_, i) => {
              const lit = ramp(frame, facesOn + i * 6, 12);
              const k = AROUND.indexOf(i);
              const counted = k < 0 ? 0 : ramp(frame, cornerOn + 12 + k * 12, 14);
              return (
                <group key={i}>
                  <FacePanel solid={CUBE} index={i} color={COLORS.blue} opacity={(0.08 + 0.2 * lit) * (1 - counted)} />
                  <FacePanel solid={CUBE} index={i} color={COLORS.orange} opacity={0.42 * counted} />
                </group>
              );
            })}
          </group>
        </group>
      </ThreeCanvas>
      <div style={{position: 'absolute', left: CANVAS_WIDTH + CONTENT_LEFT, top: 0, width: CONTENT_WIDTH}}>
        <Rise frame={frame} at={6} style={{position: 'absolute', top: 120, fontSize: 60, fontWeight: 900, whiteSpace: 'nowrap'}}>
          正多面体とは
        </Rise>
        {conditions.map(({at, body}, i) => (
          <Rise
            key={i}
            frame={frame}
            at={at}
            style={{
              position: 'absolute',
              top: 250 + i * 96,
              width: CONTENT_WIDTH,
              height: 80,
              display: 'flex',
              alignItems: 'center',
              whiteSpace: 'pre',
              fontSize: 38,
              fontWeight: 500,
            }}
          >
            <span style={{color: COLORS.muted, width: 56, fontWeight: 700}}>{i + 1}</span>
            <span>{body}</span>
          </Rise>
        ))}
        <Rise frame={frame} at={d2} style={{position: 'absolute', top: 585, width: CONTENT_WIDTH, whiteSpace: 'nowrap'}}>
          <span style={{fontSize: 96, fontWeight: 900, color: COLORS.yellow}}>{'{ p, q }'}</span>
          <span style={{fontSize: 30, color: COLORS.muted, marginLeft: 32}}>シュレーフリ記号</span>
        </Rise>
        <Rise frame={frame} at={d3} style={{position: 'absolute', top: 755, fontSize: 48, fontWeight: 700, whiteSpace: 'nowrap'}}>
          立方体 ＝ <span style={{color: COLORS.yellow}}>{'{ 4, 3 }'}</span>
        </Rise>
      </div>
    </>
  );
};
