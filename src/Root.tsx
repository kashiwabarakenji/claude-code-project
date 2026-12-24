import {Composition} from 'remotion';
import {PolyhedronVideo} from './PolyhedronVideo';
import {VIDEO} from './theme';
import * as combinatorics from './videos/combinatorics';
import * as deficit from './videos/deficit';
import * as eulerproof from './videos/eulerproof';
import * as golden from './videos/golden';
import * as nets from './videos/nets';
import {PlatonicVideo} from './videos/platonic/PlatonicVideo';
import {TIMELINE as platonic} from './videos/platonic/timeline';
import * as pyramid from './videos/pyramid';
import * as torus from './videos/torus';
import * as truncation from './videos/truncation';

/** ナレーション付きの動画。id は Remotion の Composition 名 */
const SERIES = {
  Truncation: truncation,
  EulerProof: eulerproof,
  AngularDeficit: deficit,
  Genus: torus,
  CubeNets: nets,
  GoldenIcosahedron: golden,
  PyramidVolume: pyramid,
  Combinatorics: combinatorics,
};

export const Root = () => (
  <>
    <Composition id="Polyhedron" component={PolyhedronVideo} {...VIDEO} />
    <Composition id="PlatonicSolids" component={PlatonicVideo} {...VIDEO} durationInFrames={platonic.duration} />
    {Object.entries(SERIES).map(([id, {Video, TIMELINE}]) => (
      <Composition key={id} id={id} component={Video} {...VIDEO} durationInFrames={TIMELINE.duration} />
    ))}
  </>
);
