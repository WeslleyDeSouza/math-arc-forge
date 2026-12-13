import { describe, expect, it } from 'vitest';
import { derivativeLevel, derivativeTask, type DerivativeRule } from './derivative-trainer';

const RULES: DerivativeRule[] = ['potenz', 'produkt', 'quotient', 'kette'];

describe('Ableitungstrainer', () => {
  it('uses the correct derivative for every rule (checked by a central difference)', () => {
    for (const rule of RULES) {
      for (let i = 0; i < 40; i++) {
        const task = derivativeTask(rule);
        const h = 1e-5;
        const numeric = (task.f(task.x0 + h) - task.f(task.x0 - h)) / (2 * h);
        expect(task.df(task.x0), `${rule}: ${task.term}`).toBeCloseTo(numeric, 5);
        // the last rule step asks for f′(x₀) itself
        expect(task.steps[task.steps.length - 1].answer, task.term).toBeCloseTo(numeric, 5);
      }
    }
  });

  it('builds levels whose bullseye lies on the tangent and inside the view', () => {
    for (const rule of RULES) {
      for (let i = 0; i < 40; i++) {
        const level = derivativeLevel(rule);
        const lesson = level.lesson!;
        const [, m, b] = lesson.expected.f;
        const target = level.bullseyes[0];
        const view = level.view!;
        expect(level.launcher.y).toBeCloseTo(m * level.launcher.x + b, 9);
        expect(target.y).toBeCloseTo(m * target.x + b, 9);
        expect(Math.tan((lesson.expected.angle * Math.PI) / 180)).toBeCloseTo(m, 9);
        expect(target.x).toBeLessThan(view.xMax);
        expect(target.y).toBeGreaterThan(view.yMin);
        expect(target.y).toBeLessThan(view.yMax);
        expect(level.launcher.y).toBeGreaterThan(view.yMin);
        expect(lesson.approach.options.filter((o) => o.correct)).toHaveLength(1);
        for (const step of lesson.steps) {
          expect(Number.isFinite(step.answer)).toBe(true);
          expect(step.why && step.formula).toBeTruthy();
        }
        expect(JSON.stringify(lesson) + level.task).not.toContain('ß');
      }
    }
  });
});
