import { describe, expect, it } from 'vitest';
import { AMMO, DEFAULT_VIEW, type LevelDef } from './levels';
import { STATISTIK_LESSONS } from './lessons-statistik';
import {
  AD_FORECAST_X,
  AD_LINE,
  AD_R,
  AD_R2,
  AD_X,
  AD_Y,
  DELIVERY,
  DELIVERY_BOX,
  FENCE_V0,
  RATING_COUNTS,
  RATING_TARGET,
  RATING_V0,
  STATISTIK_LEVELS,
  STEP_GAP,
  STEP_SCALE,
  STUDY_HOURS,
  STUDY_MEAN,
  STUDY_S,
  WAIT_MEAN,
  WAIT_MEDIAN,
  WAIT_TIMES,
  ratingX,
} from './levels-statistik';

/** game.ts MAX_SPEED (not imported: game.ts pulls in PixiJS). */
const MAX_SPEED = 22;
const AMMO_RADIUS = 0.3;
const BIN_TOP_HALF = 0.75;
const G = 9.81;

type Coeffs = [number, number, number];
const evalF = ([a, b, c]: Coeffs, x: number) => a * x * x + b * x + c;
const slopeF = ([a, b]: Coeffs, x: number) => 2 * a * x + b;
const rad = (d: number) => (d * Math.PI) / 180;
const sumOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

const level = (title: string): LevelDef => {
  const found = STATISTIK_LEVELS.find((l) => l.title === title);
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

function lastTargetX(l: LevelDef): number {
  return Math.max(...l.bullseyes.map((b) => b.x), ...l.bins.map((b) => b.x));
}

/** Does the path y = f(x), x0 ≤ x ≤ xEnd, touch any block (inflated by the ammunition radius)? */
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

describe('Statistik levels', () => {
  it('all belong to the Statistik topic and have a lesson', () => {
    expect(STATISTIK_LEVELS.length).toBeGreaterThanOrEqual(4);
    for (const l of STATISTIK_LEVELS) {
      expect(l.topic).toBe('Statistik');
      expect(STATISTIK_LESSONS[l.title], l.title).toBeDefined();
      expect(l.solution.length).toBeGreaterThan(0);
      expect(l.task.includes('ß') || l.solution.includes('ß'), l.title).toBe(false);
      expect(`${l.task}${l.solution}`.includes('NaN') || `${l.task}${l.solution}`.includes('undefined'), l.title).toBe(false);
      for (const p of l.points ?? []) expect(p.label?.includes('ß') ?? false).toBe(false);
      for (const g of l.guides ?? []) expect(g.label.includes('ß')).toBe(false);
    }
    expect(Object.keys(STATISTIK_LESSONS).sort()).toEqual(STATISTIK_LEVELS.map((l) => l.title).sort());
  });

  for (const l of STATISTIK_LEVELS) {
    describe(l.title, () => {
      const lesson = STATISTIK_LESSONS[l.title];
      const { f, angle, speed } = lesson.expected;
      const k = kOf(l);

      it('expected path starts in the launcher with slope tan α', () => {
        expect(evalF(f, l.launcher.x)).toBeCloseTo(l.launcher.y, 6);
        expect(Math.tan(rad(angle))).toBeCloseTo(slopeF(f, l.launcher.x), 6);
        if (l.lockAngle !== undefined) expect(angle).toBeCloseTo(l.lockAngle, 6);
        expect(l.aim.angle === angle && l.aim.speed === speed).toBe(false); // not solved from the start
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
        if (l.maxSpeed !== undefined) expect(v0).toBeLessThanOrEqual(l.maxSpeed);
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

      it('targets, launcher and data points lie inside the view', () => {
        const v = l.view ?? DEFAULT_VIEW;
        for (const p of [...l.bullseyes, ...l.bins.map((b) => ({ x: b.x, y: b.rim })), l.launcher, ...(l.points ?? [])]) {
          expect(p.x).toBeGreaterThan(v.xMin);
          expect(p.x).toBeLessThan(v.xMax);
          expect(p.y).toBeGreaterThanOrEqual(v.yMin);
          expect(p.y).toBeLessThan(v.yMax);
        }
        for (const m of l.markers ?? []) {
          expect(m.x).toBeGreaterThan(v.xMin);
          expect(m.x).toBeLessThan(v.xMax);
          expect(m.label.includes('ß')).toBe(false);
        }
        // blocks stand on the floor and inside the wall
        for (const b of l.blocks) {
          expect(b.y - b.h / 2).toBeCloseTo(v.yMin, 9);
          expect(b.y + b.h / 2).toBeLessThan(v.yMax);
        }
      });

      it('lesson has one correct option and complete, finite steps', () => {
        expect(lesson.approach.options.filter((o) => o.correct).length).toBe(1);
        for (const o of lesson.approach.options) expect(o.feedback.length).toBeGreaterThan(0);
        expect(lesson.skills.some((s) => s === 'Beschreibende Statistik' || s === 'Regression & Korrelation')).toBe(true);
        expect(lesson.given.length).toBeGreaterThan(0);
        expect(lesson.sought.length).toBeGreaterThan(0);
        for (const step of lesson.steps) {
          expect(Number.isFinite(step.answer), step.prompt).toBe(true);
          expect(step.hint.length, step.prompt).toBeGreaterThan(0);
          expect(step.why?.length ?? 0, `why: ${step.prompt}`).toBeGreaterThan(0);
          expect(step.formula?.length ?? 0, `formula: ${step.prompt}`).toBeGreaterThan(0);
          if (step.values) for (const row of step.values.rows) expect(row.length).toBe(step.values.head.length);
        }
        expect(lesson.steps.filter((s) => s.values).length).toBeGreaterThanOrEqual(lesson.steps.length - 1);
        expect(lesson.steps.some((s) => s.visual)).toBe(true);
        // student profile: 1–3 key statistics results, all of them maths (not throw mechanics)
        const keys = lesson.steps.filter((s) => s.key);
        expect(keys.length).toBeGreaterThanOrEqual(1);
        expect(keys.length).toBeLessThanOrEqual(3);
        for (const s of keys) expect(s.kind ?? 'math', s.prompt).toBe('math');
        // the statistics lessons are curriculum content
        expect(lesson.transfer).toBeUndefined();
        // v₀ is only needed to operate the throw
        for (const s of lesson.steps) if (s.prompt.startsWith('v₀')) expect(s.kind, s.prompt).toBe('physics');
        const texts = [
          lesson.theory,
          lesson.approach.question,
          ...lesson.approach.options.flatMap((o) => [o.text, o.feedback]),
          ...lesson.given,
          ...lesson.sought,
          ...lesson.steps.flatMap((s) => [s.why ?? '', s.formula ?? '', s.prompt, s.hint, s.solution, ...(s.values?.rows.flat() ?? [])]),
        ];
        expect(texts.some((t) => t.includes('ß'))).toBe(false);
        expect(texts.some((t) => t.includes('NaN') || t.includes('undefined'))).toBe(false);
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
          if (visual.kind === 'line') {
            expect(visual.m * l.launcher.x + visual.b).toBeCloseTo(l.launcher.y, 9);
          }
          if (visual.kind === 'point') {
            const v = l.view ?? DEFAULT_VIEW;
            expect(visual.x >= v.xMin && visual.x <= v.xMax && visual.y >= v.yMin && visual.y <= v.yMax).toBe(true);
          }
        }
        const last = [...lesson.steps].reverse().find((s) => s.visual?.kind === 'parabola' || s.visual?.kind === 'line')?.visual;
        if (last?.kind === 'parabola') expect([last.a, last.b, last.c].map((x) => x.toFixed(9))).toEqual(f.map((x) => x.toFixed(9)));
        if (last?.kind === 'line') expect([0, last.m, last.b].map((x) => x.toFixed(9))).toEqual(f.map((x) => x.toFixed(9)));
      });

      it('the lesson ends with α (and v₀ with gravity)', () => {
        const answers = lesson.steps.map((s) => s.answer);
        // with a locked angle only v₀ has to be computed
        if (l.lockAngle === undefined) expect(answers.some((a) => Math.abs(a - angle) < 1e-9)).toBe(true);
        const lastAnswer = answers[answers.length - 1];
        if (speed !== undefined) expect(Math.abs(lastAnswer - speed)).toBeLessThan(1e-9);
        else expect(Math.abs(lastAnswer - angle)).toBeLessThan(1e-9);
      });
    });
  }
});

describe('Statistik: the statistics claims, recomputed by hand', () => {
  it('Mittelwert und Median: x̃ = 4.5, x̄ = 6 (pulled right by the outlier), and the targets sit there', () => {
    const s = [...WAIT_TIMES].sort((a, b) => a - b);
    expect(s).toEqual([2, 3, 3, 4, 4, 5, 6, 7, 9, 17]);
    expect(WAIT_MEDIAN).toBe((s[4] + s[5]) / 2);
    expect(WAIT_MEDIAN).toBe(4.5);
    expect(WAIT_MEAN).toBe(sumOf(WAIT_TIMES) / 10);
    expect(WAIT_MEAN).toBe(6);
    // without the outlier the mean would drop below 5, the median would barely move
    expect(sumOf(s.slice(0, 9)) / 9).toBeLessThan(5);
    const l = level('Mittelwert und Median');
    expect(l.bullseyes[0].x).toBe(WAIT_MEDIAN);
    expect(l.bins[0].x).toBe(WAIT_MEAN);
    expect((l.points ?? []).map((p) => p.x).sort((a, b) => a - b)).toEqual(s);
    // swapping mean and median misses: the path through the bin passes the mean, not the median, at the target height
    const { f } = STATISTIK_LESSONS['Mittelwert und Median'].expected;
    expect(Math.abs(evalF(f, WAIT_MEAN) - l.bullseyes[0].y)).toBeGreaterThan(1);
  });

  it('Häufigkeitstreppe: F = 0.08 / 0.36 / 0.52 / 0.76 / 1, median class 3, mode 2, 48 % rate 4 or 5', () => {
    const n = sumOf(RATING_COUNTS);
    expect(n).toBe(25);
    const F = RATING_COUNTS.map((_, j) => sumOf(RATING_COUNTS.slice(0, j + 1)) / n);
    expect(F.map((x) => x.toFixed(2))).toEqual(['0.08', '0.36', '0.52', '0.76', '1.00']);
    const medianClass = F.findIndex((x) => x >= 0.5) + 1;
    expect(medianClass).toBe(3);
    // the 13th value (n·p = 12.5 → 13) lies in class 3
    expect(sumOf(RATING_COUNTS.slice(0, 2))).toBeLessThan(13);
    expect(sumOf(RATING_COUNTS.slice(0, 3))).toBeGreaterThanOrEqual(13);
    const mode = RATING_COUNTS.indexOf(Math.max(...RATING_COUNTS)) + 1;
    expect(mode).toBe(2);
    expect(((RATING_COUNTS[3] + RATING_COUNTS[4]) / n) * 100).toBeCloseTo(48, 9);
    const l = level('Häufigkeitstreppe');
    // the staircase is the cumulative distribution
    expect(l.blocks.map((b) => b.h)).toEqual(F.map((x) => STEP_SCALE * x));
    expect(l.blocks.map((b) => b.x)).toEqual([1, 2, 3, 4, 5].map(ratingX));
    expect(RATING_TARGET).toEqual({ x: ratingX(3), y: STEP_SCALE * F[2] + STEP_GAP });
    // v₀ at 45° through the target
    const d = RATING_TARGET.x - l.launcher.x;
    const h = RATING_TARGET.y - l.launcher.y;
    expect(RATING_V0 ** 2).toBeCloseTo((G * d * d) / (d - h), 9);
    // the step of the next class blocks a throw that is too strong
    const tooFar = throwPath(l, 1, RATING_V0 + 0.6);
    expect(hitsBlock(l, tooFar, ratingX(4))).toBe(true);
  });

  it('Ausreisser-Zaun: Q1 = 4.5, Q3 = 8.5 (n·p-rule), fence 14.5, only 18 is an outlier', () => {
    const s = [...DELIVERY].sort((a, b) => a - b);
    expect(s).toEqual([3, 4, 4, 5, 6, 6, 7, 7, 8, 9, 10, 18]);
    // n·p = 3 and 9 are integers → mean of two neighbours
    expect(DELIVERY_BOX.q1).toBe((s[2] + s[3]) / 2);
    expect(DELIVERY_BOX.q3).toBe((s[8] + s[9]) / 2);
    expect(DELIVERY_BOX.median).toBe((s[5] + s[6]) / 2);
    expect(DELIVERY_BOX.iqr).toBe(4);
    expect(DELIVERY_BOX.upperFence).toBe(14.5);
    expect(DELIVERY_BOX.lowerFence).toBe(-1.5);
    expect(DELIVERY_BOX.outliers).toEqual([18]);
    expect(DELIVERY_BOX.upperWhisker).toBe(10);
    expect(18).toBeLessThan(8.5 + 3 * 4); // weak, not strong
    const l = level('Ausreisser-Zaun');
    expect((l.markers ?? []).map((m) => m.x)).toEqual([4.5, 6.5, 8.5, 14.5]);
    expect(l.bins[0].x).toBe(DELIVERY_BOX.upperFence);
    expect(l.bins[0].rim).toBe(l.launcher.y); // same height: R = v₀²/g applies
    expect(FENCE_V0).toBeCloseTo(Math.sqrt(G * (DELIVERY_BOX.upperFence - l.launcher.x)), 12);
    // the box blocks span Q1..median..Q3
    expect(l.blocks[0].x - l.blocks[0].w / 2).toBe(DELIVERY_BOX.q1);
    expect(l.blocks[1].x + l.blocks[1].w / 2).toBe(DELIVERY_BOX.q3);
    // the convention matters: linear interpolation (R type 7) gives Q1 = 4.75, Q3 = 8.25, fence 13.5 – that throw misses the bin
    const type7 = (p: number) => {
      const pos = (s.length - 1) * p;
      const i = Math.floor(pos);
      return s[i] + (pos - i) * (s[i + 1] - s[i]);
    };
    const fence7 = type7(0.75) + 1.5 * (type7(0.75) - type7(0.25));
    expect(fence7).toBeCloseTo(13.5, 9);
    const landing7 = l.launcher.x + fence7; // R = v₀²/g with v₀ = √(g·R)
    expect(Math.abs(landing7 - l.bins[0].x)).toBeGreaterThan((BIN_TOP_HALF + AMMO_RADIUS) * kOf(l));
  });

  it('Ein-Sigma-Bereich: x̄ = 10, s = 4 (n − 1), the targets are x̄ ± s and the vertex is at x̄', () => {
    expect(STUDY_MEAN).toBe(sumOf(STUDY_HOURS) / 8);
    const sq = sumOf(STUDY_HOURS.map((x) => (x - 10) ** 2));
    expect(sq).toBe(112);
    expect(STUDY_S).toBe(Math.sqrt(sq / 7));
    expect(STUDY_S).toBe(4);
    const l = level('Ein-Sigma-Bereich');
    expect(l.bullseyes.map((b) => b.x)).toEqual([STUDY_MEAN - STUDY_S, STUDY_MEAN + STUDY_S]);
    const { f } = STATISTIK_LESSONS['Ein-Sigma-Bereich'].expected;
    expect(-f[1] / (2 * f[0])).toBeCloseTo(STUDY_MEAN, 9);
    // σ (divided by n) would put the targets elsewhere
    expect(Math.abs(Math.sqrt(sq / 8) - STUDY_S)).toBeGreaterThan(0.2);
  });

  it('Regressionsflug: ŷ = 3.75 + 0.75x by least squares, through (x̄ | ȳ), R² = r²', () => {
    const n = AD_X.length;
    const sx = sumOf(AD_X);
    const sy = sumOf(AD_Y);
    const sxy = sumOf(AD_X.map((x, i) => x * AD_Y[i]));
    const sxx = sumOf(AD_X.map((x) => x * x));
    const syy = sumOf(AD_Y.map((y) => y * y));
    // textbook formulas with raw sums
    const b = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    const a = (sy - b * sx) / n;
    expect(b).toBeCloseTo(0.75, 12);
    expect(a).toBeCloseTo(3.75, 12);
    expect(AD_LINE.slope).toBeCloseTo(b, 12);
    expect(AD_LINE.intercept).toBeCloseTo(a, 12);
    const r = (n * sxy - sx * sy) / Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
    expect(r).toBeCloseTo(45 / Math.sqrt(60 * 39.5), 12);
    expect(AD_R).toBeCloseTo(r, 12);
    expect(AD_R2).toBeCloseTo(r * r, 12);
    // least squares: any other slope through the centroid has larger residuals
    const sse = (slope: number) => sumOf(AD_X.map((x, i) => (AD_Y[i] - (sy / n + slope * (x - sx / n))) ** 2));
    for (const db of [-0.05, 0.05]) expect(sse(0.75 + db)).toBeGreaterThan(sse(0.75));
    const l = level('Regressionsflug');
    expect(l.gravity).toBe(0);
    expect(l.launcher).toEqual({ x: 0, y: AD_LINE.intercept });
    expect(l.bullseyes[0]).toMatchObject({ x: sx / n, y: sy / n });
    expect(l.bullseyes[1]).toMatchObject({ x: AD_FORECAST_X, y: 3.75 + 0.75 * AD_FORECAST_X });
    expect(AD_FORECAST_X).toBeGreaterThan(Math.max(...AD_X)); // a real extrapolation
    expect(l.points).toEqual(AD_X.map((x, i) => ({ x, y: AD_Y[i] })));
  });
});
