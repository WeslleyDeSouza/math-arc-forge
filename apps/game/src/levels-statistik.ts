import { vec } from '@arcforge/math';
import type { ViewWindow } from '@arcforge/renderer';
import {
  boxplot,
  coefficientOfDetermination,
  correlation,
  expandCounts,
  frequencyTable,
  linearRegression,
  mean,
  median,
  populationStdDev,
  sampleStdDev,
} from '@arcforge/statistics';
import type { LevelDef } from './levels';

/**
 * Category 7 "Statistik": descriptive and bivariate statistics as in the
 * Business-AI exam. Every target position is a statistic of a small data set
 * (mean, median, quartiles, outlier fence, standard deviation, regression
 * line); all numbers are computed here from the data with @arcforge/statistics,
 * so data, lesson and target cannot drift apart.
 *
 * Quantiles follow the n·p-rule of the FHNW exercises (see `quantile`).
 */

/** Earth gravity used by all thrown levels. */
const G = 9.81;

/** The common small wall: 24 × 12 units, k = 24/36. */
export const STAT_VIEW: ViewWindow = { xMin: -2, xMax: 22, yMin: 0, yMax: 12 };
const STAT_K = (STAT_VIEW.xMax - STAT_VIEW.xMin) / 36;
/** Height of a bin (as drawn by the game: 1.6 units at k = 1). */
const BIN_HEIGHT = 1.6 * STAT_K;

/** Rounds for display: at most `digits` decimals, no trailing zeros. */
export function fmt(x: number, digits = 2): string {
  const s = Number(x.toFixed(digits)).toString();
  return s.replace('-', '−');
}

/** Pins of a dot plot: every value at x = value, repeated values stacked upwards. */
function dotPlot(values: readonly number[], baseY: number, step = 0.6, label?: (v: number) => string | undefined) {
  const seen = new Map<number, number>();
  return values.map((v) => {
    const i = seen.get(v) ?? 0;
    seen.set(v, i + 1);
    const text = label?.(v);
    return text ? { x: v, y: baseY + i * step, label: text } : { x: v, y: baseY + i * step };
  });
}

/** A pedestal under a bin standing on the floor of STAT_VIEW, so that its rim is at `rim`. */
function pedestal(x: number, rim: number) {
  const top = rim - BIN_HEIGHT;
  return { x, y: (STAT_VIEW.yMin + top) / 2, w: 0.8, h: top - STAT_VIEW.yMin };
}

/**
 * Launch slope m and curvature k of y = y0 + m·u − k·u² (u = x − x0) through
 * two points (x1 | y1) and (x2 | y2).
 */
export function throughTwo(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number): { m: number; k: number } {
  const u1 = x1 - x0;
  const u2 = x2 - x0;
  const h1 = y1 - y0;
  const h2 = y2 - y0;
  const k = (h2 * u1 - h1 * u2) / (u1 * u2 * (u1 - u2));
  return { m: (h1 + k * u1 * u1) / u1, k };
}

/** v₀ of a throw with launch slope m and curvature k (k = g·(1 + m²) / (2v₀²)). */
export const speedOf = (m: number, k: number, g = G): number => Math.sqrt((g * (1 + m * m)) / (2 * k));

// ── 1 · Mittelwert und Median: waiting times at the canteen till (minutes, 10 days) ──
export const WAIT_TIMES = [4, 9, 2, 17, 5, 3, 7, 4, 6, 3];
export const WAIT_MEAN = mean(WAIT_TIMES); // 6
export const WAIT_MEDIAN = median(WAIT_TIMES); // 4.5
export const WAIT_LAUNCH = vec(0, 2);
export const WAIT_TARGET_Y = 5;
export const WAIT_THROW = throughTwo(WAIT_LAUNCH.x, WAIT_LAUNCH.y, WAIT_MEDIAN, WAIT_TARGET_Y, WAIT_MEAN, WAIT_LAUNCH.y);

// ── 2 · Häufigkeitstreppe: ratings 1–5 of a study app, n = 25 ──
export const RATING_VALUES = [1, 2, 3, 4, 5];
export const RATING_COUNTS = [2, 7, 4, 6, 6];
export const RATINGS = expandCounts(RATING_VALUES, RATING_COUNTS);
export const RATING_TABLE = frequencyTable(RATINGS);
export const RATING_MEDIAN = median(RATINGS); // 3
/** Rating c stands at x = 4c + 2; a step is 10·F(c) high. */
export const ratingX = (c: number): number => 4 * c + 2;
export const STEP_SCALE = 10;
export const STEP_GAP = 1.2;
export const RATING_LAUNCH = vec(2, 1);
const ratingRow = RATING_TABLE.find((r) => r.value === RATING_MEDIAN)!;
export const RATING_TARGET = { x: ratingX(RATING_MEDIAN), y: STEP_SCALE * ratingRow.cumulativeRelative + STEP_GAP };
const RATING_D = RATING_TARGET.x - RATING_LAUNCH.x;
const RATING_H = RATING_TARGET.y - RATING_LAUNCH.y;
/** At 45°: v₀² = g·d² / (d − h). */
export const RATING_V0 = Math.sqrt((G * RATING_D * RATING_D) / (RATING_D - RATING_H));

// ── 3 · Ausreisser-Zaun: delivery times of an online shop (days, 12 orders) ──
export const DELIVERY = [7, 4, 18, 3, 9, 6, 8, 5, 10, 4, 6, 7];
export const DELIVERY_BOX = boxplot(DELIVERY);
export const FENCE_LAUNCH = vec(0, 2);
/** At 45° and equal heights the ball lands at distance v₀² / g. */
export const FENCE_V0 = Math.sqrt(G * (DELIVERY_BOX.upperFence - FENCE_LAUNCH.x));
const BOX_H = 1.2;

// ── 4 · Ein-Sigma-Bereich: study hours per week of 8 students ──
export const STUDY_HOURS = [11, 6, 17, 8, 13, 5, 12, 8];
export const STUDY_MEAN = mean(STUDY_HOURS); // 10
export const STUDY_S = sampleStdDev(STUDY_HOURS); // 4
export const STUDY_SIGMA = populationStdDev(STUDY_HOURS); // √14
export const SIGMA_LAUNCH = vec(2, 2);
export const SIGMA_TARGET_Y = 6;
/** f(x) = a·(x − x̄)² + c through the launcher and (x̄ ± s | SIGMA_TARGET_Y). */
export const SIGMA_A = (SIGMA_LAUNCH.y - SIGMA_TARGET_Y) / ((SIGMA_LAUNCH.x - STUDY_MEAN) ** 2 - STUDY_S ** 2);
export const SIGMA_C = SIGMA_TARGET_Y - SIGMA_A * STUDY_S ** 2;
export const SIGMA_SLOPE = 2 * SIGMA_A * (SIGMA_LAUNCH.x - STUDY_MEAN);
export const SIGMA_V0 = Math.sqrt(G / (-2 * SIGMA_A)) * Math.hypot(1, SIGMA_SLOPE);

// ── 5 · Regressionsflug: advertising budget x (1000 CHF) and sales y (10 000 CHF) of 8 months ──
export const AD_X = [2, 3, 4, 5, 7, 8, 9, 10];
export const AD_Y = [6, 5, 8, 7, 8, 9, 11, 12];
export const AD_LINE = linearRegression(AD_X, AD_Y); // ŷ = 3.75 + 0.75x
export const AD_R = correlation(AD_X, AD_Y);
export const AD_R2 = coefficientOfDetermination(AD_X, AD_Y);
export const AD_FORECAST_X = 14;
export const REGRESSION_VIEW: ViewWindow = { xMin: -2, xMax: 22, yMin: 0, yMax: 16 };

const waitSorted = [...WAIT_TIMES].sort((a, b) => a - b);
const deliverySorted = [...DELIVERY].sort((a, b) => a - b);

export const STATISTIK_LEVELS: LevelDef[] = [
  {
    topic: 'Statistik',
    title: 'Mittelwert und Median',
    task:
      `An 10 Tagen hast du deine Wartezeit an der Mensa-Kasse notiert (in Minuten): ${WAIT_TIMES.join(', ')}.\n` +
      'Oben an der Wand hängen die Werte als Punktdiagramm (x = Wartezeit).\n\n' +
      `Die Zielscheibe hängt über dem Median: Z(x̃ | ${WAIT_TARGET_Y}). Der Mülleimer steht beim arithmetischen Mittel x̄, seine Öffnung liegt auf derselben Höhe wie der Abwurfpunkt A(${WAIT_LAUNCH.x} | ${WAIT_LAUNCH.y}).\n` +
      'Bestimme x̃ und x̄. Die Papierkugel fliegt auf f(x) = 2 + m·x − k·x²: bestimme m und k aus Z und dem Mülleimer, dann α und v₀  (g = 9.81).\n' +
      'Warum liegt der Mittelwert rechts vom Median?',
    solution:
      `sortiert: ${waitSorted.join(' ')}\n` +
      `x̃ = (x₍₅₎ + x₍₆₎)/2 = (${waitSorted[4]} + ${waitSorted[5]})/2 = ${fmt(WAIT_MEDIAN)}\n` +
      `x̄ = ${WAIT_TIMES.reduce((a, b) => a + b, 0)}/10 = ${fmt(WAIT_MEAN)}  (der Ausreisser 17 zieht den Mittelwert nach rechts, den Median nicht)\n` +
      `Mülleimer: 6m − 36k = 0  →  m = 6k;  Zielscheibe: 4.5m − 20.25k = 3  →  6.75k = 3  →  k = 4/9, m = 8/3\n` +
      `α = arctan(8/3) ≈ ${fmt((Math.atan(WAIT_THROW.m) * 180) / Math.PI)}°,  v₀ = √(g·(1 + m²)/(2k)) ≈ ${fmt(speedOf(WAIT_THROW.m, WAIT_THROW.k))}`,
    gravity: G,
    view: STAT_VIEW,
    launcher: WAIT_LAUNCH,
    ammo: ['paper', 'eraser'],
    aim: { angle: 45, speed: 8 },
    blocks: [pedestal(WAIT_MEAN, WAIT_LAUNCH.y)],
    ramps: [],
    bullseyes: [{ x: WAIT_MEDIAN, y: WAIT_TARGET_Y, sought: true }],
    bins: [{ x: WAIT_MEAN, rim: WAIT_LAUNCH.y, sought: true }],
    points: dotPlot(WAIT_TIMES, 10, 0.6, (v) => (v === 17 ? '17 min' : undefined)),
    guides: [{ label: 'Wartezeit (min)', m: 0, b: 9.5, from: 0, to: 20 }],
    markers: [
      { x: WAIT_MEDIAN, label: 'x̃', sought: true },
      { x: WAIT_MEAN, label: 'x̄', sought: true },
    ],
  },
  {
    topic: 'Statistik',
    title: 'Häufigkeitstreppe',
    task:
      `25 Studierende haben eine Lern-App bewertet (1 = schlecht … 5 = super). Häufigkeiten: ${RATING_VALUES.map((v, j) => `${v}: ${RATING_COUNTS[j]}`).join(', ')}.\n` +
      `Die Bücherstapel bilden die Summenkurve als Treppe: Note c steht bei x = 4c + 2 und ist ${STEP_SCALE}·F(c) hoch (F = kumulierte relative Häufigkeit). Die Linie markiert 50 %.\n\n` +
      'Ergänze die Häufigkeitstabelle (fⱼ, Fⱼ) und bestimme die Medianklasse. Wie viel Prozent geben eine 4 oder 5?\n' +
      `Die Zielscheibe klebt ${STEP_GAP} über der Stufe der Medianklasse. Der Abwurfwinkel ist auf 45° fixiert, Start A(${RATING_LAUNCH.x} | ${RATING_LAUNCH.y}). Berechne v₀  (g = 9.81).`,
    solution:
      `fⱼ: ${RATING_TABLE.map((r) => fmt(r.relative)).join(' / ')}\n` +
      `Fⱼ: ${RATING_TABLE.map((r) => fmt(r.cumulativeRelative)).join(' / ')}\n` +
      `n·p = 25·0.5 = 12.5 (nicht ganzzahlig) → 13. Wert; H(2) = 9 < 13 ≤ H(3) = 13  →  Median = 3 (Modus wäre 2)\n` +
      `Anteil 4 oder 5: ${fmt(RATING_TABLE[3].relative)} + ${fmt(RATING_TABLE[4].relative)} = ${fmt((RATING_TABLE[3].relative + RATING_TABLE[4].relative) * 100)} %\n` +
      `Ziel: (${RATING_TARGET.x} | ${STEP_SCALE}·${fmt(ratingRow.cumulativeRelative)} + ${STEP_GAP}) = (${RATING_TARGET.x} | ${fmt(RATING_TARGET.y)});  d = ${RATING_D}, h = ${fmt(RATING_H)}\n` +
      `bei 45°: v₀² = g·d² / (d − h) = 9.81·${RATING_D * RATING_D} / ${fmt(RATING_D - RATING_H)}  →  v₀ ≈ ${fmt(RATING_V0)}`,
    gravity: G,
    launcher: RATING_LAUNCH,
    ammo: ['paper', 'eraser'],
    lockAngle: 45,
    aim: { angle: 45, speed: 10 },
    blocks: RATING_TABLE.map((r) => {
      const h = STEP_SCALE * r.cumulativeRelative;
      return { x: ratingX(r.value), y: h / 2, w: 2, h };
    }),
    ramps: [],
    bullseyes: [{ ...RATING_TARGET, sought: true }],
    bins: [],
    guides: [{ label: '50 %', m: 0, b: STEP_SCALE * 0.5, from: 3, to: 25 }],
  },
  {
    topic: 'Statistik',
    title: 'Ausreisser-Zaun',
    task:
      `Lieferzeiten von 12 Bestellungen (in Tagen): ${DELIVERY.join(', ')}.\n` +
      'Am Boden liegt der Boxplot (Box von Q1 bis Q3, Trennung beim Median), oben hängen die Werte.\n\n' +
      'Bestimme Q1, Q3 und den Interquartilsabstand IQR mit der n·p-Regel aus dem Kurs. Der Mülleimer steht genau am oberen Ausreisserzaun Q3 + 1.5·IQR.\n' +
      `Der Abwurfwinkel ist auf 45° fixiert; Abwurfpunkt A(${FENCE_LAUNCH.x} | ${FENCE_LAUNCH.y}) und Öffnung liegen gleich hoch. Berechne v₀  (g = 9.81). Welche Lieferzeit ist ein Ausreisser?`,
    solution:
      `sortiert: ${deliverySorted.join(' ')}\n` +
      `Q1: n·p = 12·0.25 = 3 (ganzzahlig) → (x₍₃₎ + x₍₄₎)/2 = ${fmt(DELIVERY_BOX.q1)}\n` +
      `Q3: n·p = 12·0.75 = 9 (ganzzahlig) → (x₍₉₎ + x₍₁₀₎)/2 = ${fmt(DELIVERY_BOX.q3)};  Median = ${fmt(DELIVERY_BOX.median)}\n` +
      `IQR = ${fmt(DELIVERY_BOX.iqr)};  Zäune: ${fmt(DELIVERY_BOX.lowerFence)} und ${fmt(DELIVERY_BOX.upperFence)}  →  ${DELIVERY_BOX.outliers.join(', ')} ist ein Ausreisser, der obere Whisker endet bei ${DELIVERY_BOX.upperWhisker}\n` +
      `Wurfweite bei 45° auf gleicher Höhe: R = v₀²/g  →  v₀ = √(9.81·${fmt(DELIVERY_BOX.upperFence)}) ≈ ${fmt(FENCE_V0)}`,
    gravity: G,
    view: STAT_VIEW,
    launcher: FENCE_LAUNCH,
    ammo: ['paper', 'eraser'],
    lockAngle: 45,
    aim: { angle: 45, speed: 9 },
    blocks: [
      { x: (DELIVERY_BOX.q1 + DELIVERY_BOX.median) / 2, y: BOX_H / 2, w: DELIVERY_BOX.median - DELIVERY_BOX.q1, h: BOX_H },
      { x: (DELIVERY_BOX.median + DELIVERY_BOX.q3) / 2, y: BOX_H / 2, w: DELIVERY_BOX.q3 - DELIVERY_BOX.median, h: BOX_H },
      pedestal(DELIVERY_BOX.upperFence, FENCE_LAUNCH.y),
    ],
    ramps: [],
    bullseyes: [],
    bins: [{ x: DELIVERY_BOX.upperFence, rim: FENCE_LAUNCH.y, sought: true }],
    points: dotPlot(DELIVERY, 9, 0.6, (v) => (v === 18 ? '18 Tage' : undefined)),
    guides: [
      { label: 'Whisker', m: 0, b: BOX_H / 2, from: DELIVERY_BOX.lowerWhisker, to: DELIVERY_BOX.q1 },
      { label: '', m: 0, b: BOX_H / 2, from: DELIVERY_BOX.q3, to: DELIVERY_BOX.upperWhisker },
    ],
    markers: [
      { x: DELIVERY_BOX.q1, label: 'Q1', sought: true },
      { x: DELIVERY_BOX.median, label: 'x̃', sought: true },
      { x: DELIVERY_BOX.q3, label: 'Q3', sought: true },
      { x: DELIVERY_BOX.upperFence, label: 'Q3 + 1.5·IQR', sought: true },
    ],
  },
  {
    topic: 'Statistik',
    title: 'Ein-Sigma-Bereich',
    task:
      `8 Studierende haben ihre Lernzeit pro Woche notiert (in Stunden): ${STUDY_HOURS.join(', ')}.\n` +
      'Die Daten sind eine Stichprobe aller Studierenden.\n\n' +
      `Zwei Zielscheiben markieren den Bereich x̄ ± s auf der Höhe ${SIGMA_TARGET_Y}: Z₁(x̄ − s | ${SIGMA_TARGET_Y}) und Z₂(x̄ + s | ${SIGMA_TARGET_Y}).\n` +
      'Berechne x̄ und die Standardabweichung s. Die Papierkugel startet in ' +
      `A(${SIGMA_LAUNCH.x} | ${SIGMA_LAUNCH.y}) und soll durch beide Zielscheiben fliegen. Wo liegt der Scheitel der Bahn? Bestimme f(x), α und v₀  (g = 9.81).`,
    solution:
      `x̄ = ${STUDY_HOURS.reduce((a, b) => a + b, 0)}/8 = ${fmt(STUDY_MEAN)}\n` +
      `Abweichungen: ${STUDY_HOURS.map((x) => fmt(x - STUDY_MEAN)).join(', ')};  Σ(xᵢ − x̄)² = ${fmt(STUDY_HOURS.reduce((a, x) => a + (x - STUDY_MEAN) ** 2, 0))}\n` +
      `s² = 112 / (8 − 1) = 16  →  s = ${fmt(STUDY_S)}  (σ mit /n wäre ${fmt(STUDY_SIGMA, 3)} – hier falsch, es ist eine Stichprobe)\n` +
      `Z₁(${fmt(STUDY_MEAN - STUDY_S)} | ${SIGMA_TARGET_Y}), Z₂(${fmt(STUDY_MEAN + STUDY_S)} | ${SIGMA_TARGET_Y}): gleich hoch → Scheitel bei x = x̄ = ${fmt(STUDY_MEAN)}\n` +
      `f(x) = a·(x − 10)² + c:  64a + c = 2,  16a + c = 6  →  a = −1/12, c = ${fmt(SIGMA_C, 4)}\n` +
      `f′(2) = 2a·(2 − 10) = 4/3  →  α ≈ ${fmt((Math.atan(SIGMA_SLOPE) * 180) / Math.PI)}°;  vx = √(g/(−2a)) = √(6·9.81),  v₀ = vx·5/3 ≈ ${fmt(SIGMA_V0)}`,
    gravity: G,
    view: STAT_VIEW,
    launcher: SIGMA_LAUNCH,
    ammo: ['paper', 'eraser'],
    aim: { angle: 30, speed: 10 },
    blocks: [],
    ramps: [],
    bullseyes: [
      { x: STUDY_MEAN - STUDY_S, y: SIGMA_TARGET_Y, sought: true },
      { x: STUDY_MEAN + STUDY_S, y: SIGMA_TARGET_Y, sought: true },
    ],
    bins: [],
    points: dotPlot(STUDY_HOURS, 10, 0.6),
    guides: [{ label: 'Lernzeit (h)', m: 0, b: 9.5, from: 0, to: 20 }],
    markers: [
      { x: STUDY_MEAN - STUDY_S, label: 'x̄ − s', sought: true },
      { x: STUDY_MEAN, label: 'x̄', sought: true },
      { x: STUDY_MEAN + STUDY_S, label: 'x̄ + s', sought: true },
    ],
  },
  {
    topic: 'Statistik',
    title: 'Regressionsflug',
    task:
      'Ein Start-up hat 8 Monate lang Werbebudget x (in 1000 CHF) und Umsatz y (in 10 000 CHF) notiert:\n' +
      `x: ${AD_X.join(', ')}\ny: ${AD_Y.join(', ')}\n` +
      'Die Punkte hängen als Streudiagramm an der Wand.\n\n' +
      'Berechne die Regressionsgerade ŷ = a + b·x nach der Methode der kleinsten Quadrate, dazu r und R².\n' +
      `Der Papierflieger gleitet ohne Schwerkraft geradlinig. Er startet bei x = 0 auf der Geraden, also in (0 | a), fliegt durch den Schwerpunkt (x̄ | ȳ) und trifft die Prognose für x = ${AD_FORECAST_X}. Bestimme α. Wie verlässlich ist die Prognose?`,
    solution:
      `x̄ = ${fmt(mean(AD_X))}, ȳ = ${fmt(mean(AD_Y))}\n` +
      `Σ(x − x̄)(y − ȳ) = 45,  Σ(x − x̄)² = 60,  Σ(y − ȳ)² = 39.5\n` +
      `b = 45/60 = ${fmt(AD_LINE.slope)},  a = ȳ − b·x̄ = ${fmt(mean(AD_Y))} − ${fmt(AD_LINE.slope)}·${fmt(mean(AD_X))} = ${fmt(AD_LINE.intercept)}  →  ŷ = ${fmt(AD_LINE.intercept)} + ${fmt(AD_LINE.slope)}x\n` +
      `r = 45 / √(60·39.5) ≈ ${fmt(AD_R, 4)},  R² = r² ≈ ${fmt(AD_R2, 4)}  (≈ ${fmt(AD_R2 * 100, 1)} % der Streuung des Umsatzes erklärt)\n` +
      `Prognose ŷ(${AD_FORECAST_X}) = ${fmt(AD_LINE.predict(AD_FORECAST_X))} – Extrapolation über x = 10 hinaus, also mit Vorsicht\n` +
      `α = arctan(${fmt(AD_LINE.slope)}) ≈ ${fmt((Math.atan(AD_LINE.slope) * 180) / Math.PI)}°`,
    gravity: 0,
    view: REGRESSION_VIEW,
    launcher: vec(0, AD_LINE.intercept),
    ammo: ['plane'],
    aim: { angle: 15, speed: 10 },
    blocks: [],
    ramps: [],
    bullseyes: [
      { x: mean(AD_X), y: mean(AD_Y), sought: true },
      { x: AD_FORECAST_X, y: AD_LINE.predict(AD_FORECAST_X), sought: true },
    ],
    bins: [],
    points: AD_X.map((x, i) => ({ x, y: AD_Y[i] })),
  },
];
