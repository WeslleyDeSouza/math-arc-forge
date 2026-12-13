/**
 * Bivariate statistics of paired data (xᵢ | yᵢ): covariance, Pearson's
 * correlation coefficient and the least-squares regression line ŷ = a + b·x.
 * Pure functions on plain number arrays.
 */
import { mean } from './descriptive';

function requirePairs(xs: readonly number[], ys: readonly number[], min: number, name: string): void {
  if (xs.length !== ys.length) throw new RangeError(`${name}: x and y must have the same length`);
  if (xs.length < min) throw new RangeError(`${name}: needs at least ${min} pairs`);
}

/** Sum of the cross products of the deviations  SP = Σ(xᵢ − x̄)(yᵢ − ȳ). */
export function sumOfProducts(xs: readonly number[], ys: readonly number[]): number {
  requirePairs(xs, ys, 1, 'sumOfProducts');
  const mx = mean(xs);
  const my = mean(ys);
  return xs.reduce((acc, x, i) => acc + (x - mx) * (ys[i] - my), 0);
}

/** Sample covariance (empirische Kovarianz der Stichprobe)  s_xy = Σ(xᵢ − x̄)(yᵢ − ȳ) / (n − 1). */
export function sampleCovariance(xs: readonly number[], ys: readonly number[]): number {
  requirePairs(xs, ys, 2, 'sampleCovariance');
  return sumOfProducts(xs, ys) / (xs.length - 1);
}

/** Population covariance  σ_xy = Σ(xᵢ − μ_x)(yᵢ − μ_y) / n. */
export function populationCovariance(xs: readonly number[], ys: readonly number[]): number {
  requirePairs(xs, ys, 1, 'populationCovariance');
  return sumOfProducts(xs, ys) / xs.length;
}

/**
 * Pearson correlation coefficient
 *   r = s_xy / (s_x·s_y) = Σ(xᵢ − x̄)(yᵢ − ȳ) / √(Σ(xᵢ − x̄)² · Σ(yᵢ − ȳ)²),
 * −1 ≤ r ≤ 1. The factor 1/(n − 1) cancels, so sample and population give the same r.
 */
export function correlation(xs: readonly number[], ys: readonly number[]): number {
  requirePairs(xs, ys, 2, 'correlation');
  const sxx = sumOfProducts(xs, xs);
  const syy = sumOfProducts(ys, ys);
  if (sxx === 0 || syy === 0) throw new RangeError('correlation: undefined when x or y is constant');
  return sumOfProducts(xs, ys) / Math.sqrt(sxx * syy);
}

/** A regression line ŷ = a + b·x. */
export interface RegressionLine {
  /** Intercept a (Achsenabschnitt): ŷ at x = 0. */
  intercept: number;
  /** Slope b (Steigung): change of ŷ per unit of x. */
  slope: number;
  /** ŷ(x) = a + b·x. */
  predict: (x: number) => number;
}

/**
 * Least-squares regression line (Methode der kleinsten Quadrate) ŷ = a + b·x:
 *   b = s_xy / s_x² = Σ(xᵢ − x̄)(yᵢ − ȳ) / Σ(xᵢ − x̄)²   (= r·s_y / s_x)
 *   a = ȳ − b·x̄
 * It minimises Σ(yᵢ − ŷᵢ)² and always passes through the centroid (x̄ | ȳ).
 */
export function linearRegression(xs: readonly number[], ys: readonly number[]): RegressionLine {
  requirePairs(xs, ys, 2, 'linearRegression');
  const sxx = sumOfProducts(xs, xs);
  if (sxx === 0) throw new RangeError('linearRegression: undefined when all x are equal');
  const slope = sumOfProducts(xs, ys) / sxx;
  const intercept = mean(ys) - slope * mean(xs);
  return { intercept, slope, predict: (x: number) => intercept + slope * x };
}

/** Residuals eᵢ = yᵢ − ŷᵢ of a line ŷ = a + b·x. */
export function residuals(xs: readonly number[], ys: readonly number[], line: Pick<RegressionLine, 'intercept' | 'slope'>): number[] {
  requirePairs(xs, ys, 1, 'residuals');
  return xs.map((x, i) => ys[i] - (line.intercept + line.slope * x));
}

/**
 * Coefficient of determination (Bestimmtheitsmass) of the least-squares line
 *   R² = 1 − Σ(yᵢ − ŷᵢ)² / Σ(yᵢ − ȳ)²  = r²,
 * the share of the variance of y that the line explains (0 ≤ R² ≤ 1).
 */
export function coefficientOfDetermination(xs: readonly number[], ys: readonly number[]): number {
  requirePairs(xs, ys, 2, 'coefficientOfDetermination');
  const syy = sumOfProducts(ys, ys);
  if (syy === 0) throw new RangeError('coefficientOfDetermination: undefined when y is constant');
  const sse = residuals(xs, ys, linearRegression(xs, ys)).reduce((acc, e) => acc + e * e, 0);
  return 1 - sse / syy;
}
