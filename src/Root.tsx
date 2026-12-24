import {Composition} from 'remotion';
import {DURATION, PlatonicVideo} from './platonic/PlatonicVideo';
import {PolyhedronVideo} from './PolyhedronVideo';
import {VIDEO} from './theme';

export const Root = () => (
  <>
    <Composition id="Polyhedron" component={PolyhedronVideo} {...VIDEO} />
    <Composition id="PlatonicSolids" component={PlatonicVideo} {...VIDEO} durationInFrames={DURATION} />
  </>
);
