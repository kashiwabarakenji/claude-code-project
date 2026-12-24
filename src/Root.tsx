import {Composition} from 'remotion';
import {PolyhedronVideo} from './PolyhedronVideo';
import {VIDEO} from './theme';

export const Root = () => <Composition id="Polyhedron" component={PolyhedronVideo} {...VIDEO} />;
