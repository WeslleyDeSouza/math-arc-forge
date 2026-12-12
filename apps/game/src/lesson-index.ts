import { LESSONS, type Lesson } from './lessons';
import { KURVEN_LESSONS } from './lessons-kurven';
import { OPTIMIERUNG_LESSONS } from './lessons-optimierung';

/** Every hand-made lesson, by level title. */
export const ALL_LESSONS: Record<string, Lesson> = { ...LESSONS, ...KURVEN_LESSONS, ...OPTIMIERUNG_LESSONS };
