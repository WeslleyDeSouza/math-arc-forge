import { vec, type Vec2 } from '@arcforge/math';
import { normalProbability, sampleNormal, type Random } from '@arcforge/probability';

/**
 * Chance in the game: a random horizontal wind per throw and landing zones
 * on the floor. Kept free of PixiJS so the tests can replay throws.
 */

/**
 * Horizontal wind as a random variable: every throw draws its own constant
 * acceleration W ~ N(mean, sd²) (units/s², positive = towards +x) from a
 * seeded generator, so the sequence of gusts can be replayed.
 */
export interface Wind {
  mean: number;
  sd: number;
  /** Seed of the generator; every (re)start of the level replays the same gusts. */
  seed?: number;
}

/** A stretch of the floor: a throw counts when it first touches the floor between `from` and `to`. */
export interface Zone {
  from: number;
  to: number;
  label?: string;
  /** The zone's position is a calculated result (see LevelDef: given vs. sought). */
  sought?: boolean;
}

/** The zone that contains x, if any. */
export function zoneAt(x: number, zones: readonly Zone[]): Zone | null {
  return zones.find((zone) => x >= zone.from && x <= zone.to) ?? null;
}

/** One gust: W = μ + σ·Z with Z ~ N(0, 1) from Box–Muller. */
export function sampleWind(random: Random, wind: Wind): number {
  return sampleNormal(random, wind.mean, wind.sd);
}

/**
 * Where a body in free flight under the constant acceleration a reaches the
 * height floorY (the first time, moving on):
 *
 *   y(t) = y₀ + vy·t + ½·ay·t² = floorY   →   smallest t > 0
 *   x(t) = x₀ + vx·t + ½·ax·t²
 *
 * The game uses it with the state just before the step in which the ball
 * hit the floor, so the landing point is exact instead of "wherever the
 * ball happened to be in that 1/240 s step" (and not shifted by its radius).
 */
export function touchdownX(position: Vec2, velocity: Vec2, acceleration: Vec2, floorY: number): number | null {
  const t = touchdownTime(position.y, velocity.y, acceleration.y, floorY);
  if (t === null) return null;
  return position.x + velocity.x * t + 0.5 * acceleration.x * t * t;
}

function touchdownTime(y0: number, vy: number, ay: number, floorY: number): number | null {
  // ½·ay·t² + vy·t + (y₀ − floorY) = 0
  const a = 0.5 * ay;
  const b = vy;
  const c = y0 - floorY;
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) return null;
    const t = -c / b;
    return t >= 0 ? t : null;
  }
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const root = Math.sqrt(disc);
  const roots = [(-b - root) / (2 * a), (-b + root) / (2 * a)].filter((t) => t >= -1e-12).sort((p, q) => p - q);
  return roots.length ? Math.max(0, roots[0]) : null;
}

/**
 * The landing point of a throw with random wind, as a random variable.
 *
 * The wind only acts horizontally, so the flight time T does not depend on
 * it: T solves y₀ + vy·T − ½·g·T² = floorY. Then
 *
 *   X = x₀ + vx·T + ½·W·T²
 *
 * is a linear function of W ~ N(μ, σ²), hence normally distributed with
 *
 *   E(X) = x₀ + vx·T + ½·μ·T²,   σ_X = ½·σ·T².
 *
 * Assumes nothing is in the way (true for the zone levels; their tests check it).
 */
export function landingDistribution(
  origin: Vec2,
  velocity: Vec2,
  gravity: number,
  wind: Wind,
  floorY: number,
): { mean: number; sd: number; time: number } | null {
  const time = touchdownTime(origin.y, velocity.y, -gravity, floorY);
  if (time === null) return null;
  const half = 0.5 * time * time;
  return { mean: origin.x + velocity.x * time + half * wind.mean, sd: half * wind.sd, time };
}

/** P(X in one of the zones) = Σ Φ(z₂) − Φ(z₁) over the (non-overlapping) zones. */
export function zoneProbability(landing: { mean: number; sd: number }, zones: readonly Zone[]): number {
  if (landing.sd === 0) return zoneAt(landing.mean, zones) ? 1 : 0;
  return zones.reduce((sum, zone) => sum + normalProbability(zone.from, zone.to, landing.mean, landing.sd), 0);
}

/**
 * Monte-Carlo: n throws with the same launch, each with its own gust.
 * Returns the landing points (free flight, no obstacles) – the empirical
 * counterpart of landingDistribution.
 */
export function simulateLandings(
  origin: Vec2,
  velocity: Vec2,
  gravity: number,
  wind: Wind,
  floorY: number,
  n: number,
  random: Random,
): number[] {
  const landings: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = touchdownX(origin, velocity, vec(sampleWind(random, wind), -gravity), floorY);
    if (x !== null) landings.push(x);
  }
  return landings;
}
