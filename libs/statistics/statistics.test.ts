import { describe, expect, it } from 'vitest';
import {
  boxplot,
  coefficientOfDetermination,
  correlation,
  expandCounts,
  frequencyTable,
  iqr,
  linearRegression,
  mean,
  median,
  modes,
  outlierFences,
  outliers,
  populationCovariance,
  populationStdDev,
  populationVariance,
  quantile,
  quartiles,
  range,
  relativeFrequencies,
  residuals,
  sampleCovariance,
  sampleStdDev,
  sampleVariance,
} from './index';

describe('location', () => {
  it('mean and median of an odd and an even sample', () => {
    // sorted 1 3 4 7 10
    expect(mean([7, 1, 4, 10, 3])).toBe(5);
    expect(median([7, 1, 4, 10, 3])).toBe(4);
    // sorted 2 3 5 9  →  (3 + 5) / 2
    expect(median([9, 2, 5, 3])).toBe(4);
    expect(mean([9, 2, 5, 3])).toBe(4.75);
  });

  it('does not modify the input', () => {
    const xs = [3, 1, 2];
    median(xs);
    quartiles(xs);
    expect(xs).toEqual([3, 1, 2]);
  });

  it('rejects empty data', () => {
    expect(() => mean([])).toThrow(RangeError);
    expect(() => quantile([], 0.5)).toThrow(RangeError);
    expect(() => quantile([1, 2], 1.2)).toThrow(RangeError);
  });
});

describe('quantiles (n·p-rule)', () => {
  it('takes the next value when n·p is not an integer', () => {
    // n = 5: Q1 at 1.25 → 2nd value, Q3 at 3.75 → 4th value
    expect(quartiles([7, 1, 4, 10, 3])).toEqual({ q1: 3, q2: 4, q3: 7 });
    // n = 7, p = 0.4: 2.8 → 3rd value
    expect(quantile([10, 20, 30, 40, 50, 60, 70], 0.4)).toBe(30);
  });

  it('averages two neighbours when n·p is an integer', () => {
    // n = 12: Q1 at 3 → (x₃ + x₄)/2, Q3 at 9 → (x₉ + x₁₀)/2
    const xs = [3, 4, 4, 5, 6, 6, 7, 7, 8, 9, 10, 18];
    expect(quartiles(xs)).toEqual({ q1: 4.5, q2: 6.5, q3: 8.5 });
    expect(iqr(xs)).toBe(4);
    // n = 10, p = 0.3: 0.3·10 = 3.0000000000000004 in floating point – still "integer"
    expect(quantile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.3)).toBe(3.5);
    // n = 20, p = 0.2: position 4 → (x₄ + x₅)/2
    const twenty = Array.from({ length: 20 }, (_, i) => 2 * i + 1); // 1, 3, 5, …
    expect(quantile(twenty, 0.2)).toBe(8);
  });

  it('p = 0 and p = 1 are minimum and maximum', () => {
    expect(quantile([4, 9, 1], 0)).toBe(1);
    expect(quantile([4, 9, 1], 1)).toBe(9);
    expect(range([4, 9, 1])).toBe(8);
  });
});

describe('outliers and boxplot', () => {
  const xs = [7, 4, 18, 3, 9, 6, 8, 5, 10, 4, 6, 7];

  it('fences Q1 − 1.5·IQR and Q3 + 1.5·IQR', () => {
    expect(outlierFences(xs)).toEqual({ lower: -1.5, upper: 14.5 });
    expect(outlierFences(xs, 3)).toEqual({ lower: -7.5, upper: 20.5 });
    expect(outliers(xs)).toEqual([18]);
    expect(outliers(xs, 3)).toEqual([]);
  });

  it('boxplot summary', () => {
    expect(boxplot(xs)).toEqual({
      q1: 4.5,
      median: 6.5,
      q3: 8.5,
      iqr: 4,
      lowerFence: -1.5,
      upperFence: 14.5,
      lowerWhisker: 3,
      upperWhisker: 10,
      outliers: [18],
    });
  });
});

describe('spread', () => {
  it('sample (n − 1) and population (n) variance', () => {
    // 1 3 4 7 10: x̄ = 5, Σ(x − x̄)² = 16 + 4 + 1 + 4 + 25 = 50
    const xs = [7, 1, 4, 10, 3];
    expect(sampleVariance(xs)).toBe(12.5);
    expect(populationVariance(xs)).toBe(10);
    expect(sampleStdDev(xs)).toBeCloseTo(Math.sqrt(12.5), 12);
    expect(populationStdDev(xs)).toBeCloseTo(Math.sqrt(10), 12);
  });

  it('a sample with s = 4', () => {
    // x̄ = 10, deviations −5 −4 −2 −2 1 2 3 7, Σ² = 112 → s² = 112/7 = 16, σ² = 112/8 = 14
    const xs = [11, 6, 17, 8, 13, 5, 12, 8];
    expect(mean(xs)).toBe(10);
    expect(sampleStdDev(xs)).toBe(4);
    expect(populationVariance(xs)).toBe(14);
    expect(() => sampleVariance([3])).toThrow(RangeError);
  });
});

describe('frequency table', () => {
  it('absolute, relative and cumulative frequencies', () => {
    const table = frequencyTable([2, 1, 3, 2, 3, 3, 1, 3]);
    expect(table).toEqual([
      { value: 1, count: 2, relative: 0.25, cumulative: 2, cumulativeRelative: 0.25 },
      { value: 2, count: 2, relative: 0.25, cumulative: 4, cumulativeRelative: 0.5 },
      { value: 3, count: 4, relative: 0.5, cumulative: 8, cumulativeRelative: 1 },
    ]);
    expect(modes([2, 1, 3, 2, 3, 3, 1, 3])).toEqual([3]);
    expect(modes([1, 2, 2, 1])).toEqual([1, 2]);
  });

  it('expands counts back into raw data', () => {
    expect(expandCounts([1, 2, 3], [2, 0, 3])).toEqual([1, 1, 3, 3, 3]);
    expect(relativeFrequencies([1, 3, 4])).toEqual([0.125, 0.375, 0.5]);
    expect(() => expandCounts([1, 2], [1])).toThrow(RangeError);
    // median of grouped data: n = 25, position 12.5 → 13th value
    const ratings = expandCounts([1, 2, 3, 4, 5], [2, 7, 4, 6, 6]);
    expect(median(ratings)).toBe(3);
    expect(mean(ratings)).toBeCloseTo(82 / 25, 12);
  });
});

describe('regression and correlation', () => {
  // x̄ = 3, ȳ = 4;  Σ(x − x̄)² = 10, Σ(y − ȳ)² = 6, Σ(x − x̄)(y − ȳ) = 6
  const xs = [1, 2, 3, 4, 5];
  const ys = [2, 4, 5, 4, 5];

  it('covariance', () => {
    expect(sampleCovariance(xs, ys)).toBe(1.5);
    expect(populationCovariance(xs, ys)).toBe(1.2);
  });

  it('least-squares line ŷ = 2.2 + 0.6x through (x̄ | ȳ)', () => {
    const line = linearRegression(xs, ys);
    expect(line.slope).toBeCloseTo(0.6, 12);
    expect(line.intercept).toBeCloseTo(2.2, 12);
    expect(line.predict(3)).toBeCloseTo(4, 12);
    const e = residuals(xs, ys, line);
    expect(e.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 12);
  });

  it('r and R² = r²', () => {
    const r = correlation(xs, ys);
    expect(r).toBeCloseTo(6 / Math.sqrt(60), 12);
    expect(coefficientOfDetermination(xs, ys)).toBeCloseTo(0.6, 12);
    expect(coefficientOfDetermination(xs, ys)).toBeCloseTo(r * r, 12);
  });

  it('perfect linear relations', () => {
    expect(correlation([1, 2, 3], [5, 3, 1])).toBeCloseTo(-1, 12);
    expect(correlation([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 12);
    expect(coefficientOfDetermination([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 12);
    expect(() => correlation([1, 1, 1], [1, 2, 3])).toThrow(RangeError);
    expect(() => linearRegression([1, 2], [1])).toThrow(RangeError);
  });
});
