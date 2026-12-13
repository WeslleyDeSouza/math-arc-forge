import { vec } from '@arcforge/math';
import { PhysicsWorld, RigidBody } from '@arcforge/physics';
import {
  binomialCdf,
  binomialPmf,
  combinations,
  distributionStandardDeviation,
  distributionVariance,
  expectedValue,
  laplace,
  mulberry32,
  normalCdf,
  normalProbability,
  normalQuantile,
} from '@arcforge/probability';
import { describe, expect, it } from 'vitest';
import { landingDistribution, sampleWind, simulateLandings, touchdownX, zoneAt, zoneProbability } from './chance';
import { AMMO, DEFAULT_VIEW, type LevelDef } from './levels';
import { WAHRSCHEINLICHKEIT_LESSONS } from './lessons-wahrscheinlichkeit';
import {
  FREE_THROWS,
  FREE_THROWS_AT_LEAST,
  FREE_THROWS_P,
  FREE_THROWS_Y,
  GUST,
  GUST_MEAN,
  GUST_P,
  GUST_Q975,
  GUST_SD,
  LOTTERY,
  LOTTERY_P,
  SCANNER,
  SCANNER_ALARM,
  SCANNER_BOTH,
  SCANNER_POSTERIOR,
  SCANNER_SCALE,
  WAHRSCHEINLICHKEIT_LEVELS,
  WHEEL,
  WHEEL_E,
  WHEEL_SD,
  rulerX,
} from './levels-wahrscheinlichkeit';

/** game.ts MAX_SPEED (not imported: game.ts pulls in PixiJS). */
const MAX_SPEED = 22;
const AMMO_RADIUS = 0.3;
const FIXED_DT = 1 / 240;

type Coeffs = [number, number, number];
const evalF = ([a, b, c]: Coeffs, x: number) => a * x * x + b * x + c;
const slopeF = ([a, b]: Coeffs, x: number) => 2 * a * x + b;
const rad = (d: number) => (d * Math.PI) / 180;

const level = (title: string): LevelDef => {
  const found = WAHRSCHEINLICHKEIT_LEVELS.find((l) => l.title === title);
  if (!found) throw new Error(`missing level ${title}`);
  return found;
};
const viewOf = (l: LevelDef) => l.view ?? DEFAULT_VIEW;
const kOf = (l: LevelDef) => (viewOf(l).xMax - viewOf(l).xMin) / 36;
const gOf = (l: LevelDef) => l.gravity * AMMO[l.ammo[0]].gravityScale;
const launchVelocity = (angle: number, speed: number) => vec(speed * Math.cos(rad(angle)), speed * Math.sin(rad(angle)));

/** x of the furthest target: the path has to be clear up to there. */
function lastTargetX(l: LevelDef): number {
  return Math.max(...l.bullseyes.map((b) => b.x), ...l.bins.map((b) => b.x), ...(l.zones ?? []).map((z) => z.to));
}

/** Does the path y = f(x), x0 ≤ x ≤ xEnd, touch a block (inflated by the ammunition radius)? Sampled finely. */
function hitsBlock(l: LevelDef, f: Coeffs, xEnd: number): boolean {
  const r = AMMO_RADIUS * kOf(l);
  for (let i = 0; i <= 4000; i++) {
    const x = l.launcher.x + ((xEnd - l.launcher.x) * i) / 4000;
    const y = evalF(f, x);
    if (l.blocks.some((b) => Math.abs(x - b.x) <= b.w / 2 + r && Math.abs(y - b.y) <= b.h / 2 + r)) return true;
  }
  return false;
}

/**
 * A real thrown ball in the physics engine, as game.ts does it: constant
 * wind acceleration until the first contact with the floor, the landing
 * point extrapolated from the state before that step.
 */
function physicsLanding(l: LevelDef, angle: number, speed: number, wind: number): number {
  const world = new PhysicsWorld();
  world.gravity = vec(0, -l.gravity);
  const floorY = viewOf(l).yMin;
  const floor = world.add(new RigidBody({ position: vec(0, floorY - 5), shape: { kind: 'box', width: 400, height: 10 }, isStatic: true }));
  const ammo = AMMO[l.ammo[0]];
  const ball = world.add(
    new RigidBody({
      position: l.launcher,
      velocity: launchVelocity(angle, speed),
      shape: { kind: 'circle', radius: AMMO_RADIUS * kOf(l) },
      gravityScale: ammo.gravityScale,
      acceleration: vec(wind, 0),
    }),
  );
  for (let i = 0; i < 240 * 10; i++) {
    const pre = { position: ball.position, velocity: ball.velocity, acceleration: vec(wind, -l.gravity * ammo.gravityScale) };
    const events = world.step(FIXED_DT);
    if (events.some((e) => e.a === floor || e.b === floor)) return touchdownX(pre.position, pre.velocity, pre.acceleration, floorY)!;
  }
  throw new Error('ball never landed');
}

describe('Wahrscheinlichkeitsrechnung levels', () => {
  it('all belong to the topic and have a lesson', () => {
    expect(WAHRSCHEINLICHKEIT_LEVELS.length).toBeGreaterThanOrEqual(4);
    for (const l of WAHRSCHEINLICHKEIT_LEVELS) {
      expect(l.topic).toBe('Wahrscheinlichkeitsrechnung');
      expect(WAHRSCHEINLICHKEIT_LESSONS[l.title], l.title).toBeDefined();
      expect(l.solution.length).toBeGreaterThan(0);
      expect(l.task.includes('ß') || l.solution.includes('ß'), l.title).toBe(false);
    }
    expect(Object.keys(WAHRSCHEINLICHKEIT_LESSONS).sort()).toEqual(WAHRSCHEINLICHKEIT_LEVELS.map((l) => l.title).sort());
  });

  for (const l of WAHRSCHEINLICHKEIT_LEVELS) {
    describe(l.title, () => {
      const lesson = WAHRSCHEINLICHKEIT_LESSONS[l.title];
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
        expect(v0).toBeLessThanOrEqual(MAX_SPEED);
      });

      it('hits every bullseye, falls into every bin and lands in the zone (without wind)', () => {
        expect(l.bullseyes.length + l.bins.length + (l.zones?.length ?? 0)).toBeGreaterThan(0);
        for (const b of l.bullseyes) expect(Math.abs(evalF(f, b.x) - b.y), `bullseye ${b.x}`).toBeLessThanOrEqual(0.3 * k);
        for (const b of l.bins) {
          expect(Math.abs(evalF(f, b.x) - b.rim), `bin ${b.x}`).toBeLessThanOrEqual(0.05 * k);
          expect(slopeF(f, b.x), `bin ${b.x} descending`).toBeLessThan(0);
        }
        if (l.zones?.length) {
          const x = touchdownX(l.launcher, launchVelocity(angle, speed!), vec(0, -gOf(l)), viewOf(l).yMin)!;
          expect(zoneAt(x, l.zones)).not.toBeNull();
        }
      });

      it('does not hit a block before the last target', () => {
        expect(hitsBlock(l, f, lastTargetX(l))).toBe(false);
      });

      it('targets, points and zones lie inside the view', () => {
        const v = viewOf(l);
        const inside = (p: { x: number; y: number }) => p.x > v.xMin && p.x < v.xMax && p.y >= v.yMin && p.y < v.yMax;
        for (const p of [...l.bullseyes, ...l.bins.map((b) => ({ x: b.x, y: b.rim })), l.launcher, ...(l.points ?? [])]) {
          expect(inside(p), `${p.x} | ${p.y}`).toBe(true);
        }
        for (const z of l.zones ?? []) expect(z.from > v.xMin && z.to < v.xMax && z.from < z.to).toBe(true);
      });

      it('lesson has one correct option and complete, finite steps', () => {
        expect(lesson.approach.options.filter((o) => o.correct).length).toBe(1);
        for (const o of lesson.approach.options) expect(o.feedback.length).toBeGreaterThan(0);
        expect(lesson.skills.some((s) => s === 'Kombinatorik' || s === 'Wahrscheinlichkeit & Verteilungen')).toBe(true);
        for (const step of lesson.steps) {
          expect(Number.isFinite(step.answer), step.prompt).toBe(true);
          expect(step.hint.length, step.prompt).toBeGreaterThan(0);
          expect(step.why?.length ?? 0, `why: ${step.prompt}`).toBeGreaterThan(0);
          expect(step.formula?.length ?? 0, `formula: ${step.prompt}`).toBeGreaterThan(0);
          expect(step.values, `values: ${step.prompt}`).toBeDefined();
          for (const row of step.values!.rows) expect(row.length).toBe(step.values!.head.length);
        }
        const texts = [lesson.theory, ...lesson.given, ...lesson.sought, ...lesson.steps.flatMap((s) => [s.why ?? '', s.prompt, s.hint, s.solution])];
        expect(texts.some((t) => t.includes('ß'))).toBe(false);
      });

      it('marks key probability results, and they are math steps', () => {
        const keys = lesson.steps.filter((s) => s.key);
        expect(keys.length).toBeGreaterThanOrEqual(1);
        expect(keys.length).toBeLessThanOrEqual(3);
        for (const s of keys) expect(s.kind ?? 'math', s.prompt).toBe('math');
        // the launch itself is only physics
        for (const s of lesson.steps) if (/^(v₀|α in Grad) =$/.test(s.prompt)) expect(s.kind, s.prompt).toBe('physics');
      });

      it('visuals are consistent with the lesson', () => {
        for (const { visual } of lesson.steps) {
          if (!visual) continue;
          if (visual.kind === 'angle' && visual.x === l.launcher.x && visual.y === l.launcher.y) expect(visual.degrees).toBeCloseTo(angle, 9);
          if (visual.kind === 'parabola') expect(visual.a * visual.from ** 2 + visual.b * visual.from + visual.c).toBeCloseTo(l.launcher.y, 6);
          if (visual.kind === 'point') {
            const v = viewOf(l);
            expect(visual.x >= v.xMin && visual.x <= v.xMax && visual.y >= v.yMin && visual.y <= v.yMax).toBe(true);
          }
        }
        const last = [...lesson.steps].reverse().find((s) => s.visual?.kind === 'parabola' || s.visual?.kind === 'line')?.visual;
        if (last?.kind === 'parabola') expect([last.a, last.b, last.c].map((x) => x.toFixed(9))).toEqual(f.map((x) => x.toFixed(9)));
        if (last?.kind === 'line') expect([0, last.m, last.b]).toEqual(f);
      });

      it('the launch is one of the computed results', () => {
        const answers = lesson.steps.map((s) => s.answer);
        if (l.lockAngle === undefined) expect(answers.some((a) => Math.abs(a - angle) < 1e-9)).toBe(true);
        if (speed !== undefined) expect(answers.some((a) => Math.abs(a - speed) < 1e-9)).toBe(true);
      });
    });
  }
});

describe('Wahrscheinlichkeitsrechnung: the probabilities', () => {
  const answer = (title: string, prompt: string) => {
    const step = WAHRSCHEINLICHKEIT_LESSONS[title].steps.find((s) => s.prompt === prompt);
    if (!step) throw new Error(`missing step ${prompt}`);
    return step.answer;
  };

  it('Lose ziehen: hypergeometric 36/120 = 0.3, checked by brute force and by the tree', () => {
    expect(answer('Lose ziehen', 'mögliche Fälle |Ω| =')).toBe(combinations(10, 3));
    expect(LOTTERY_P).toBeCloseTo(laplace(36, 120), 15);
    // all 3-subsets of 10 tickets, tickets 0..3 are the winners
    let all = 0;
    let good = 0;
    for (let a = 0; a < 10; a++)
      for (let b = a + 1; b < 10; b++)
        for (let c = b + 1; c < 10; c++) {
          all++;
          if ([a, b, c].filter((t) => t < LOTTERY.winners).length === LOTTERY.wanted) good++;
        }
    expect([all, good]).toEqual([120, 36]);
    // tree: 3 orders · (4/10 · 3/9 · 6/8)
    expect(3 * (4 / 10) * (3 / 9) * (6 / 8)).toBeCloseTo(LOTTERY_P, 12);
    // the decoy of the approach: binomial with replacement
    expect(binomialPmf(3, 0.4, 2)).toBeCloseTo(0.288, 12);
    const l = level('Lose ziehen');
    expect(l.bins[0].x).toBe(rulerX(LOTTERY_P));
    expect(l.bins[0].rim).toBe(l.launcher.y); // same height: R = v₀²/g at 45°
    expect(WAHRSCHEINLICHKEIT_LESSONS['Lose ziehen'].expected.speed! ** 2 / 9.81).toBeCloseTo(l.bins[0].x - l.launcher.x, 9);
  });

  it('Glücksrad: E = 5, Var = 16, σ = 4, unfair by 1 CHF, target at the vertex (E | σ)', () => {
    const d = { values: [...WHEEL.values], probabilities: [...WHEEL.probabilities] };
    expect(expectedValue(d)).toBeCloseTo(WHEEL_E, 12);
    expect(distributionVariance(d)).toBeCloseTo(16, 12);
    expect(distributionStandardDeviation(d)).toBeCloseTo(WHEEL_SD, 12);
    expect(expectedValue(d) - WHEEL.stake).toBeCloseTo(-1, 12);
    const l = level('Glücksrad');
    expect(l.bullseyes[0]).toMatchObject({ x: WHEEL_E, y: WHEEL_SD });
    const { f } = WAHRSCHEINLICHKEIT_LESSONS['Glücksrad'].expected;
    expect(-f[1] / (2 * f[0])).toBeCloseTo(WHEEL_E, 9);
    expect(evalF(f, WHEEL_E)).toBeCloseTo(WHEEL_SD, 9);
  });

  it('Bayes: P(D | A) = 0.4 is the slope of the line to B, and a simulation agrees', () => {
    expect(SCANNER_BOTH).toBeCloseTo(0.09, 12);
    expect(SCANNER_ALARM).toBeCloseTo(0.225, 12);
    expect(SCANNER_POSTERIOR).toBeCloseTo(0.4, 12);
    const b = level('Bayes: Alarm im Prüfgerät').bullseyes[0];
    expect(b.y / b.x).toBeCloseTo(SCANNER_POSTERIOR, 12);
    expect(b).toMatchObject({ x: SCANNER_SCALE * SCANNER_ALARM, y: SCANNER_SCALE * SCANNER_BOTH });
    // seeded Monte-Carlo of the factory: share of defective parts among the alarms
    const random = mulberry32(11);
    let alarms = 0;
    let defectAlarms = 0;
    for (let i = 0; i < 40000; i++) {
      const defect = random() < SCANNER.defect;
      const alarm = random() < (defect ? SCANNER.sensitivity : SCANNER.falseAlarm);
      if (alarm) {
        alarms++;
        if (defect) defectAlarms++;
      }
    }
    const se = Math.sqrt((SCANNER_POSTERIOR * (1 - SCANNER_POSTERIOR)) / alarms);
    expect(Math.abs(defectAlarms / alarms - SCANNER_POSTERIOR)).toBeLessThan(4 * se);
  });

  it('Zehn Freiwürfe: B(10, 0.7), the missing bar, P(X ≥ 8), and a seeded simulation', () => {
    const { n, p, k } = FREE_THROWS;
    expect(FREE_THROWS_P).toBeCloseTo(45 * 0.7 ** 8 * 0.3 ** 2, 12);
    expect(FREE_THROWS_AT_LEAST).toBeCloseTo(binomialPmf(n, p, 8) + binomialPmf(n, p, 9) + binomialPmf(n, p, 10), 12);
    expect(FREE_THROWS_AT_LEAST).toBeCloseTo(1 - binomialCdf(n, p, 7), 12);
    const l = level('Zehn Freiwürfe');
    expect(l.bullseyes[0]).toMatchObject({ x: k, y: FREE_THROWS_Y });
    // every other bar is pinned, the one at k is missing
    expect(l.points!.map((pt) => pt.x)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 9, 10]);
    for (const pt of l.points!) expect(pt.y).toBeCloseTo(20 * binomialPmf(n, p, pt.x), 12);
    // 20 000 seeded series of 10 free throws
    const random = mulberry32(8);
    const series = 20000;
    let eight = 0;
    for (let s = 0; s < series; s++) {
      let hits = 0;
      for (let i = 0; i < n; i++) if (random() < p) hits++;
      if (hits === k) eight++;
    }
    const se = Math.sqrt((FREE_THROWS_P * (1 - FREE_THROWS_P)) / series);
    expect(Math.abs(eight / series - FREE_THROWS_P)).toBeLessThan(4 * se);
  });

  describe('Windböe', () => {
    const l = level('Windböe: Landezone');
    const { angle, speed } = WAHRSCHEINLICHKEIT_LESSONS['Windböe: Landezone'].expected;
    const velocity = launchVelocity(angle, speed!);
    const floorY = viewOf(l).yMin;

    it('the landing point is N(14.3, 1.5) and P = Φ(1) − Φ(−1.4)', () => {
      expect(l.wind).toEqual(GUST.wind);
      expect(l.zones).toHaveLength(1);
      const dist = landingDistribution(l.launcher, velocity, gOf(l), l.wind!, floorY)!;
      expect(dist.time).toBeCloseTo(1, 12);
      expect(dist.mean).toBeCloseTo(GUST_MEAN, 9);
      expect(dist.sd).toBeCloseTo(GUST_SD, 9);
      expect(GUST_P).toBeCloseTo(normalCdf(1) - normalCdf(-1.4), 12);
      expect(GUST_P).toBeCloseTo(0.7606, 4);
      expect(zoneProbability(dist, l.zones!)).toBeCloseTo(GUST_P, 12);
      expect(normalProbability(GUST.zone.from, GUST.zone.to, GUST_MEAN, GUST_SD)).toBeCloseTo(GUST_P, 12);
      expect(GUST_Q975).toBeCloseTo(14.3 + 1.959964 * 1.5, 5);
      expect(normalCdf(GUST_Q975, GUST_MEAN, GUST_SD)).toBeCloseTo(0.975, 10);
      // the zone is centred on the windless landing point
      expect((GUST.zone.from + GUST.zone.to) / 2).toBeCloseTo(GUST.aim, 12);
    });

    it('the physics engine lands where the formula says, with and without wind', () => {
      for (const wind of [0, 2.5, -4, GUST.wind.mean]) {
        const expected = l.launcher.x + velocity.x * 1 + 0.5 * wind;
        expect(physicsLanding(l, angle, speed!, wind), `wind ${wind}`).toBeCloseTo(expected, 6);
      }
    });

    it('a seeded simulation of 4000 throws hits the zone at the computed rate', () => {
      const n = 4000;
      const landings = simulateLandings(l.launcher, velocity, gOf(l), l.wind!, floorY, n, mulberry32(GUST.wind.seed));
      expect(landings).toHaveLength(n);
      const rate = landings.filter((x) => zoneAt(x, l.zones!)).length / n;
      const se = Math.sqrt((GUST_P * (1 - GUST_P)) / n);
      expect(Math.abs(rate - GUST_P)).toBeLessThan(4 * se);
      // and the landing points have the predicted mean and spread
      const mean = landings.reduce((a, b) => a + b, 0) / n;
      const sd = Math.sqrt(landings.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
      expect(Math.abs(mean - GUST_MEAN)).toBeLessThan(4 * (GUST_SD / Math.sqrt(n)));
      expect(Math.abs(sd - GUST_SD)).toBeLessThan(0.1);
      // the furthest 2.5 %
      const beyond = landings.filter((x) => x > GUST_Q975).length / n;
      expect(Math.abs(beyond - 0.025)).toBeLessThan(4 * Math.sqrt((0.025 * 0.975) / n));
    });

    it('a few real physics throws with seeded gusts land exactly as simulated', () => {
      const random = mulberry32(5);
      const formula = mulberry32(5);
      for (let i = 0; i < 5; i++) {
        const wind = sampleWind(random, l.wind!);
        const [simulated] = simulateLandings(l.launcher, velocity, gOf(l), l.wind!, floorY, 1, formula);
        expect(physicsLanding(l, angle, speed!, wind)).toBeCloseTo(simulated, 6);
      }
    });

    it('a clearly wrong v₀ is much less likely to land in the zone', () => {
      const chance = (v0: number) => zoneProbability(landingDistribution(l.launcher, launchVelocity(0, v0), gOf(l), l.wind!, floorY)!, l.zones!);
      for (const v0 of [9.5, 14.5]) expect(chance(v0), `v₀ = ${v0}`).toBeLessThan(GUST_P - 0.3);
      // the zone is centred on the windless landing point; centring μ_X instead (v₀ = 11.7) would be slightly better
      expect(chance(11.7)).toBeCloseTo(normalProbability(-1.2, 1.2), 9);
      expect(chance(11.7)).toBeGreaterThan(GUST_P);
      expect(normalQuantile(0.5, GUST_MEAN, GUST_SD)).toBeCloseTo(GUST_MEAN, 9);
    });
  });
});
