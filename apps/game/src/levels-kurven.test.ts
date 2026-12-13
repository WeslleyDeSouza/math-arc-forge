import { describe, expect, it } from 'vitest';
import { KURVEN_LESSONS } from './lessons-kurven';
import { KURVEN_CUBICS, KURVEN_LEVELS } from './levels-kurven';
import { AMMO, DEFAULT_VIEW, type LevelDef } from './levels';

const MAX_SPEED = 22;
const H = 1e-4;
const d1 = (p: (x: number) => number, x: number) => (p(x + H) - p(x - H)) / (2 * H);
const d2 = (p: (x: number) => number, x: number) => (p(x + H) - 2 * p(x) + p(x - H)) / (H * H);

const k = (level: LevelDef) => {
  const v = level.view ?? DEFAULT_VIEW;
  return (v.xMax - v.xMin) / 36;
};
const path = (level: LevelDef) => {
  const [a, b, c] = KURVEN_LESSONS[level.title].expected.f;
  return { a, b, c, f: (x: number) => a * x * x + b * x + c, df: (x: number) => 2 * a * x + b };
};
/** x of the last target: the flight is checked up to there. */
const targetEnd = (level: LevelDef) => Math.max(...level.bullseyes.map((b) => b.x), ...level.bins.map((b) => b.x));

describe('Kurvendiskussion levels', () => {
  it('have a lesson for every level and the right topic', () => {
    expect(KURVEN_LEVELS.length).toBeGreaterThanOrEqual(4);
    expect(Object.keys(KURVEN_LESSONS).sort()).toEqual(KURVEN_LEVELS.map((l) => l.title).sort());
    for (const level of KURVEN_LEVELS) {
      expect(level.topic).toBe('Kurvendiskussion');
      expect(KURVEN_LESSONS[level.title].skills).toContain('Kurvendiskussion');
      expect(level.task + level.solution, level.title).not.toContain('ß');
    }
  });

  for (const level of KURVEN_LEVELS) {
    describe(level.title, () => {
      const lesson = KURVEN_LESSONS[level.title];
      const { a, f, df } = path(level);
      const x0 = level.launcher.x;
      const end = targetEnd(level);

      it('starts in the launch point with slope tan α', () => {
        expect(f(x0)).toBeCloseTo(level.launcher.y, 6);
        expect(Math.tan((lesson.expected.angle * Math.PI) / 180)).toBeCloseTo(df(x0), 6);
        expect(end).toBeGreaterThan(x0);
        if (level.lockAngle !== undefined) expect(lesson.expected.angle).toBeCloseTo(level.lockAngle, 3);
      });

      it('needs a speed that matches the curve and is possible', () => {
        const g = level.gravity * AMMO[level.ammo[0]].gravityScale;
        if (g === 0) {
          expect(a).toBe(0);
          expect(lesson.expected.speed).toBeUndefined();
        } else {
          expect(a).toBeLessThan(0);
          const v0 = Math.sqrt(g / (-2 * a)) * Math.hypot(1, df(x0));
          expect(lesson.expected.speed).toBeDefined();
          expect(lesson.expected.speed!).toBeCloseTo(v0, 6);
          expect(v0).toBeLessThanOrEqual(MAX_SPEED);
        }
      });

      it('hits every bullseye and falls into every bin', () => {
        for (const b of level.bullseyes) {
          // closest distance from the bullseye centre to the flight path
          let best = Infinity;
          for (let x = x0; x <= end + 1; x += 0.0005) best = Math.min(best, Math.hypot(x - b.x, f(x) - b.y));
          expect(best, `bullseye (${b.x} | ${b.y})`).toBeLessThan(0.3 * k(level));
        }
        for (const bin of level.bins) {
          expect(Math.abs(f(bin.x) - bin.rim), `bin at ${bin.x}`).toBeLessThan(0.3 * k(level));
          expect(df(bin.x), `descending into bin at ${bin.x}`).toBeLessThan(0);
        }
      });

      it('does not hit a block, a ramp or the floor before the target', () => {
        const before = (x: number) => x > x0 + 0.05 * k(level) && x < end - 0.05 * k(level);
        const { a: qa, b: qb, c: qc } = path(level);
        for (const block of level.blocks) {
          const left = block.x - block.w / 2;
          const right = block.x + block.w / 2;
          const bottom = block.y - block.h / 2;
          const top = block.y + block.h / 2;
          // side faces
          for (const x of [left, right]) {
            if (before(x)) expect(f(x) >= bottom && f(x) <= top, `side face at x = ${x}`).toBe(false);
          }
          // top and bottom faces: solve a·x² + b·x + c = y
          for (const y of [top, bottom]) {
            const xs: number[] = [];
            if (qa === 0) {
              if (qb !== 0) xs.push((y - qc) / qb);
            } else {
              const disc = qb * qb - 4 * qa * (qc - y);
              if (disc >= 0) xs.push((-qb + Math.sqrt(disc)) / (2 * qa), (-qb - Math.sqrt(disc)) / (2 * qa));
            }
            for (const x of xs) {
              if (before(x)) expect(x >= left && x <= right, `face y = ${y} at x = ${x}`).toBe(false);
            }
          }
        }
        // ramps: sign change of the distance along the segment, sampled
        for (const r of level.ramps) {
          const side = (x: number, y: number) =>
            (r.to.x - r.from.x) * (y - r.from.y) - (r.to.y - r.from.y) * (x - r.from.x);
          const lo = Math.min(r.from.x, r.to.x);
          const hi = Math.max(r.from.x, r.to.x);
          for (let x = Math.max(lo, x0); x < Math.min(hi, end); x += 0.0005) {
            if (!before(x)) continue;
            const s1 = side(x, f(x));
            const s2 = side(x + 0.0005, f(x + 0.0005));
            expect(s1 * s2 > 0 || (s1 === 0 && s2 === 0), `ramp crossed near x = ${x}`).toBe(true);
          }
        }
        const floor = (level.view ?? DEFAULT_VIEW).yMin;
        for (let x = x0 + 0.01; x < end; x += 0.01) expect(f(x)).toBeGreaterThan(floor);
      });

      it('has exactly one correct approach and complete steps', () => {
        expect(lesson.approach.options.filter((o) => o.correct).length).toBe(1);
        for (const step of lesson.steps) {
          expect(Number.isFinite(step.answer), step.prompt).toBe(true);
          expect(step.hint.length > 0 && step.solution.length > 0, step.prompt).toBe(true);
          expect((step.why ?? '').length, `why: ${step.prompt}`).toBeGreaterThan(10);
          expect((step.formula ?? '').length, `formula: ${step.prompt}`).toBeGreaterThan(2);
          expect(JSON.stringify(step), step.prompt).not.toContain('ß');
        }
        // the lesson ends with the launch parameters
        expect(lesson.steps.some((s) => Math.abs(s.answer - lesson.expected.angle) < 1e-9)).toBe(true);
        if (lesson.expected.speed !== undefined) {
          expect(lesson.steps.at(-1)!.answer).toBeCloseTo(lesson.expected.speed, 6);
        }
      });
    });
  }
});

describe('Kurvendiskussion: mathematical claims', () => {
  const level = (title: string) => KURVEN_LEVELS.find((l) => l.title === title)!;
  const guide = (title: string) => level(title).guides![0].fn!;

  it('Nullstellen eines Polynoms 3. Grades', () => {
    const p = KURVEN_CUBICS.nullstellen;
    expect(guide('Nullstellen eines Polynoms 3. Grades')).toBe(p);
    for (const r of [-2, 2, 3]) expect(p(r)).toBeCloseTo(0, 10);
    expect(p(0)).toBe(3);
    // division: (x³ − 3x² − 4x + 12) = (x − 2)(x² − x − 6)
    for (const x of [-3, 0.5, 7]) expect(x ** 3 - 3 * x ** 2 - 4 * x + 12).toBeCloseTo((x - 2) * (x * x - x - 6), 10);
    const lvl = level('Nullstellen eines Polynoms 3. Grades');
    expect(lvl.launcher.x).toBe(-2);
    expect(lvl.bins[0]).toMatchObject({ x: 3, rim: p(3) });
    expect(lvl.bullseyes[0]).toMatchObject({ x: 0, y: p(0) });
  });

  it('Hoch- und Tiefpunkt', () => {
    const p = KURVEN_CUBICS.extrema;
    expect(d1(p, 2)).toBeCloseTo(0, 6);
    expect(d2(p, 2)).toBeCloseTo(-1.5, 4);
    expect(p(2)).toBeCloseTo(4, 10);
    expect(d1(p, -2)).toBeCloseTo(0, 6);
    expect(d2(p, -2)).toBeCloseTo(1.5, 4);
    expect(p(-2)).toBeCloseTo(0, 10);
    expect(p(4)).toBeCloseTo(0, 10);
    for (const x of [-5, 1, 6]) expect(p(x)).toBeCloseTo(-0.125 * (x + 2) ** 2 * (x - 4), 10);
    const lvl = level('Hoch- und Tiefpunkt');
    expect(lvl.launcher).toMatchObject({ x: -2, y: 0 });
    expect(lvl.bullseyes[0]).toMatchObject({ x: 2, y: 4 });
    expect(lvl.bins[0]).toMatchObject({ x: 4, rim: 0 });
  });

  it('Wendepunkt und Wendetangente', () => {
    const p = KURVEN_CUBICS.wendepunkt;
    expect(d1(p, 0)).toBeCloseTo(0, 6);
    expect(d2(p, 0)).toBeGreaterThan(0);
    expect(p(0)).toBeCloseTo(1, 10);
    expect(d1(p, 4)).toBeCloseTo(0, 6);
    expect(d2(p, 4)).toBeLessThan(0);
    expect(p(4)).toBeCloseTo(5, 10);
    expect(d2(p, 2)).toBeCloseTo(0, 4);
    expect(d2(p, 1.5)).toBeGreaterThan(0); // linksgekrümmt
    expect(d2(p, 2.5)).toBeLessThan(0); // rechtsgekrümmt
    expect(p(2)).toBeCloseTo(3, 10);
    const m = d1(p, 2);
    expect(m).toBeCloseTo(1.5, 6);
    expect(p(2) - m * 2).toBeCloseTo(0, 6); // t goes through the origin
    const lesson = KURVEN_LESSONS['Wendepunkt und Wendetangente'];
    expect(lesson.expected.f[1]).toBeCloseTo(m, 6);
    expect(level('Wendepunkt und Wendetangente').bullseyes).toMatchObject([
      { x: 2, y: 3 },
      { x: 4, y: 1.5 * 4 },
    ]);
  });

  it('Steilste Stelle der Achterbahn', () => {
    const p = KURVEN_CUBICS.steilste;
    expect(d1(p, 1)).toBeCloseTo(0, 6);
    expect(d1(p, 3)).toBeCloseTo(0, 6);
    expect(p(1)).toBeCloseTo(3, 10);
    expect(p(3)).toBeCloseTo(1, 10);
    for (let x = 1.05; x < 2.99; x += 0.05) expect(d1(p, x)).toBeLessThan(0); // fallend
    for (const x of [-1, 0.5, 3.5, 5]) expect(d1(p, x)).toBeGreaterThan(0); // steigend
    expect(d2(p, 2)).toBeCloseTo(0, 4);
    expect(d2(p, 1.5)).toBeLessThan(0);
    expect(d2(p, 2.5)).toBeGreaterThan(0);
    expect(p(2)).toBeCloseTo(2, 10);
    // steepest: p′ is smallest at the Wendepunkt
    const slope = d1(p, 2);
    expect(slope).toBeCloseTo(-1.5, 6);
    for (let x = 1; x <= 3; x += 0.05) expect(d1(p, x)).toBeGreaterThanOrEqual(slope - 1e-9);
    // the throw arrives in W with the slope of the track
    const [a, b, c] = KURVEN_LESSONS['Steilste Stelle der Achterbahn'].expected.f;
    expect(a * 4 + b * 2 + c).toBeCloseTo(p(2), 10);
    expect(2 * a * 2 + b).toBeCloseTo(slope, 6);
    // the tube is aligned with the Wendetangente
    const tube = level('Steilste Stelle der Achterbahn').ramps;
    for (const wall of tube.slice(0, 2)) {
      expect((wall.to.y - wall.from.y) / (wall.to.x - wall.from.x)).toBeCloseTo(-1.5, 9);
    }
  });

  it('Steckbriefaufgabe: Achterbahn', () => {
    const p = KURVEN_CUBICS.steckbrief;
    expect(p(0)).toBe(4);
    expect(d1(p, 0)).toBeCloseTo(0, 6);
    expect(d2(p, 0)).toBeLessThan(0);
    expect(p(2)).toBeCloseTo(2, 10);
    expect(d2(p, 2)).toBeCloseTo(0, 4);
    expect(d1(p, 4)).toBeCloseTo(0, 6);
    expect(d2(p, 4)).toBeCloseTo(1.5, 4);
    expect(p(4)).toBeCloseTo(0, 10);
    // coefficients in the lesson steps
    const answers = KURVEN_LESSONS['Steckbriefaufgabe: Achterbahn'].steps.map((s) => s.answer);
    expect(answers.slice(0, 4)).toEqual([4, 0, 0.125, -0.75]);
    // the throw stays above the track between H and T
    const [a, b, c] = KURVEN_LESSONS['Steckbriefaufgabe: Achterbahn'].expected.f;
    for (let x = 0.1; x < 4; x += 0.1) expect(a * x * x + b * x + c).toBeGreaterThan(p(x));
    const lvl = level('Steckbriefaufgabe: Achterbahn');
    expect(lvl.launcher).toMatchObject({ x: 0, y: 4 });
    expect(lvl.bins[0]).toMatchObject({ x: 4, rim: 0 });
  });
});
