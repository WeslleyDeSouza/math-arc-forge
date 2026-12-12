import type { RealFunction } from './derivative';
import type { LinearFunction } from './linear-function';
import { QuadraticFunction } from './quadratic-function';
import type { Vec2 } from './vector';

/** Schnittpunkt zweier Geraden: m1·x + b1 = m2·x + b2. Null if parallel. */
export function intersectLines(f: LinearFunction, g: LinearFunction): Vec2 | null {
  if (f.m === g.m) return null;
  const x = (g.b - f.b) / (f.m - g.m);
  return { x, y: f.evaluate(x) };
}

/**
 * Schnittpunkte Gerade / Parabel: set them equal and move everything to
 * one side →  a·x² + (b − m)·x + (c − n) = 0, an ordinary quadratic.
 */
export function intersectLineQuadratic(line: LinearFunction, q: QuadraticFunction): Vec2[] {
  return new QuadraticFunction(q.a, q.b - line.m, q.c - line.b)
    .roots()
    .map((x) => ({ x, y: line.evaluate(x) }));
}

/**
 * Bisection: finds a root of any continuous f in [lo, hi], provided f changes
 * sign there (Zwischenwertsatz). Slow but cannot fail.
 */
export function bisect(f: RealFunction, lo: number, hi: number, tolerance = 1e-9): number | null {
  let fLo = f(lo);
  const fHi = f(hi);
  if (fLo === 0) return lo;
  if (fHi === 0) return hi;
  if (fLo * fHi > 0) return null;
  while (hi - lo > tolerance) {
    const mid = (lo + hi) / 2;
    const fMid = f(mid);
    if (fMid === 0) return mid;
    if (fLo * fMid < 0) {
      hi = mid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }
  return (lo + hi) / 2;
}
