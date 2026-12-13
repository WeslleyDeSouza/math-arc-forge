import { describe, expect, it } from 'vitest';
import { AMMO, DEFAULT_VIEW, type LevelDef } from './levels';
import { OPTIMIERUNG_LESSONS } from './lessons-optimierung';
import { OPTIMIERUNG_LEVELS, RANGE_MAX, RANGE_V0, THRIFTY_MAX_SPEED, THRIFTY_V0, arch, profit, totalCost } from './levels-optimierung';

/** game.ts MAX_SPEED (not imported: game.ts pulls in PixiJS). */
const MAX_SPEED = 22;
const AMMO_RADIUS = 0.3;
const BIN_TOP_HALF = 0.75;

type Coeffs = [number, number, number];
const evalF = ([a, b, c]: Coeffs, x: number) => a * x * x + b * x + c;
const slopeF = ([a, b]: Coeffs, x: number) => 2 * a * x + b;
const rad = (d: number) => (d * Math.PI) / 180;

const level = (title: string): LevelDef => {
  const found = OPTIMIERUNG_LEVELS.find((l) => l.title === title);
  if (!found) throw new Error(`missing level ${title}`);
  return found;
};
const kOf = (l: LevelDef) => {
  const v = l.view ?? DEFAULT_VIEW;
  return (v.xMax - v.xMin) / 36;
};
const gOf = (l: LevelDef) => l.gravity * AMMO[l.ammo[0]].gravityScale;

/** Flight path from the launcher with launch slope m and speed v0. */
function throwPath(l: LevelDef, m: number, v0: number): Coeffs {
  const { x: x0, y: y0 } = l.launcher;
  const k = (gOf(l) * (1 + m * m)) / (2 * v0 * v0);
  return [-k, m + 2 * k * x0, y0 - m * x0 - k * x0 * x0];
}

/** x of the furthest target: the path has to be clear up to there. */
function lastTargetX(l: LevelDef): number {
  return Math.max(...l.bullseyes.map((b) => b.x), ...l.bins.map((b) => b.x));
}

/**
 * Does the path y = f(x), x0 ≤ x ≤ xEnd, touch any block (inflated by the
 * ammunition radius)? Checks the vertical faces at their x and the
 * horizontal faces by solving f(x) = y.
 */
function hitsBlock(l: LevelDef, f: Coeffs, xEnd: number): boolean {
  const r = AMMO_RADIUS * kOf(l);
  const x0 = l.launcher.x;
  const inRange = (x: number) => x >= x0 && x <= xEnd;
  for (const b of l.blocks) {
    const left = b.x - b.w / 2 - r;
    const right = b.x + b.w / 2 + r;
    const bottom = b.y - b.h / 2 - r;
    const top = b.y + b.h / 2 + r;
    for (const x of [left, right]) {
      if (inRange(x)) {
        const y = evalF(f, x);
        if (y >= bottom && y <= top) return true;
      }
    }
    for (const y of [bottom, top]) {
      const [a, bb, c] = f;
      const roots: number[] = [];
      if (a === 0) {
        if (bb !== 0) roots.push((y - c) / bb);
      } else {
        const disc = bb * bb - 4 * a * (c - y);
        if (disc >= 0) roots.push((-bb + Math.sqrt(disc)) / (2 * a), (-bb - Math.sqrt(disc)) / (2 * a));
      }
      if (roots.some((x) => inRange(x) && x >= left && x <= right)) return true;
    }
  }
  return false;
}

/** Fine scan for the arg-optimum of fn on [from, to]. */
function scan(fn: (x: number) => number, from: number, to: number, mode: 'max' | 'min', steps = 200000) {
  let best = { x: from, y: fn(from) };
  for (let i = 1; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    const y = fn(x);
    if (mode === 'max' ? y > best.y : y < best.y) best = { x, y };
  }
  return best;
}

describe('Optimierung levels', () => {
  it('all belong to the Optimierung topic and have a lesson', () => {
    expect(OPTIMIERUNG_LEVELS.length).toBeGreaterThanOrEqual(4);
    for (const l of OPTIMIERUNG_LEVELS) {
      expect(l.topic).toBe('Optimierung');
      expect(OPTIMIERUNG_LESSONS[l.title], l.title).toBeDefined();
      expect(l.solution.length).toBeGreaterThan(0);
      expect(l.task.includes('ß') || l.solution.includes('ß'), l.title).toBe(false);
    }
    expect(Object.keys(OPTIMIERUNG_LESSONS).sort()).toEqual(OPTIMIERUNG_LEVELS.map((l) => l.title).sort());
  });

  for (const l of OPTIMIERUNG_LEVELS) {
    describe(l.title, () => {
      const lesson = OPTIMIERUNG_LESSONS[l.title];
      const { f, angle, speed } = lesson.expected;
      const k = kOf(l);

      it('expected path starts in the launcher with slope tan α', () => {
        expect(evalF(f, l.launcher.x)).toBeCloseTo(l.launcher.y, 6);
        expect(Math.tan(rad(angle))).toBeCloseTo(slopeF(f, l.launcher.x), 6);
        if (l.lockAngle !== undefined) expect(angle).toBeCloseTo(l.lockAngle, 6);
      });

      it('expected speed matches the curvature and is possible', () => {
        const g = gOf(l);
        if (g === 0) {
          expect(f[0]).toBe(0);
          expect(speed).toBeUndefined();
          return;
        }
        expect(f[0]).toBeLessThan(0);
        const v0 = Math.sqrt(g / (-2 * f[0])) * Math.hypot(1, slopeF(f, l.launcher.x));
        expect(speed).toBeDefined();
        expect(speed!).toBeCloseTo(v0, 6);
        expect(v0).toBeLessThanOrEqual(MAX_SPEED + 1e-9);
        if (l.maxSpeed !== undefined) {
          expect(l.maxSpeed).toBeLessThanOrEqual(MAX_SPEED);
          expect(v0).toBeLessThanOrEqual(l.maxSpeed);
          expect(l.aim.speed).toBeLessThanOrEqual(l.maxSpeed);
        }
        if (l.lockSpeed !== undefined) {
          expect(Math.abs(v0 - l.lockSpeed) / l.lockSpeed).toBeLessThan(0.005);
          expect(l.aim.speed).toBe(l.lockSpeed);
        }
      });

      it('hits every bullseye and falls into every bin', () => {
        expect(l.bullseyes.length + l.bins.length).toBeGreaterThan(0);
        for (const b of l.bullseyes) expect(Math.abs(evalF(f, b.x) - b.y), `bullseye ${b.x}`).toBeLessThanOrEqual(0.3 * k);
        for (const b of l.bins) {
          expect(Math.abs(evalF(f, b.x) - b.rim), `bin ${b.x}`).toBeLessThanOrEqual(0.05 * k);
          expect(slopeF(f, b.x), `bin ${b.x} descending`).toBeLessThan(0);
        }
      });

      it('does not hit a block before the last target', () => {
        expect(hitsBlock(l, f, lastTargetX(l))).toBe(false);
      });

      it('targets lie inside the view', () => {
        const v = l.view ?? DEFAULT_VIEW;
        for (const p of [...l.bullseyes, ...l.bins.map((b) => ({ x: b.x, y: b.rim })), l.launcher]) {
          expect(p.x).toBeGreaterThan(v.xMin);
          expect(p.x).toBeLessThan(v.xMax);
          expect(p.y).toBeGreaterThanOrEqual(v.yMin);
          expect(p.y).toBeLessThan(v.yMax);
        }
      });

      it('lesson has one correct option and complete, finite steps', () => {
        expect(lesson.approach.options.filter((o) => o.correct).length).toBe(1);
        for (const o of lesson.approach.options) expect(o.feedback.length).toBeGreaterThan(0);
        expect(lesson.skills).toContain('Optimierung');
        for (const step of lesson.steps) {
          expect(Number.isFinite(step.answer), step.prompt).toBe(true);
          expect(step.hint.length, step.prompt).toBeGreaterThan(0);
          expect(step.why?.length ?? 0, `why: ${step.prompt}`).toBeGreaterThan(0);
          expect(step.formula?.length ?? 0, `formula: ${step.prompt}`).toBeGreaterThan(0);
          if (step.values) for (const row of step.values.rows) expect(row.length).toBe(step.values.head.length);
        }
        const texts = [lesson.theory, ...lesson.given, ...lesson.sought, ...lesson.steps.flatMap((s) => [s.why ?? '', s.prompt, s.hint, s.solution])];
        expect(texts.some((t) => t.includes('ß'))).toBe(false);
      });

      it('visuals are consistent with the lesson', () => {
        for (const { visual } of lesson.steps) {
          if (!visual) continue;
          if (visual.kind === 'angle' && visual.x === l.launcher.x && visual.y === l.launcher.y) {
            expect(visual.degrees).toBeCloseTo(angle, 9);
          }
          if (visual.kind === 'parabola') {
            expect(visual.a * visual.from ** 2 + visual.b * visual.from + visual.c).toBeCloseTo(l.launcher.y, 6);
          }
          if (visual.kind === 'point') {
            const v = l.view ?? DEFAULT_VIEW;
            expect(visual.x >= v.xMin && visual.x <= v.xMax && visual.y >= v.yMin && visual.y <= v.yMax).toBe(true);
          }
        }
        const last = [...lesson.steps].reverse().find((s) => s.visual?.kind === 'parabola' || s.visual?.kind === 'line')?.visual;
        if (last?.kind === 'parabola' && l.gravity !== 0) {
          // the last drawn flight curve is the expected one
          expect([last.a, last.b, last.c].map((x) => x.toFixed(9))).toEqual(f.map((x) => x.toFixed(9)));
        }
      });

      it('last steps give α (and v₀ with gravity)', () => {
        const answers = lesson.steps.map((s) => s.answer);
        expect(answers.some((a) => Math.abs(a - angle) < 1e-9)).toBe(true);
        // with a locked speed only α has to be computed
        if (speed !== undefined && l.lockSpeed === undefined) expect(Math.abs(answers[answers.length - 1] - speed)).toBeLessThan(1e-9);
      });
    });
  }
});

describe('Optimierung: the optimisation claims', () => {
  it('Gewinnmaximum: G has its maximum 6 at x = 10, with G″ < 0, and the path has its vertex there', () => {
    const best = scan(profit, 0, 20, 'max');
    expect(best.x).toBeCloseTo(10, 3);
    expect(best.y).toBeCloseTo(6, 6);
    expect(-0.06 * 10 + 0.24).toBeLessThan(0);
    // G = E − K
    for (const x of [1, 5, 12]) expect(profit(x)).toBeCloseTo(1.6 * x - (0.01 * x ** 3 - 0.12 * x ** 2 + x + 2), 9);
    const { f } = OPTIMIERUNG_LESSONS.Gewinnmaximum.expected;
    expect(-f[1] / (2 * f[0])).toBeCloseTo(10, 9);
    expect(evalF(f, 10)).toBeCloseTo(6, 9);
    expect(level('Gewinnmaximum').bullseyes[0]).toMatchObject({ x: 10, y: 6 });
    // the guide is G itself
    expect(level('Gewinnmaximum').guides?.[0].fn?.(7)).toBeCloseTo(profit(7), 12);
  });

  it('Betriebsoptimum: k = K/x is minimal (1.5) at x = 4, and no flatter ray from O reaches K', () => {
    const best = scan((x) => totalCost(x) / x, 0.5, 10, 'min');
    expect(best.x).toBeCloseTo(4, 3);
    expect(best.y).toBeCloseTo(1.5, 6);
    expect(0.2 + 6.4 / 64).toBeGreaterThan(0); // k″(4)
    expect(0.3 * 16 - 1.2 * 4 + 1.5).toBeCloseTo(1.5, 9); // K′(4) = k(4)
    // the ray y = 1.5x touches K in (4 | 6); y = 1.45x stays below K everywhere
    expect(scan((x) => totalCost(x) - 1.5 * x, 0.01, 10, 'min').x).toBeCloseTo(4, 3);
    expect(scan((x) => totalCost(x) - 1.45 * x, 0.01, 10, 'min').y).toBeGreaterThan(0);
    // K rises everywhere: a sensible cost function
    expect(scan((x) => 0.3 * x * x - 1.2 * x + 1.5, 0, 10, 'min').y).toBeGreaterThan(0);
    const b = level('Betriebsoptimum').bullseyes[0];
    expect(b.x).toBe(4);
    expect(b.y).toBeCloseTo(totalCost(4), 9);
  });

  it('Plakat: A(u) = 2u·(p(20 + u)) is maximal (96) at u = 6, and the targets are its corners', () => {
    const area = (u: number) => 2 * u * arch(20 + u);
    const best = scan(area, 0, Math.sqrt(108), 'max');
    expect(best.x).toBeCloseTo(6, 3);
    expect(best.y).toBeCloseTo(96, 6);
    const corners = level('Grösstes Plakat unter dem Bogen').bullseyes;
    expect(corners).toMatchObject([
      { x: 14, y: arch(14) },
      { x: 26, y: arch(26) },
    ]);
  });

  it('Maximale Wurfweite: 45° maximises R at the locked v₀, and only angles near 45° reach the bin', () => {
    const l = level('Maximale Wurfweite');
    expect(l.lockSpeed).toBe(RANGE_V0);
    expect(l.view).toBeUndefined(); // fits the normal classroom
    const k = kOf(l);
    const range = (deg: number) => (RANGE_V0 * RANGE_V0 * Math.sin(rad(2 * deg))) / 9.81;
    const best = scan(range, 0, 90, 'max');
    expect(best.x).toBeCloseTo(45, 2);
    expect(best.y).toBeCloseTo(RANGE_MAX, 6);
    const bin = l.bins[0];
    expect(bin.x - l.launcher.x).toBeCloseTo(RANGE_MAX, 9);
    expect(bin.rim).toBeCloseTo(l.launcher.y, 9); // same height: R(α) applies
    // landing point at rim height for a throw with the locked speed
    const landing = (deg: number) => {
      const [a, b, c] = throwPath(l, Math.tan(rad(deg)), RANGE_V0);
      const disc = b * b - 4 * a * (c - bin.rim);
      return (-b - Math.sqrt(disc)) / (2 * a);
    };
    const catchRadius = (BIN_TOP_HALF + AMMO_RADIUS) * k;
    expect(Math.abs(landing(45) - bin.x)).toBeLessThan(1e-6);
    expect(Math.abs(landing(43) - bin.x)).toBeLessThan(catchRadius);
    for (const deg of [35, 55, 30, 60, 20, 70]) expect(Math.abs(landing(deg) - bin.x), `${deg}°`).toBeGreaterThan(catchRadius);
    // never beyond the bin: every other angle falls short
    for (let deg = 1; deg < 90; deg++) expect(landing(deg)).toBeLessThanOrEqual(bin.x + 1e-9);
  });

  it('Sparsamster Wurf: v₀²(m) is minimal at m = 2, and only near-optimal paths pass the shelf', () => {
    const l = level('Sparsamster Wurf');
    const target = l.bullseyes[0];
    const d = target.x - l.launcher.x;
    const h = target.y - l.launcher.y;
    const v2 = (m: number) => (9.81 * d * d * (1 + m * m)) / (2 * (d * m - h));
    const best = scan(v2, h / d + 0.01, 6, 'min');
    expect(best.x).toBeCloseTo(2, 3);
    expect(best.y).toBeCloseTo(24 * 9.81, 6);
    expect(OPTIMIERUNG_LESSONS['Sparsamster Wurf'].expected.speed!).toBeCloseTo(Math.sqrt(best.y), 9);
    // closed form: v₀²_min = g·(h + √(h² + d²))
    expect(best.y).toBeCloseTo(9.81 * (h + Math.hypot(h, d)), 6);
    // the speed cap only just allows the optimum
    expect(l.maxSpeed).toBe(THRIFTY_MAX_SPEED);
    expect(THRIFTY_V0).toBeCloseTo(Math.sqrt(best.y), 9);
    expect(THRIFTY_V0).toBeLessThanOrEqual(l.maxSpeed!);
    expect(l.maxSpeed! - THRIFTY_V0).toBeLessThan(0.2);
    for (const m of [1.5, 2.5]) expect(Math.sqrt(v2(m)), `m = ${m}`).toBeGreaterThan(l.maxSpeed!);
    for (const m of [1.5, 2.5]) {
      const f = throwPath(l, m, Math.sqrt(v2(m)));
      expect(evalF(f, target.x)).toBeCloseTo(target.y, 6);
      expect(hitsBlock(l, f, target.x), `m = ${m}`).toBe(true);
    }
  });
});
