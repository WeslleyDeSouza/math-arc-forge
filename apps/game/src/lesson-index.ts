import { LESSONS, type Lesson } from './lessons';
import { KURVEN_LESSONS } from './lessons-kurven';
import { OPTIMIERUNG_LESSONS } from './lessons-optimierung';
import { STATISTIK_LESSONS } from './lessons-statistik';
import { WAHRSCHEINLICHKEIT_LESSONS } from './lessons-wahrscheinlichkeit';

/** Every hand-made lesson, by level title. */
export const ALL_LESSONS: Record<string, Lesson> = { ...LESSONS, ...KURVEN_LESSONS, ...OPTIMIERUNG_LESSONS, ...STATISTIK_LESSONS, ...WAHRSCHEINLICHKEIT_LESSONS };
