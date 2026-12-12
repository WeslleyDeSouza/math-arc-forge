import { fmt, signed } from './format';
import { LinearFunction } from './linear-function';
import type { Vec2 } from './vector';

/**
 * Quadratische Funktion  f(x) = a·x² + b·x + c
 *
 * Every projectile under constant gravity flies along one of these.
 */
export class QuadraticFunction {
  constructor(
    readonly a: number,
    readonly b: number,
    readonly c: number,
  ) {}

  /** Scheitelpunktform  f(x) = a·(x − xs)² + ys, expanded to a, b, c. */
  static fromVertex(vertex: Vec2, a: number): QuadraticFunction {
    return new QuadraticFunction(a, -2 * a * vertex.x, a * vertex.x * vertex.x + vertex.y);
  }

  evaluate(x: number): number {
    return (this.a * x + this.b) * x + this.c; // Horner's scheme
  }

  /** f'(x) = 2a·x + b — the slope of the curve at x. */
  derivative(): LinearFunction {
    return new LinearFunction(2 * this.a, this.b);
  }

  /** D = b² − 4ac.  D > 0: two roots, D = 0: one, D < 0: none. */
  discriminant(): number {
    return this.b * this.b - 4 * this.a * this.c;
  }

  /**
   * Nullstellen, sorted ascending.
   *
   * The textbook formula x = (−b ± √D) / 2a loses precision when b² ≫ 4ac,
   * because −b and √D nearly cancel. We compute the "safe" root first
   * (same signs, no cancellation) and get the other from Vieta: x1·x2 = c/a.
   */
  roots(): number[] {
    if (this.a === 0) {
      const r = new LinearFunction(this.b, this.c).root();
      return r === null ? [] : [r];
    }
    const d = this.discriminant();
    if (d < 0) return [];
    if (d === 0) return [-this.b / (2 * this.a)];
    const q = -0.5 * (this.b + (this.b >= 0 ? 1 : -1) * Math.sqrt(d));
    return [q / this.a, this.c / q].sort((x1, x2) => x1 - x2);
  }

  /** Scheitelpunkt: where f'(x) = 0  ⇒  xs = −b / 2a. */
  vertex(): Vec2 | null {
    if (this.a === 0) return null;
    const x = -this.b / (2 * this.a);
    return { x, y: this.evaluate(x) };
  }

  toString(): string {
    if (this.a === 0) return new LinearFunction(this.b, this.c).toString();
    return `${fmt(this.a, 4)}x²${signed(this.b)}x${signed(this.c)}`;
  }
}
