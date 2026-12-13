import { describe, expect, it } from 'vitest';
import {
  binomialCdf,
  binomialCoefficient,
  binomialMoments,
  binomialPmf,
  combinations,
  combinationsWithRepetition,
  distributionStandardDeviation,
  distributionVariance,
  erf,
  erfc,
  expectedValue,
  factorial,
  laplace,
  mulberry32,
  normalCdf,
  normalPdf,
  normalProbability,
  normalQuantile,
  permutations,
  permutationsWithRepetition,
  sampleNormal,
  variations,
  variationsWithRepetition,
} from './distributions';

describe('counting', () => {
  it('factorial', () => {
    expect([0, 1, 5, 10].map(factorial)).toEqual([1, 1, 120, 3628800]);
    expect(() => factorial(-1)).toThrow();
    expect(() => factorial(2.5)).toThrow();
  });

  it('binomial coefficient', () => {
    expect(binomialCoefficient(49, 6)).toBe(13983816);
    expect(binomialCoefficient(10, 3)).toBe(120);
    expect(binomialCoefficient(7, 0)).toBe(1);
    expect(binomialCoefficient(7, 8)).toBe(0);
    // Pascal: C(n, k) = C(n − 1, k − 1) + C(n − 1, k), and the row sums to 2ⁿ
    for (let n = 1; n <= 30; n++) {
      let row = 0;
      for (let k = 0; k <= n; k++) {
        row += binomialCoefficient(n, k);
        if (k > 0) expect(binomialCoefficient(n, k)).toBe(binomialCoefficient(n - 1, k - 1) + binomialCoefficient(n - 1, k));
      }
      expect(row).toBe(2 ** n);
    }
  });

  it('permutations, variations, combinations', () => {
    expect(permutations(4)).toBe(24);
    expect(permutationsWithRepetition([3, 2, 1])).toBe(60); // ANANAS
    expect(permutationsWithRepetition([1, 1, 1, 1])).toBe(24);
    expect(variations(10, 3)).toBe(720);
    expect(variations(3, 4)).toBe(0);
    expect(variationsWithRepetition(10, 4)).toBe(10000);
    expect(combinations(49, 6)).toBe(13983816);
    expect(combinationsWithRepetition(3, 2)).toBe(6); // {aa, ab, ac, bb, bc, cc}
    expect(combinationsWithRepetition(6, 3)).toBe(56);
    // ordered = unordered · k!
    expect(variations(12, 4)).toBe(combinations(12, 4) * factorial(4));
  });

  it('Laplace', () => {
    expect(laplace(1, 6)).toBeCloseTo(1 / 6, 15);
    expect(laplace(5, 36)).toBeCloseTo(5 / 36, 15);
    expect(() => laplace(1, 0)).toThrow();
    expect(() => laplace(7, 6)).toThrow();
  });
});

describe('discrete random variables', () => {
  it('a fair die: E = 3.5, Var = 35/12', () => {
    const die = { values: [1, 2, 3, 4, 5, 6], probabilities: Array(6).fill(1 / 6) };
    expect(expectedValue(die)).toBeCloseTo(3.5, 12);
    expect(distributionVariance(die)).toBeCloseTo(35 / 12, 12);
    expect(distributionStandardDeviation(die)).toBeCloseTo(Math.sqrt(35 / 12), 12);
  });

  it('agrees with the shortcut Var = E(X²) − E(X)²', () => {
    const d = { values: [0, 5, 20], probabilities: [0.7, 0.25, 0.05] };
    const ex2 = d.values.reduce((s, x, i) => s + x * x * d.probabilities[i], 0);
    expect(distributionVariance(d)).toBeCloseTo(ex2 - expectedValue(d) ** 2, 10);
  });

  it('rejects probabilities that do not add up to 1', () => {
    expect(() => expectedValue({ values: [1, 2], probabilities: [0.5, 0.4] })).toThrow();
    expect(() => expectedValue({ values: [1, 2], probabilities: [0.5] })).toThrow();
  });
});

describe('binomial distribution', () => {
  it('known values', () => {
    // 7 coin tosses, exactly 2 heads: 21 / 128
    expect(binomialPmf(7, 0.5, 2)).toBeCloseTo(21 / 128, 14);
    expect(binomialPmf(10, 0.7, 8)).toBeCloseTo(0.2334744405, 9);
    expect(binomialCdf(10, 0.7, 7)).toBeCloseTo(0.6172172136, 9);
    expect(binomialPmf(5, 0.3, 6)).toBe(0);
    expect(binomialCdf(5, 0.3, -1)).toBe(0);
  });

  it('sums to 1 and has mean n·p and variance n·p·q', () => {
    for (const [n, p] of [[10, 0.7], [20, 0.15], [1, 0.5], [50, 0.02]] as const) {
      const values = Array.from({ length: n + 1 }, (_, k) => k);
      const probabilities = values.map((k) => binomialPmf(n, p, k));
      expect(probabilities.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      expect(binomialCdf(n, p, n)).toBeCloseTo(1, 12);
      const { mean, sd } = binomialMoments(n, p);
      const d = { values, probabilities: probabilities.map((x) => x / probabilities.reduce((a, b) => a + b, 0)) };
      expect(expectedValue(d)).toBeCloseTo(mean, 10);
      expect(distributionStandardDeviation(d)).toBeCloseTo(sd, 10);
    }
  });
});

describe('normal distribution', () => {
  it('erf and erfc against reference values', () => {
    expect(erf(0)).toBe(0);
    expect(erf(0.5)).toBeCloseTo(0.5204998778130465, 14);
    expect(erf(1)).toBeCloseTo(0.8427007929497149, 14);
    expect(erf(2)).toBeCloseTo(0.9953222650189527, 14);
    expect(erf(-1)).toBeCloseTo(-0.8427007929497149, 14);
    expect(erf(3)).toBeCloseTo(0.9999779095030014, 14);
    // relative accuracy in the tail
    expect(erfc(3) / 2.209049699858544e-5).toBeCloseTo(1, 12);
    expect(erfc(5) / 1.5374597944280349e-12).toBeCloseTo(1, 12);
    expect(erfc(-1)).toBeCloseTo(1.8427007929497148, 14);
    // both branches meet at the switch
    expect(erf(2.5 - 1e-12)).toBeCloseTo(erf(2.5), 13);
  });

  it('Φ against the table', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 15);
    expect(normalCdf(1)).toBeCloseTo(0.8413447460685429, 12);
    expect(normalCdf(1.96)).toBeCloseTo(0.9750021048517795, 12);
    expect(normalCdf(-1.2)).toBeCloseTo(0.11506967022170822, 12);
    expect(normalCdf(1.8)).toBeCloseTo(0.9640696808870742, 12);
    expect(normalCdf(-6) / 9.865876450376946e-10).toBeCloseTo(1, 10);
    // symmetry Φ(−z) = 1 − Φ(z)
    for (const z of [0.3, 1.1, 2.7]) expect(normalCdf(-z)).toBeCloseTo(1 - normalCdf(z), 14);
    // scaled: X ~ N(62, 14), P(X ≤ 76) = Φ(1)
    expect(normalCdf(76, 62, 14)).toBeCloseTo(normalCdf(1), 14);
    // the 68–95–99.7 rule
    expect(normalProbability(-1, 1)).toBeCloseTo(0.6826894921, 9);
    expect(normalProbability(-2, 2)).toBeCloseTo(0.9544997361, 9);
    expect(normalProbability(-3, 3)).toBeCloseTo(0.9973002039, 9);
  });

  it('the density integrates to Φ', () => {
    expect(normalPdf(0)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 15);
    expect(normalPdf(10, 10, 2)).toBeCloseTo(1 / (2 * Math.sqrt(2 * Math.PI)), 15);
    // Simpson's rule from −8 to 1.3
    const n = 2000;
    const a = -8;
    const b = 1.3;
    const h = (b - a) / n;
    let sum = normalPdf(a) + normalPdf(b);
    for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * normalPdf(a + i * h);
    expect((sum * h) / 3).toBeCloseTo(normalCdf(1.3), 10);
  });

  it('quantiles invert Φ', () => {
    expect(normalQuantile(0.975)).toBeCloseTo(1.959963984540054, 10);
    expect(normalQuantile(0.95)).toBeCloseTo(1.6448536269514722, 10);
    expect(normalQuantile(0.5)).toBeCloseTo(0, 12);
    expect(normalQuantile(0.001)).toBeCloseTo(-3.090232306167813, 9);
    expect(normalQuantile(0.975, 6.2, 1.4)).toBeCloseTo(6.2 + 1.4 * 1.959963984540054, 9);
    for (const p of [1e-8, 0.01, 0.2, 0.7, 0.99, 1 - 1e-6]) expect(normalCdf(normalQuantile(p)) / p).toBeCloseTo(1, 9);
    expect(normalQuantile(0)).toBe(-Infinity);
    expect(() => normalQuantile(1.2)).toThrow();
  });
});

describe('reproducible randomness', () => {
  it('mulberry32 repeats with the same seed and is uniform', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const first = Array.from({ length: 5 }, a);
    expect(Array.from({ length: 5 }, b)).toEqual(first);
    expect(Array.from({ length: 5 }, mulberry32(43))).not.toEqual(first);

    const random = mulberry32(7);
    const n = 100000;
    const buckets = Array(10).fill(0);
    let sum = 0;
    let inRange = true;
    for (let i = 0; i < n; i++) {
      const u = random();
      inRange &&= u >= 0 && u < 1;
      buckets[Math.floor(u * 10)]++;
      sum += u;
    }
    expect(inRange).toBe(true);
    // mean of U(0, 1) is ½ with standard error √(1/12) / √n ≈ 0.0009
    expect(Math.abs(sum / n - 0.5)).toBeLessThan(4 * Math.sqrt(1 / 12 / n));
    // χ² test with 9 degrees of freedom: 99.9 % quantile ≈ 27.9
    const chi2 = buckets.reduce((s, c) => s + (c - n / 10) ** 2 / (n / 10), 0);
    expect(chi2).toBeLessThan(27.9);
  });

  it('Box–Muller samples have mean μ, sd σ and the normal shape', () => {
    const random = mulberry32(2026);
    const n = 50000;
    const xs = Array.from({ length: n }, () => sampleNormal(random, 3, 2));
    const mean = xs.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
    expect(Math.abs(mean - 3)).toBeLessThan(4 * (2 / Math.sqrt(n)));
    expect(Math.abs(sd - 2)).toBeLessThan(0.05);
    // share within μ ± σ is Φ(1) − Φ(−1) ≈ 68.3 %
    const inside = xs.filter((x) => Math.abs(x - 3) <= 2).length / n;
    const p = normalProbability(-1, 1);
    expect(Math.abs(inside - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / n));
    // replayable
    const again = mulberry32(2026);
    expect(sampleNormal(again, 3, 2)).toBe(xs[0]);
  });
});
