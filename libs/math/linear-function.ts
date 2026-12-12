import { fmt, signed } from './format';
import type { Vec2 } from './vector';

/**
 * Lineare Funktion  f(x) = m·x + b
 *
 *   m … Steigung (slope):        Δy / Δx
 *   b … y-Achsenabschnitt:       f(0)
 */
export class LinearFunction {
  constructor(
    readonly m: number,
    readonly b: number,
  ) {}

  /** Line through two points: m = (y2 − y1) / (x2 − x1), then b = y1 − m·x1. */
  static fromPoints(p1: Vec2, p2: Vec2): LinearFunction {
    if (p1.x === p2.x) throw new Error('A vertical line is not a function of x.');
    const m = (p2.y - p1.y) / (p2.x - p1.x);
    return new LinearFunction(m, p1.y - m * p1.x);
  }

  /** Point-slope form: y − y0 = m·(x − x0). */
  static fromPointSlope(p: Vec2, m: number): LinearFunction {
    return new LinearFunction(m, p.y - m * p.x);
  }

  evaluate(x: number): number {
    return this.m * x + this.b;
  }

  /** Nullstelle: m·x + b = 0  ⇒  x = −b / m. A horizontal line has none. */
  root(): number | null {
    return this.m === 0 ? null : -this.b / this.m;
  }

  /** Steigungswinkel α = arctan(m), in radians. */
  angle(): number {
    return Math.atan(this.m);
  }

  toString(): string {
    return `${fmt(this.m)}x${signed(this.b)}`;
  }
}
