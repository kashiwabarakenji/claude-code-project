import {buildTimeline} from '../../narrated/timeline';
import durations from './durations.json';
import narration from './narration.json';

export const TIMELINE = buildTimeline(narration, durations);
export const {line} = TIMELINE;
export type LineId = keyof typeof durations;
