import type {CSSProperties} from 'react';
import {useCurrentFrame} from 'remotion';
import {PLATONIC} from '../../geometry/platonic';
import {CANVAS_WIDTH, COLORS} from '../../theme';
import {CONTENT_LEFT, CONTENT_WIDTH, Frac, ramp, Rise} from '../../narrated/parts';
import {line} from './timeline';

const RANGE = [3, 4, 5, 6, 7];
const CELL = {width: 168, height: 118, gap: 10};
const LEFT = 190;
const TOP = 190;
const HYPERBOLIC = '#a78bfa';

const kinds = [
  {test: (v: number) => v < 4, color: COLORS.cyan, label: '< 4：正多面体（球面）'},
  {test: (v: number) => v === 4, color: COLORS.orange, label: '= 4：平面の敷き詰め'},
  {test: (v: number) => v > 4, color: HYPERBOLIC, label: '> 4：双曲平面の敷き詰め'},
];

const axis: CSSProperties = {
  position: 'absolute',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 38,
  fontWeight: 700,
  color: COLORS.muted,
};

export const Grid = ({offset}: {offset: number}) => {
  const frame = useCurrentFrame();
  const i1 = line('ineq1').start - offset;
  const i2 = line('ineq2').start - offset;
  const i3 = line('ineq3').start - offset;
  const solved = i2 + 150; // 「3以上の整数の組は…」
  const x = (i: number) => LEFT + i * (CELL.width + CELL.gap);
  const y = (i: number) => TOP + i * (CELL.height + CELL.gap);
  const derivation: CSSProperties = {position: 'absolute', whiteSpace: 'nowrap', fontWeight: 700};
  const boxed = ramp(frame, i2 + 24, 16);

  return (
    <>
      <Rise frame={frame} at={8} style={{position: 'absolute', inset: 0}}>
        <div style={{...axis, left: x(0), width: x(4) + CELL.width - x(0), top: 76, height: 44, color: COLORS.text}}>
          p（面の角の数）
        </div>
        <div style={{...axis, left: 20, width: 100, top: y(0), height: y(4) + CELL.height - y(0), color: COLORS.text}}>
          <span style={{textAlign: 'center', lineHeight: 1.35}}>q<br /><span style={{fontSize: 28}}>頂点に<br />集まる<br />面の数</span></span>
        </div>
        {RANGE.map((n, i) => (
          <div key={n}>
            <div style={{...axis, left: x(i), width: CELL.width, top: 128, height: 54}}>{n}</div>
            <div style={{...axis, left: 126, width: 56, top: y(i), height: CELL.height}}>{n}</div>
          </div>
        ))}
        {RANGE.flatMap((q, row) =>
          RANGE.map((p, col) => {
            const value = (p - 2) * (q - 2);
            const kind = kinds.findIndex((k) => k.test(value));
            const {color} = kinds[kind];
            const solid = PLATONIC.find((s) => s.p === p && s.q === q);
            const order = PLATONIC.findIndex((s) => s.p === p && s.q === q);
            const start = [solved + order * 7, i3 + 6, i3 + 70][kind];
            const lit = ramp(frame, start, 14);
            const strength = [0.26, 0.24, 0.1][kind];
            return (
              <div
                key={`${p}-${q}`}
                style={{
                  position: 'absolute',
                  boxSizing: 'border-box',
                  left: x(col),
                  top: y(row),
                  width: CELL.width,
                  height: CELL.height,
                  borderRadius: 14,
                  overflow: 'hidden',
                  backgroundColor: 'rgba(148, 163, 184, 0.08)',
                }}
              >
                <div style={{position: 'absolute', inset: 0, backgroundColor: color, opacity: strength * lit}} />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    boxSizing: 'border-box',
                    border: `3px solid ${color}`,
                    borderRadius: 14,
                    opacity: kind === 2 ? 0.35 * lit : lit,
                  }}
                />
                <div
                  style={{
                    position: 'relative',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: 1.2,
                  }}
                >
                  <span style={{fontSize: 44, fontWeight: 900, opacity: ramp(frame, i2 + 40 + (row + col) * 6, 14)}}>
                    {value}
                  </span>
                  {solid ? (
                    <span style={{fontSize: 27, fontWeight: 700, color, opacity: lit}}>{solid.name}</span>
                  ) : null}
                </div>
              </div>
            );
          }),
        )}
      </Rise>
      <div style={{position: 'absolute', left: CANVAS_WIDTH + CONTENT_LEFT, top: 0, width: CONTENT_WIDTH}}>
        <Rise frame={frame} at={6} style={{...derivation, top: 110, fontSize: 50, fontWeight: 900}}>
          不等式にすると
        </Rise>
        <Rise frame={frame} at={i1 + 20} style={{...derivation, top: 222, fontSize: 46}}>
          q × 180°
          <span style={{fontSize: 60, fontWeight: 500, verticalAlign: 'middle'}}>(</span>1 − <Frac n="2" d="p" />
          <span style={{fontSize: 60, fontWeight: 500, verticalAlign: 'middle'}}>)</span> &lt; 360°
        </Rise>
        <Rise frame={frame} at={i1 + 50} style={{...derivation, top: 352, fontSize: 28, fontWeight: 500, color: COLORS.muted}}>
          正 p 角形の内角 × 枚数 ＜ 360°
        </Rise>
        <Rise frame={frame} at={i2 + 4} style={{...derivation, top: 420, fontSize: 46}}>
          ⇔ q (p − 2) &lt; 2p
        </Rise>
        <div
          style={{
            position: 'absolute',
            top: 520,
            width: CONTENT_WIDTH,
            height: 130,
            boxSizing: 'border-box',
            borderRadius: 20,
            border: `3px solid ${COLORS.yellow}`,
            backgroundColor: 'rgba(250, 204, 21, 0.12)',
            color: COLORS.yellow,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            whiteSpace: 'nowrap',
            fontSize: 60,
            fontWeight: 900,
            opacity: boxed,
            transform: `scale(${0.94 + 0.06 * boxed})`,
          }}
        >
          (p − 2)(q − 2) &lt; 4
        </div>
        {kinds.map(({label, color}, i) => (
          <Rise
            key={label}
            frame={frame}
            at={[solved, i3 + 6, i3 + 70][i]}
            style={{
              position: 'absolute',
              top: 700 + i * 62,
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              fontSize: 34,
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{width: 26, height: 26, borderRadius: 7, backgroundColor: color}} />
            {label}
          </Rise>
        ))}
      </div>
    </>
  );
};
