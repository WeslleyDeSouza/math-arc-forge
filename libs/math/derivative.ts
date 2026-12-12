export type RealFunction = (x: number) => number;

/**
 * Numerical derivative via the central difference quotient
 *
 *   f'(x) ≈ ( f(x + h) − f(x − h) ) / 2h
 *
 * This is the Differenzenquotient from school, but symmetric: its error
 * shrinks with h² instead of h. h cannot go to 0 on a computer — below
 * ~1e-6 floating point rounding dominates and the result gets WORSE.
 */
export function derivative(f: RealFunction, x: number, h = 1e-5): number {
  return (f(x + h) - f(x - h)) / (2 * h);
}

/** f''(x) ≈ ( f(x + h) − 2f(x) + f(x − h) ) / h² — curvature. */
export function secondDerivative(f: RealFunction, x: number, h = 1e-4): number {
  return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
}

/** Returns f' as a function. */
export function derivativeOf(f: RealFunction, h = 1e-5): RealFunction {
  return (x) => derivative(f, x, h);
}
