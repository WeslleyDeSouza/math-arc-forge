/**
 * Probability from first principles: counting (Kombinatorik), Laplace
 * probability, discrete random variables (E, Var, σ), the binomial and the
 * normal distribution, and a seeded random number generator so that every
 * "random" throw in the game can be reproduced.
 */

// ───────────────────────── counting ─────────────────────────

function assertCount(n: number, name = 'n'): void {
  if (!Number.isInteger(n) || n < 0) throw new RangeError(`${name} must be a non-negative integer, got ${n}`);
}

/** n! = 1·2·…·n, with 0! = 1. Exact up to 18!, finite up to 170!. */
export function factorial(n: number): number {
  assertCount(n);
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

/**
 * Binomialkoeffizient C(n, k) = n! / (k!·(n − k)!) — "n tief k".
 *
 * Computed as the product (n − k + 1)/1 · (n − k + 2)/2 · … · n/k: every
 * partial product is itself a binomial coefficient, so it stays an integer
 * and never overflows the way n! would (C(49, 6) without 49! ≈ 6·10⁶²).
 */
export function binomialCoefficient(n: number, k: number): number {
  assertCount(n);
  if (!Number.isInteger(k)) throw new RangeError(`k must be an integer, got ${k}`);
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k); // symmetry: C(n, k) = C(n, n − k)
  let result = 1;
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i;
  return Math.round(result);
}

/** Permutation ohne Wiederholung: n different objects in a row → n!. */
export function permutations(n: number): number {
  return factorial(n);
}

/**
 * Permutation mit Wiederholung: arrangements of n objects of which k₁, k₂, …
 * are identical → n! / (k₁!·k₂!·…). E.g. the letters of "ANANAS": 6! / (3!·2!·1!) = 60.
 */
export function permutationsWithRepetition(groups: number[]): number {
  const n = groups.reduce((sum, k) => sum + k, 0);
  // Multinomial coefficient as a product of binomial coefficients (no huge factorials).
  let rest = n;
  let result = 1;
  for (const k of groups) {
    result *= binomialCoefficient(rest, k);
    rest -= k;
  }
  return result;
}

/** Variation ohne Wiederholung: ordered selection of k from n → n! / (n − k)!. */
export function variations(n: number, k: number): number {
  assertCount(n);
  assertCount(k, 'k');
  if (k > n) return 0;
  let result = 1;
  for (let i = n - k + 1; i <= n; i++) result *= i;
  return result;
}

/** Variation mit Wiederholung: k ordered draws from n, putting back → nᵏ (e.g. a 4-digit PIN: 10⁴). */
export function variationsWithRepetition(n: number, k: number): number {
  assertCount(n);
  assertCount(k, 'k');
  return n ** k;
}

/** Kombination ohne Wiederholung: unordered selection of k from n → C(n, k) (e.g. Lotto 6 aus 49). */
export function combinations(n: number, k: number): number {
  return binomialCoefficient(n, k);
}

/** Kombination mit Wiederholung: unordered, putting back → C(n + k − 1, k). */
export function combinationsWithRepetition(n: number, k: number): number {
  assertCount(n);
  assertCount(k, 'k');
  if (n === 0) return k === 0 ? 1 : 0;
  return binomialCoefficient(n + k - 1, k);
}

/** Laplace: if all outcomes are equally likely, P(A) = |A| / |Ω| = günstige / mögliche. */
export function laplace(favourable: number, possible: number): number {
  if (!(possible > 0)) throw new RangeError('there must be at least one possible outcome');
  if (favourable < 0 || favourable > possible) throw new RangeError('0 ≤ favourable ≤ possible');
  return favourable / possible;
}

// ───────────────────────── discrete random variables ─────────────────────────

/** A discrete random variable: value xᵢ is taken with probability pᵢ (Σ pᵢ = 1). */
export interface DiscreteDistribution {
  values: number[];
  probabilities: number[];
}

function checkDistribution({ values, probabilities }: DiscreteDistribution): void {
  if (values.length !== probabilities.length || values.length === 0) throw new RangeError('one probability per value');
  if (probabilities.some((p) => p < 0)) throw new RangeError('probabilities must not be negative');
  const total = probabilities.reduce((sum, p) => sum + p, 0);
  if (Math.abs(total - 1) > 1e-9) throw new RangeError(`probabilities must add up to 1, got ${total}`);
}

/** Erwartungswert E(X) = Σ xᵢ·pᵢ: the long-run average of many repetitions. */
export function expectedValue(distribution: DiscreteDistribution): number {
  checkDistribution(distribution);
  return distribution.values.reduce((sum, x, i) => sum + x * distribution.probabilities[i], 0);
}

/**
 * Varianz Var(X) = Σ (xᵢ − μ)²·pᵢ — computed this way rather than with the
 * shortcut E(X²) − μ², which is the same in exact arithmetic but loses
 * digits when μ is large compared with the spread.
 */
export function distributionVariance(distribution: DiscreteDistribution): number {
  const mu = expectedValue(distribution);
  return distribution.values.reduce((sum, x, i) => sum + (x - mu) ** 2 * distribution.probabilities[i], 0);
}

/** Standardabweichung σ = √Var(X): the typical distance from E(X), in the unit of X. */
export function distributionStandardDeviation(distribution: DiscreteDistribution): number {
  return Math.sqrt(distributionVariance(distribution));
}

// ───────────────────────── binomial distribution ─────────────────────────

function assertProbability(p: number): void {
  if (!(p >= 0 && p <= 1)) throw new RangeError(`p must lie in [0, 1], got ${p}`);
}

/**
 * B(n, p): P(X = k) = C(n, k)·pᵏ·(1 − p)ⁿ⁻ᵏ — n independent tries with
 * success probability p; C(n, k) counts the orders in which the k
 * successes can occur, each order has probability pᵏ·(1 − p)ⁿ⁻ᵏ.
 */
export function binomialPmf(n: number, p: number, k: number): number {
  assertCount(n);
  assertProbability(p);
  if (!Number.isInteger(k) || k < 0 || k > n) return 0;
  return binomialCoefficient(n, k) * p ** k * (1 - p) ** (n - k);
}

/** P(X ≤ k) for X ~ B(n, p): the sum of the bars 0…k. */
export function binomialCdf(n: number, p: number, k: number): number {
  if (k < 0) return 0;
  let sum = 0;
  for (let i = 0; i <= Math.min(Math.floor(k), n); i++) sum += binomialPmf(n, p, i);
  return Math.min(1, sum);
}

/** E(X) = n·p and σ = √(n·p·(1 − p)) of B(n, p). */
export function binomialMoments(n: number, p: number): { mean: number; sd: number } {
  assertCount(n);
  assertProbability(p);
  return { mean: n * p, sd: Math.sqrt(n * p * (1 - p)) };
}

// ───────────────────────── normal distribution ─────────────────────────

const TWO_OVER_SQRT_PI = 2 / Math.sqrt(Math.PI);
/** Below this |x| the power series is used, above it the continued fraction. */
const ERF_SWITCH = 2.5;

/**
 * erf(x) = 2/√π · ∫₀ˣ e^(−t²) dt by the series without cancellation
 *
 *   erf(x) = 2/√π · e^(−x²) · Σ 2ⁿ·x^(2n+1) / (1·3·5·…·(2n+1))
 *
 * All terms are positive, so no digits are lost to alternating signs.
 * The term ratio is 2x² / (2n + 3): for |x| < 2.5 it converges after
 * at most ~60 terms to full double precision (≈ 1e-16).
 */
function erfSeries(x: number): number {
  let term = x;
  let sum = x;
  for (let n = 0; n < 200; n++) {
    term *= (2 * x * x) / (2 * n + 3);
    sum += term;
    if (Math.abs(term) < 1e-17 * Math.abs(sum)) break;
  }
  return TWO_OVER_SQRT_PI * Math.exp(-x * x) * sum;
}

/**
 * erfc(x) = 1 − erf(x) for x ≥ 2.5 by Laplace's continued fraction
 *
 *   erfc(x) = e^(−x²)/√π · 1 / (x + ½ / (x + 1 / (x + (3/2) / (x + 2 / (x + …)))))
 *
 * evaluated with the modified Lentz algorithm. It keeps the *relative*
 * accuracy in the far tail (≈ 1e-15), where 1 − erf(x) would only return
 * rounding noise.
 */
function erfcContinuedFraction(x: number): number {
  const tiny = 1e-300;
  // b₀ = x, then aₙ = n/2 and bₙ = x
  let f = x;
  let c = x;
  let d = 0;
  for (let n = 1; n < 500; n++) {
    const a = n / 2;
    d = x + a * d;
    d = Math.abs(d) < tiny ? tiny : d;
    c = x + a / c;
    c = Math.abs(c) < tiny ? tiny : c;
    d = 1 / d;
    const delta = c * d;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return Math.exp(-x * x) / Math.sqrt(Math.PI) / f;
}

/** Gauss error function. Accurate to about 1e-15 for every x. */
export function erf(x: number): number {
  if (Number.isNaN(x)) return NaN;
  const a = Math.abs(x);
  const value = a < ERF_SWITCH ? erfSeries(a) : 1 - erfcContinuedFraction(a);
  return x < 0 ? -value : value;
}

/** Complementary error function 1 − erf(x), with full relative accuracy in the tail. */
export function erfc(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x < 0) return 2 - erfc(-x);
  return x < ERF_SWITCH ? 1 - erfSeries(x) : erfcContinuedFraction(x);
}

function assertSd(sd: number): void {
  if (!(sd > 0)) throw new RangeError(`σ must be positive, got ${sd}`);
}

/** Dichte φ(x) = 1 / (σ·√(2π)) · e^(−(x − μ)² / (2σ²)): the bell curve. */
export function normalPdf(x: number, mean = 0, sd = 1): number {
  assertSd(sd);
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}

/**
 * Verteilungsfunktion Φ: P(X ≤ x) for X ~ N(μ, σ²). After standardising
 * z = (x − μ)/σ it is Φ(z) = ½·erfc(−z/√2) — via erfc, so that the lower
 * tail (z ≪ 0) keeps its relative accuracy.
 */
export function normalCdf(x: number, mean = 0, sd = 1): number {
  assertSd(sd);
  const z = (x - mean) / sd;
  return 0.5 * erfc(-z / Math.SQRT2);
}

/** P(a ≤ X ≤ b) = Φ(z_b) − Φ(z_a) for X ~ N(μ, σ²). */
export function normalProbability(a: number, b: number, mean = 0, sd = 1): number {
  return normalCdf(b, mean, sd) - normalCdf(a, mean, sd);
}

/**
 * Quantil: the x with P(X ≤ x) = p, e.g. z = 1.96 for p = 0.975.
 *
 * Start value from P. J. Acklam's rational approximation (relative error
 * < 1.2e-9), then two Newton steps on Φ(z) − p = 0 with Φ′ = φ — each step
 * roughly squares the error, so the result is as accurate as Φ itself.
 */
export function normalQuantile(p: number, mean = 0, sd = 1): number {
  assertSd(sd);
  if (!(p > 0 && p < 1)) {
    if (p === 0) return -Infinity;
    if (p === 1) return Infinity;
    throw new RangeError(`p must lie in (0, 1), got ${p}`);
  }
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const low = 0.02425;
  let z: number;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    z = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p > 1 - low) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    z = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else {
    const q = p - 0.5;
    const r = q * q;
    z = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  for (let i = 0; i < 2; i++) {
    const density = normalPdf(z);
    if (density === 0) break;
    z -= (normalCdf(z) - p) / density;
  }
  return mean + sd * z;
}

// ───────────────────────── reproducible randomness ─────────────────────────

/** A source of uniform numbers in [0, 1), like Math.random. */
export type Random = () => number;

/**
 * mulberry32: a tiny 32-bit PRNG (Tommy Ettinger). The same seed always
 * gives the same sequence — a "random" throw can be replayed and a test
 * of a simulation never flickers. Period 2³², good enough for games and
 * Monte-Carlo checks (not for cryptography).
 */
export function mulberry32(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Box–Muller: two independent uniform numbers u₁, u₂ ∈ (0, 1] become
 *
 *   z = √(−2·ln u₁) · cos(2π·u₂)  ~ N(0, 1).
 *
 * (√(−2 ln u₁) is the radius of a 2-D standard normal point, which has a
 * Rayleigh distribution; 2π·u₂ is its uniformly distributed direction.)
 * The partner value with sin is discarded, so every sample consumes exactly
 * two numbers of the stream — simple to reason about when replaying.
 */
export function sampleNormal(random: Random, mean = 0, sd = 1): number {
  const u1 = 1 - random(); // (0, 1]: ln(0) would be −∞
  const u2 = random();
  return mean + sd * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}
