import { derivative, type RealFunction } from './derivative';
import { LinearFunction } from './linear-function';

/**
 * Tangente an f in x0:   t(x) = f'(x0)·(x − x0) + f(x0)
 *
 * The tangent is the line that touches the curve at x0 with the same slope —
 * for a flight path this is the direction of flight at that moment.
 */
export function tangentAt(f: RealFunction, x0: number): LinearFunction {
  return LinearFunction.fromPointSlope({ x: x0, y: f(x0) }, derivative(f, x0));
}

/** Normale: perpendicular to the tangent, slope −1/m. Null if the tangent is horizontal. */
export function normalAt(f: RealFunction, x0: number): LinearFunction | null {
  const m = derivative(f, x0);
  if (Math.abs(m) < 1e-12) return null;
  return LinearFunction.fromPointSlope({ x: x0, y: f(x0) }, -1 / m);
}
