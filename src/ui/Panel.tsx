import type {CSSProperties} from 'react';
import {CUBE} from '../geometry/polyhedra';
import {TEXT} from '../text';
import {CANVAS_WIDTH, COLORS, PANEL_WIDTH} from '../theme';
import {COUNT, countAt, DUAL, INTRO} from '../timeline';
import {useMotion} from './motion';

const CONTENT_WIDTH = PANEL_WIDTH - 24 - 72;
const ROW_COLORS = [COLORS.cyan, COLORS.text, COLORS.blue];

const at = (top: number): CSSProperties => ({position: 'absolute', top, left: 0, width: CONTENT_WIDTH});
const heading: CSSProperties = {fontSize: 62, fontWeight: 900, lineHeight: 1.3, whiteSpace: 'nowrap'};

/** 「8 − 12 + 6 = 2」。左辺を見せてから「= 2」を強調する */
const Equation = ({sum, start, result}: {sum: string; start: number; result: number}) => {
  const {fadeUp, pop, progress} = useMotion();
  const p = pop(result);
  const on = progress(result, 12);
  return (
    <div style={{...at(810), ...fadeUp(start)}}>
      <div
        style={{
          height: 140,
          borderRadius: 20,
          border: `3px solid rgba(250, 204, 21, ${0.25 + 0.75 * on})`,
          backgroundColor: `rgba(250, 204, 21, ${0.12 * on})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 22,
          fontSize: 76,
          fontWeight: 900,
          whiteSpace: 'nowrap',
          transform: `scale(${1 + 0.05 * Math.sin(Math.PI * Math.min(1, p))})`,
        }}
      >
        <span>{sum}</span>
        <span style={{color: COLORS.yellow, opacity: on, transform: `scale(${0.5 + 0.5 * p})`}}>
          {TEXT.equalsTwo}
        </span>
      </div>
    </div>
  );
};

const EulerPanel = () => {
  const {frame, fadeUp, pop, progress} = useMotion();
  const sequences = [COUNT.vertices, COUNT.edges, COUNT.faces];
  return (
    <div style={{opacity: 1 - progress(DUAL.panelOut, 14)}}>
      <div style={{...at(120), ...heading, ...fadeUp(INTRO.title)}}>{TEXT.title}</div>
      <div
        style={{
          ...at(222),
          ...fadeUp(INTRO.formula),
          color: COLORS.yellow,
          fontSize: 92,
          fontWeight: 900,
          lineHeight: 1.3,
          whiteSpace: 'nowrap',
        }}
      >
        {TEXT.formula}
      </div>
      {TEXT.rows.map(({symbol, label}, i) => {
        const seq = sequences[i];
        const n = countAt(frame, seq);
        const end = seq.start + (seq.count - 1) * seq.stagger;
        const active = progress(seq.start - 10, 12) * (1 - progress(end + 14, 14));
        const done = pop(end);
        return (
          <div key={symbol} style={{...at(410 + i * 126), ...fadeUp(INTRO.legend + i * 10)}}>
            <div
              style={{
                height: 112,
                borderRadius: 16,
                backgroundColor: `rgba(148, 163, 184, ${0.07 + 0.13 * active})`,
                display: 'flex',
                alignItems: 'center',
                padding: '0 32px',
                fontWeight: 900,
                fontSize: 72,
                lineHeight: 1,
              }}
            >
              <span style={{width: 190, fontSize: 40, fontWeight: 700}}>{label}</span>
              <span style={{width: 84, color: ROW_COLORS[i]}}>{symbol}</span>
              <span style={{width: 84, opacity: progress(seq.start - 4, 8)}}>{TEXT.equals}</span>
              <span
                style={{
                  color: ROW_COLORS[i],
                  opacity: n > 0 ? 1 : 0,
                  display: 'inline-block',
                  transformOrigin: 'left center',
                  transform: `scale(${1 + 0.3 * Math.sin(Math.PI * Math.min(1, done))})`,
                }}
              >
                {n}
              </span>
            </div>
          </div>
        );
      })}
      <Equation sum={TEXT.cubeSum} start={COUNT.equation} result={COUNT.result} />
    </div>
  );
};

const ROW_TOP = 420;
const ROW_HEIGHT = 116;
const COL = {label: 0, cube: 170, link: 320, octa: 522, width: 150} as const;
const CUBE_COUNTS = [CUBE.vertices.length, CUBE.edges.length, CUBE.faces.length];

const DualPanel = () => {
  const {frame, fadeUp, pop, progress} = useMotion();
  const sequences = [DUAL.vertices, DUAL.edges, DUAL.faces];
  const cell = (left: number, row: number): CSSProperties => ({
    position: 'absolute',
    left,
    top: ROW_TOP + row * ROW_HEIGHT,
    width: COL.width,
    height: ROW_HEIGHT,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 76,
    fontWeight: 900,
    lineHeight: 1,
  });
  const columnHead = (left: number, color: string): CSSProperties => ({
    position: 'absolute',
    left: left - 20,
    top: 350,
    width: COL.width + 40,
    textAlign: 'center',
    whiteSpace: 'nowrap',
    fontSize: 36,
    fontWeight: 700,
    color,
  });
  const middle = (row: number) => ROW_HEIGHT * (row + 0.5);
  // [立方体の行, 正八面体の行, 色]。V と F は交差し、E は変わらない
  const links = [
    {from: 1, to: 1, color: '#64748b', start: DUAL.swap},
    {from: 0, to: 2, color: COLORS.yellow, start: DUAL.swap + 6},
    {from: 2, to: 0, color: COLORS.yellow, start: DUAL.swap + 14},
  ];
  const linkWidth = COL.octa - COL.link;
  return (
    <>
      <div style={{...at(120), ...heading, ...fadeUp(DUAL.panelIn)}}>{TEXT.dualTitle}</div>
      <div
        style={{
          ...at(228),
          ...fadeUp(DUAL.panelIn + 10),
          fontSize: 42,
          fontWeight: 700,
          lineHeight: 1.4,
          whiteSpace: 'pre',
        }}
      >
        {TEXT.dualLead}
        <span style={{color: COLORS.yellow}}>{TEXT.dualVF.join('')}</span>
        {TEXT.dualTail}
      </div>
      <div style={{position: 'absolute', inset: 0, ...fadeUp(DUAL.panelIn + 16)}}>
        <div style={columnHead(COL.cube, COLORS.cyan)}>{TEXT.cube}</div>
        <div style={columnHead(COL.octa, COLORS.orange)}>{TEXT.octahedron}</div>
        {TEXT.rows.map(({symbol, label}, row) => {
          const seq = sequences[row];
          const n = countAt(frame, seq);
          const done = pop(seq.start + (seq.count - 1) * seq.stagger);
          return (
            <div key={symbol}>
              <div style={{...cell(COL.label, row), justifyContent: 'flex-start', gap: 16, fontSize: 48}}>
                {symbol}
                <span style={{fontSize: 30, fontWeight: 500, color: COLORS.muted}}>{label}</span>
              </div>
              <div style={{...cell(COL.cube, row), color: COLORS.cyan}}>{CUBE_COUNTS[row]}</div>
              <div
                style={{
                  ...cell(COL.octa, row),
                  color: COLORS.orange,
                  opacity: n > 0 ? 1 : 0,
                  transform: `scale(${1 + 0.25 * Math.sin(Math.PI * Math.min(1, done))})`,
                }}
              >
                {n}
              </div>
            </div>
          );
        })}
        <svg
          width={linkWidth}
          height={ROW_HEIGHT * 3}
          style={{position: 'absolute', left: COL.link, top: ROW_TOP}}
        >
          {links.map(({from, to, color, start}) => {
            const p = progress(start, 24);
            const x0 = 8;
            const x1 = linkWidth - 8;
            return p === 0 ? null : (
              <line
                key={from}
                x1={x0}
                y1={middle(from)}
                x2={x0 + (x1 - x0) * p}
                y2={middle(from) + (middle(to) - middle(from)) * p}
                stroke={color}
                strokeWidth={5}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      </div>
      <Equation sum={TEXT.dualSum} start={DUAL.equation} result={DUAL.result} />
    </>
  );
};

export const Panel = () => {
  const {frame} = useMotion();
  return (
    <div style={{position: 'absolute', left: CANVAS_WIDTH + 24, top: 0, width: CONTENT_WIDTH, height: '100%'}}>
      {frame < DUAL.panelIn ? <EulerPanel /> : <DualPanel />}
    </div>
  );
};
