import { describe, expect, it } from 'vitest';
import { keySteps, requiredSteps } from '@arcforge/learning';
import { GENERATORS } from './generators';
import { ALL_LESSONS } from './lesson-index';
import { LESSONS, type Lesson } from './lessons';
import { KURVEN_LESSONS } from './lessons-kurven';
import { OPTIMIERUNG_LESSONS } from './lessons-optimierung';

/**
 * Learning profiles: in the student profile only the curriculum mathematics is
 * calculated by the learner; physics that merely operates the throw is automatic.
 */

/** Lessons that are offered as transfer knowledge only (not exam curriculum). */
const TRANSFER = ['Spiegelung: Einfallswinkel = Ausfallswinkel'];

const GENERATED: [string, Lesson][] = Object.entries(GENERATORS).flatMap(([topic, generators]) =>
  generators.flatMap((generate, g) =>
    Array.from({ length: 20 }, (_, i): [string, Lesson] => {
      const level = generate();
      return [`${topic} #${g}.${i}: ${level.title}`, level.lesson as Lesson];
    }),
  ),
);

const ALL: [string, Lesson][] = [...Object.entries(ALL_LESSONS), ...GENERATED];

/** Lessons whose step metadata is maintained together with these profiles. */
const MARKED: [string, Lesson][] = [
  ...Object.entries({ ...LESSONS, ...KURVEN_LESSONS, ...OPTIMIERUNG_LESSONS }),
  ...GENERATED.filter(([name]) => /^(Lineare Funktionen|Quadratische Funktionen|Differentialrechnung) /.test(name)),
];

const kind = (step: Lesson['steps'][number]) => step.kind ?? 'math';

describe('learning profiles', () => {
  it('generates lessons for every generator', () => {
    for (const [name, lesson] of GENERATED) expect(lesson, name).toBeDefined();
  });

  it('every lesson has at least one key result, and key results are math', () => {
    for (const [name, lesson] of ALL) {
      const keys = keySteps(lesson);
      expect(keys.length, name).toBeGreaterThanOrEqual(1);
      for (const step of keys) expect(kind(step), `${name}: ${step.prompt}`).toBe('math');
      for (const step of lesson.steps) {
        if (kind(step) === 'physics') expect(step.key, `${name}: ${step.prompt}`).not.toBe(true);
      }
    }
  });

  it('the student profile asks for a subset of the steps, including every key result', () => {
    for (const [name, lesson] of ALL) {
      const student = requiredSteps(lesson, 'student');
      for (const step of student) expect(lesson.steps, name).toContain(step);
      for (const step of keySteps(lesson)) expect(student, `${name}: ${step.prompt}`).toContain(step);
      expect(requiredSteps(lesson, 'expert'), name).toEqual(lesson.steps);
    }
  });

  it('marks 1–3 key results explicitly in the curriculum lessons', () => {
    for (const [name, lesson] of MARKED) {
      const marked = lesson.steps.filter((step) => step.key);
      expect(marked.length, name).toBeGreaterThanOrEqual(1);
      expect(marked.length, name).toBeLessThanOrEqual(3);
    }
  });

  it('v₀ is never curriculum: every throw with a speed has a physics step', () => {
    for (const [name, lesson] of ALL) {
      if (lesson.expected.speed === undefined) continue;
      expect(lesson.steps.some((step) => kind(step) === 'physics'), name).toBe(true);
    }
  });

  it('only the intended lessons are transfer knowledge', () => {
    const transfer = ALL.filter(([, lesson]) => lesson.transfer).map(([name]) => name);
    expect([...new Set(transfer)].sort()).toEqual([...TRANSFER].sort());
  });
});
