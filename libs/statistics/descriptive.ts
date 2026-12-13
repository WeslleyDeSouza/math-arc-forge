/**
 * Descriptive statistics of one variable (univariate data).
 * Pure functions on plain number arrays; inputs are never modified.
 */

function requireData(xs: readonly number[], name: string): void {
  if (xs.length === 0) throw new RangeError(`${name}: needs at least one value`);
}

/** The values in ascending order (a copy). */
export function sorted(xs: readonly number[]): number[] {
  return [...xs].sort((a, b) => a - b);
}

/** Sum Σxᵢ. */
export function sum(xs: readonly number[]): number {
  return xs.reduce((acc, x) => acc + x, 0);
}

/** Arithmetic mean  x̄ = (1/n)·Σxᵢ. */
export function mean(xs: readonly number[]): number {
  requireData(xs, 'mean');
  return sum(xs) / xs.length;
}

/**
 * Quantile x_p by the rule used in the FHNW BAI course ("n·p-Regel"):
 *
 *   sort the data: x₍₁₎ ≤ x₍₂₎ ≤ … ≤ x₍ₙ₎ and compute the position k = n·p.
 *   - k is an integer      →  x_p = (x₍ₖ₎ + x₍ₖ₊₁₎) / 2
 *   - k is not an integer  →  x_p = x₍⌈k⌉₎
 *
 * (This is the "empirical distribution with averaging" rule, R type 2.)
 * For p = 0.5 it is the ordinary median. Other software (Excel QUARTILE.INC,
 * R's default type 7) interpolates linearly and can give different quartiles.
 *
 * @param p probability, 0 ≤ p ≤ 1 (x₀ = minimum, x₁ = maximum)
 */
export function quantile(xs: readonly number[], p: number): number {
  requireData(xs, 'quantile');
  if (!(p >= 0 && p <= 1)) throw new RangeError(`quantile: p must lie in [0, 1], got ${p}`);
  const s = sorted(xs);
  const n = s.length;
  if (p === 0) return s[0];
  if (p === 1) return s[n - 1];
  const k = n * p;
  const rounded = Math.round(k);
  if (Math.abs(k - rounded) < 1e-9) {
    // integer position: mean of the k-th and the (k+1)-th value (1-based)
    return (s[rounded - 1] + s[Math.min(rounded, n - 1)]) / 2;
  }
  return s[Math.ceil(k) - 1];
}

/** Median x̃ = x_0.5: the middle value, or the mean of the two middle values when n is even. */
export function median(xs: readonly number[]): number {
  return quantile(xs, 0.5);
}

/** The three quartiles Q1 = x_0.25, Q2 = x_0.5 (median), Q3 = x_0.75 (n·p-rule, see `quantile`). */
export function quartiles(xs: readonly number[]): { q1: number; q2: number; q3: number } {
  return { q1: quantile(xs, 0.25), q2: quantile(xs, 0.5), q3: quantile(xs, 0.75) };
}

/** Interquartile range (Interquartilsabstand)  IQR = Q3 − Q1. */
export function iqr(xs: readonly number[]): number {
  const { q1, q3 } = quartiles(xs);
  return q3 - q1;
}

/** Range (Spannweite)  R = x_max − x_min. */
export function range(xs: readonly number[]): number {
  requireData(xs, 'range');
  return Math.max(...xs) - Math.min(...xs);
}

/**
 * Outlier fences (Ausreissergrenzen)
 *   lower = Q1 − c·IQR,  upper = Q3 + c·IQR
 * with c = 1.5 for (weak) outliers and c = 3 for strong outliers.
 */
export function outlierFences(xs: readonly number[], factor = 1.5): { lower: number; upper: number } {
  const { q1, q3 } = quartiles(xs);
  const spread = q3 - q1;
  return { lower: q1 - factor * spread, upper: q3 + factor * spread };
}

/** The values strictly outside the fences Q1 − c·IQR / Q3 + c·IQR (in ascending order). */
export function outliers(xs: readonly number[], factor = 1.5): number[] {
  const { lower, upper } = outlierFences(xs, factor);
  return sorted(xs).filter((x) => x < lower || x > upper);
}

/**
 * Five-number summary of a boxplot: the box runs from Q1 to Q3 with the
 * median inside; the whiskers end at the most extreme values that still lie
 * within the fences Q1 − 1.5·IQR / Q3 + 1.5·IQR; everything beyond is an outlier.
 */
export function boxplot(xs: readonly number[]): {
  q1: number;
  median: number;
  q3: number;
  iqr: number;
  lowerFence: number;
  upperFence: number;
  lowerWhisker: number;
  upperWhisker: number;
  outliers: number[];
} {
  const { q1, q2, q3 } = quartiles(xs);
  const { lower, upper } = outlierFences(xs);
  const inside = sorted(xs).filter((x) => x >= lower && x <= upper);
  return {
    q1,
    median: q2,
    q3,
    iqr: q3 - q1,
    lowerFence: lower,
    upperFence: upper,
    lowerWhisker: inside[0],
    upperWhisker: inside[inside.length - 1],
    outliers: outliers(xs),
  };
}

/** Sum of squared deviations from the mean  SQ = Σ(xᵢ − x̄)². */
export function sumOfSquares(xs: readonly number[]): number {
  const m = mean(xs);
  return xs.reduce((acc, x) => acc + (x - m) ** 2, 0);
}

/**
 * Sample variance (Stichprobenvarianz)  s² = Σ(xᵢ − x̄)² / (n − 1).
 * Use it when the data are a sample of a larger population (the usual case).
 */
export function sampleVariance(xs: readonly number[]): number {
  if (xs.length < 2) throw new RangeError('sampleVariance: needs at least two values');
  return sumOfSquares(xs) / (xs.length - 1);
}

/** Sample standard deviation (Stichproben-Standardabweichung)  s = √(Σ(xᵢ − x̄)² / (n − 1)). */
export function sampleStdDev(xs: readonly number[]): number {
  return Math.sqrt(sampleVariance(xs));
}

/**
 * Population variance (Varianz der Grundgesamtheit)  σ² = Σ(xᵢ − μ)² / n.
 * Use it when the data are the whole population.
 */
export function populationVariance(xs: readonly number[]): number {
  requireData(xs, 'populationVariance');
  return sumOfSquares(xs) / xs.length;
}

/** Population standard deviation  σ = √(Σ(xᵢ − μ)² / n). */
export function populationStdDev(xs: readonly number[]): number {
  return Math.sqrt(populationVariance(xs));
}

/** Coefficient of variation (Variationskoeffizient)  v = s / x̄ (sample standard deviation). */
export function coefficientOfVariation(xs: readonly number[]): number {
  return sampleStdDev(xs) / mean(xs);
}

/** One row of a frequency table. */
export interface FrequencyRow {
  /** The value (Merkmalsausprägung) aⱼ. */
  value: number;
  /** Absolute frequency hⱼ. */
  count: number;
  /** Relative frequency fⱼ = hⱼ / n. */
  relative: number;
  /** Cumulative absolute frequency Hⱼ = h₁ + … + hⱼ. */
  cumulative: number;
  /** Cumulative relative frequency Fⱼ = Hⱼ / n (empirical distribution function). */
  cumulativeRelative: number;
}

/**
 * Frequency table (Häufigkeitstabelle) of discrete data, sorted by value:
 *   hⱼ = number of xᵢ equal to aⱼ,  fⱼ = hⱼ / n,  Hⱼ = Σₖ≤ⱼ hₖ,  Fⱼ = Hⱼ / n.
 */
export function frequencyTable(xs: readonly number[]): FrequencyRow[] {
  requireData(xs, 'frequencyTable');
  const counts = new Map<number, number>();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  const n = xs.length;
  let cumulative = 0;
  return [...counts.keys()]
    .sort((a, b) => a - b)
    .map((value) => {
      const count = counts.get(value)!;
      cumulative += count;
      return { value, count, relative: count / n, cumulative, cumulativeRelative: cumulative / n };
    });
}

/** Relative frequencies fⱼ = hⱼ / n of the given absolute frequencies. */
export function relativeFrequencies(counts: readonly number[]): number[] {
  const n = sum(counts);
  if (n <= 0) throw new RangeError('relativeFrequencies: the counts must add up to more than 0');
  return counts.map((h) => h / n);
}

/**
 * Raw data from a frequency table: every value aⱼ repeated hⱼ times
 * (e.g. values [1, 2, 3] with counts [2, 1, 3] → 1 1 2 3 3 3).
 */
export function expandCounts(values: readonly number[], counts: readonly number[]): number[] {
  if (values.length !== counts.length) throw new RangeError('expandCounts: values and counts differ in length');
  return values.flatMap((v, j) => {
    if (!Number.isInteger(counts[j]) || counts[j] < 0) throw new RangeError('expandCounts: counts must be whole numbers ≥ 0');
    return Array<number>(counts[j]).fill(v);
  });
}

/** Mode(s) (Modus): the value(s) with the largest absolute frequency, ascending. */
export function modes(xs: readonly number[]): number[] {
  const table = frequencyTable(xs);
  const top = Math.max(...table.map((r) => r.count));
  return table.filter((r) => r.count === top).map((r) => r.value);
}
