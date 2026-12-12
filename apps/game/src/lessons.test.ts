import { describe, expect, it } from 'vitest';
import { LESSONS, lineLesson, vertexLesson } from './lessons';

/** x-coordinate of the launch point of every hand-made level. */
const LAUNCH_X: Record<string, number> = {
  'Gerade durch zwei Punkte': 4,
  'Schnittpunkt zweier Geraden': 4,
  'Spiegelung: Einfallswinkel = Ausfallswinkel': 4,
  Scheitelpunktform: 4,
  'Nullstelle gesucht': 4,
  'Waagrechter Wurf': 4,
  'Tangente an die Flugbahn': 4,
  'Steigung aus zwei Punkten': -3,
  'Senkrechte Geraden': -2,
  'Parabel durch drei Punkte': 1,
  'Scheitelpunkt gegeben': 2,
  'Scheitel und Tangente': 1,
  'Zwei Tangenten, ein Schnittpunkt': -3,
};

describe('lessons', () => {
  it('exist for every hand-made level', () => {
    expect(Object.keys(LESSONS).sort()).toEqual(Object.keys(LAUNCH_X).sort());
  });

  it('expect a launch angle that matches the slope of the expected function', () => {
    for (const [title, x] of Object.entries(LAUNCH_X)) {
      const { f, angle } = LESSONS[title].expected;
      expect(Math.tan((angle * Math.PI) / 180), title).toBeCloseTo(2 * f[0] * x + f[1], 6);
    }
  });

  it('have exactly one correct approach and a hint for every step', () => {
    for (const [title, lesson] of Object.entries(LESSONS)) {
      expect(lesson.approach.options.filter((o) => o.correct).length, title).toBe(1);
      for (const step of lesson.steps) expect(Number.isFinite(step.answer) && step.hint.length > 0, title).toBe(true);
    }
  });

  it('builds consistent generated lessons', () => {
    const line = lineLesson(4, 3, 24, 13);
    expect(line.steps.map((s) => s.answer).slice(0, 4)).toEqual([10, 20, 0.5, 1]);
    const parabola = vertexLesson(4, 3, 14, 10, 9.81);
    const [a, b, c] = parabola.expected.f;
    expect(a * 16 + b * 4 + c).toBeCloseTo(3); // through A(4 | 3)
    expect(a * 196 + b * 14 + c).toBeCloseTo(10); // vertex height
    expect(parabola.expected.speed).toBeCloseTo(14.4, 1);
  });
});
