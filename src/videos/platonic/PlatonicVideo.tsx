import {NarratedVideo} from '../../narrated/NarratedVideo';
import {Define} from './DefineScene';
import {Euler} from './EulerScene';
import {Fold} from './FoldScene';
import {Grid} from './GridScene';
import {Finale, Intro} from './RowScene';
import {TIMELINE} from './timeline';

export const PlatonicVideo = () => (
  <NarratedVideo
    id="platonic"
    timeline={TIMELINE}
    views={{intro: Intro, define: Define, fold: Fold, grid: Grid, euler: Euler, finale: Finale}}
  />
);
