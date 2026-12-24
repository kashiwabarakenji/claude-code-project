import {Composition} from 'remotion';
import {PolyhedronVideo} from './PolyhedronVideo';
import {VIDEO} from './theme';
import * as combinatorics from './videos/combinatorics';
import * as deficit from './videos/deficit';
import * as ehrhart from './videos/ehrhart';
import * as eulerproof from './videos/eulerproof';
import * as fullerene from './videos/fullerene';
import * as geodesics from './videos/geodesics';
import * as golden from './videos/golden';
import * as greatcircles from './videos/greatcircles';
import * as nets from './videos/nets';
import * as polychora from './videos/polychora';
import * as pyramid from './videos/pyramid';
import * as rigidity from './videos/rigidity';
import * as rotations from './videos/rotations';
import * as simplex from './videos/simplex';
import * as rupert from './videos/rupert';
import * as szilassi from './videos/szilassi';
import * as permutohedron from './videos/permutohedron';
import * as mirrors from './videos/mirrors';
import * as deltahedra from './videos/deltahedra';
import * as minkowski from './videos/minkowski';
import * as dehn from './videos/dehn';
import * as delaunay from './videos/delaunay';
import * as tiling from './videos/tiling';
import * as torus from './videos/torus';
import * as truncation from './videos/truncation';
import {PlatonicVideo} from './videos/platonic/PlatonicVideo';
import {TIMELINE as platonic} from './videos/platonic/timeline';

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
  CubeRotations: rotations,
  Fullerene: fullerene,
  RegularPolychora: polychora,
  SpaceFilling: tiling,
  Rigidity: rigidity,
  ShortestPath: geodesics,
  SimplexMethod: simplex,
  LatticePoints: ehrhart,
  GreatCircles: greatcircles,
  Rupert: rupert,
  SevenFaces: szilassi,
  Permutohedron: permutohedron,
  Kaleidoscope: mirrors,
  Deltahedra: deltahedra,
  Minkowski: minkowski,
  DehnInvariant: dehn,
  Delaunay: delaunay,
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
