import { mean, sumOfProducts, sumOfSquares } from '@arcforge/statistics';
import type { Lesson } from './lessons';
import {
  AD_FORECAST_X,
  AD_LINE,
  AD_R,
  AD_R2,
  AD_X,
  AD_Y,
  DELIVERY,
  DELIVERY_BOX,
  FENCE_LAUNCH,
  FENCE_V0,
  RATING_LAUNCH,
  RATING_MEDIAN,
  RATING_TABLE,
  RATING_TARGET,
  RATING_V0,
  SIGMA_A,
  SIGMA_C,
  SIGMA_LAUNCH,
  SIGMA_SLOPE,
  SIGMA_TARGET_Y,
  SIGMA_V0,
  STEP_GAP,
  STEP_SCALE,
  STUDY_HOURS,
  STUDY_MEAN,
  STUDY_S,
  STUDY_SIGMA,
  WAIT_LAUNCH,
  WAIT_MEAN,
  WAIT_MEDIAN,
  WAIT_TARGET_Y,
  WAIT_THROW,
  WAIT_TIMES,
  fmt,
  ratingX,
  speedOf,
} from './levels-statistik';

/**
 * Lessons of the "Statistik" levels (levels-statistik.ts), by level title.
 * Every number is taken from the level module, which computes it from the
 * data with @arcforge/statistics. The statistics part comes first; the last
 * steps turn the result into α (and v₀ when there is gravity).
 */

const G = 9.81;
const deg = (slope: number): number => (Math.atan(slope) * 180) / Math.PI;

/** The quantile rule, stated once for all lessons. */
const QUANTILE_RULE =
  'Quantile rechnen wir wie in den FHNW-Übungen mit der n·p-Regel: Daten sortieren, Position n·p bestimmen. ' +
  'Ist n·p ganzzahlig, nimmst du den Mittelwert aus dem (n·p)-ten und dem nächsten Wert; sonst den Wert an der aufgerundeten Position ⌈n·p⌉. ' +
  'Achtung: Excel (QUARTILE.INC) und R (Standard, Typ 7) interpolieren anders und können andere Quartile liefern.';
const THROW_THEORY =
  'Für den Wurf gilt: die Bahn ist eine Parabel f(x) = y₀ + m·u − k·u² (u = x − x₀) mit m = tan α und k = g·(1 + m²) / (2v₀²).';

/** Coefficients [a, b, c] of f(x) = y0 + m·(x − x0) − k·(x − x0)². */
function fromLaunch(x0: number, y0: number, m: number, k: number): [number, number, number] {
  return [-k, m + 2 * k * x0, y0 - m * x0 - k * x0 * x0];
}
/** Coefficients [a, b, c] of f(x) = a·(x − xs)² + c. */
function fromVertex(a: number, xs: number, c: number): [number, number, number] {
  return [a, -2 * a * xs, a * xs * xs + c];
}
function coeffs([a, b, c]: [number, number, number]): { a: number; b: number; c: number } {
  return { a, b, c };
}

/** Value table of sorted data with their ranks. */
function rankTable(values: readonly number[]): { head: string[]; rows: string[][] } {
  const s = [...values].sort((a, b) => a - b);
  return { head: ['Rang', ...s.map((_, i) => String(i + 1))], rows: [['Wert', ...s.map((v) => fmt(v))]] };
}

// ── Mittelwert und Median ──
const WAIT_SORTED = [...WAIT_TIMES].sort((a, b) => a - b);
const WAIT_F = fromLaunch(WAIT_LAUNCH.x, WAIT_LAUNCH.y, WAIT_THROW.m, WAIT_THROW.k);
const WAIT_V0 = speedOf(WAIT_THROW.m, WAIT_THROW.k);

// ── Häufigkeitstreppe ──
const RATING_K = G / (RATING_V0 * RATING_V0); // at 45°: k = g·2 / (2v₀²)
const RATING_F = fromLaunch(RATING_LAUNCH.x, RATING_LAUNCH.y, 1, RATING_K);
const RATING_D = RATING_TARGET.x - RATING_LAUNCH.x;
const RATING_H = RATING_TARGET.y - RATING_LAUNCH.y;
const ratingRow = (v: number) => RATING_TABLE.find((r) => r.value === v)!;
const SHARE_TOP = (ratingRow(4).relative + ratingRow(5).relative) * 100;

// ── Ausreisser-Zaun ──
const FENCE_R = DELIVERY_BOX.upperFence - FENCE_LAUNCH.x;
const FENCE_F = fromLaunch(FENCE_LAUNCH.x, FENCE_LAUNCH.y, 1, 1 / FENCE_R);

// ── Ein-Sigma-Bereich ──
const STUDY_SQ = sumOfSquares(STUDY_HOURS);
const SIGMA_F = fromVertex(SIGMA_A, STUDY_MEAN, SIGMA_C);

// ── Regressionsflug ──
const AD_XBAR = mean(AD_X);
const AD_YBAR = mean(AD_Y);
const AD_SXY = sumOfProducts(AD_X, AD_Y);
const AD_SXX = sumOfProducts(AD_X, AD_X);
const AD_SYY = sumOfProducts(AD_Y, AD_Y);
const AD_FORECAST = AD_LINE.predict(AD_FORECAST_X);

export const STATISTIK_LESSONS: Record<string, Lesson> = {
  'Mittelwert und Median': {
    skills: ['Beschreibende Statistik', 'Gleichungssysteme', 'Wurfparabel (α, v₀)'],
    given: [
      `Wartezeiten (min): ${WAIT_TIMES.join(', ')}  (n = ${WAIT_TIMES.length})`,
      `Zielscheibe Z(x̃ | ${WAIT_TARGET_Y}) über dem Median, Mülleimer beim Mittelwert x̄ auf Höhe ${WAIT_LAUNCH.y}`,
      `Start A(${WAIT_LAUNCH.x} | ${WAIT_LAUNCH.y}), g = 9.81`,
    ],
    sought: ['Median x̃ und Mittelwert x̄', 'Flugbahn f(x) = 2 + m·x − k·x² durch Z und den Mülleimer', 'α und v₀'],
    approach: {
      question: 'Wie bestimmst du den Median dieser 10 Werte?',
      options: [
        {
          text: 'Werte sortieren; bei gerader Anzahl den Mittelwert der beiden mittleren Werte nehmen',
          correct: true,
          feedback: 'Genau. Bei n = 10 liegen der 5. und der 6. Wert in der Mitte – der Median ist ihr Mittelwert.',
        },
        {
          text: 'Den 5. Wert der Liste nehmen, so wie die Werte notiert sind',
          feedback: 'Der Median ist der mittlere Wert der SORTIERTEN Liste. Ohne Sortieren ist der 5. Wert zufällig.',
        },
        {
          text: 'Summe durch n teilen',
          feedback: 'Das ist das arithmetische Mittel x̄. Der Median teilt die sortierten Daten in zwei gleich grosse Hälften.',
        },
      ],
    },
    theory:
      'Der Median teilt die sortierten Daten in zwei Hälften und reagiert kaum auf Ausreisser. Das arithmetische Mittel x̄ = Σxᵢ / n ist der Schwerpunkt der Daten: ' +
      'ein einziger grosser Wert (hier 17 min) zieht es nach rechts. Liegt x̄ rechts vom Median, ist die Verteilung rechtsschief. ' +
      THROW_THEORY,
    steps: [
      {
        why: 'Die Zielscheibe hängt über dem Median. Dafür brauchst du zuerst die sortierte Liste.',
        formula: 'n gerade:  x̃ = (x₍n/2₎ + x₍n/2+1₎) / 2',
        values: rankTable(WAIT_TIMES),
        prompt: 'Median x̃ =',
        key: true,
        answer: WAIT_MEDIAN,
        hint: `n = 10: die beiden mittleren Werte sind der 5. und der 6. Wert der sortierten Liste.`,
        visual: { kind: 'point', x: WAIT_MEDIAN, y: WAIT_TARGET_Y, label: `Z(${fmt(WAIT_MEDIAN)} | ${WAIT_TARGET_Y})` },
        solution: `x̃ = (${WAIT_SORTED[4]} + ${WAIT_SORTED[5]}) / 2 = ${fmt(WAIT_MEDIAN)}`,
      },
      {
        why: 'Der Mülleimer steht beim Mittelwert – das ist der zweite Punkt, durch den die Bahn muss.',
        formula: 'x̄ = (x₁ + x₂ + … + xₙ) / n',
        values: { head: ['Grösse', 'Wert'], rows: [['Σxᵢ', String(WAIT_TIMES.reduce((a, b) => a + b, 0))], ['n', String(WAIT_TIMES.length)]] },
        prompt: 'Mittelwert x̄ =',
        key: true,
        answer: WAIT_MEAN,
        hint: 'Alle 10 Wartezeiten addieren und durch 10 teilen.',
        visual: { kind: 'point', x: WAIT_MEAN, y: WAIT_LAUNCH.y, label: `x̄ = ${fmt(WAIT_MEAN)}` },
        solution: `x̄ = ${WAIT_TIMES.reduce((a, b) => a + b, 0)} / 10 = ${fmt(WAIT_MEAN)}  (> x̃: der Ausreisser 17 zieht den Mittelwert nach rechts)`,
      },
      {
        why: 'Die Bahn startet in A und muss durch zwei Punkte: das ergibt zwei Gleichungen für die zwei Unbekannten m und k.',
        formula: `f(x) = 2 + m·x − k·x²;  f(${fmt(WAIT_MEAN)}) = 2,  f(${fmt(WAIT_MEDIAN)}) = ${WAIT_TARGET_Y}`,
        values: {
          head: ['Punkt', 'x', 'y'],
          rows: [
            ['A (Start)', fmt(WAIT_LAUNCH.x), fmt(WAIT_LAUNCH.y)],
            ['Z (Median, aus Schritt 1)', fmt(WAIT_MEDIAN), fmt(WAIT_TARGET_Y)],
            ['Mülleimer (Mittelwert, aus Schritt 2)', fmt(WAIT_MEAN), fmt(WAIT_LAUNCH.y)],
          ],
        },
        prompt: 'k =',
        answer: WAIT_THROW.k,
        tolerance: 0.003,
        hint: 'Aus f(6) = 2 folgt 6m − 36k = 0, also m = 6k. Setze das in 4.5m − 20.25k = 3 ein.',
        solution: `m = 6k  →  27k − 20.25k = 6.75k = 3  →  k = 4/9 ≈ ${fmt(WAIT_THROW.k, 4)}`,
      },
      {
        why: 'Die Startsteigung m bestimmt den Abwurfwinkel.',
        formula: 'm = 6k',
        values: { head: ['Grösse', 'Wert'], rows: [['k', '4/9 (aus Schritt 3)']] },
        prompt: 'm =',
        answer: WAIT_THROW.m,
        tolerance: 0.01,
        hint: 'm = 6·4/9.',
        visual: { kind: 'parabola', ...coeffs(WAIT_F), from: WAIT_LAUNCH.x, to: WAIT_MEAN, label: 'f(x) = 2 + (8/3)x − (4/9)x²' },
        solution: `m = 24/9 = 8/3 ≈ ${fmt(WAIT_THROW.m, 4)}`,
      },
      {
        why: 'Der Winkel ist die Steigung der Bahn im Startpunkt.',
        formula: 'α = arctan m',
        values: { head: ['Grösse', 'Wert'], rows: [['m', '8/3 (aus Schritt 4)']] },
        prompt: 'α in Grad =',
        kind: 'physics',
        answer: deg(WAIT_THROW.m),
        tolerance: 0.06,
        hint: 'Taschenrechner auf DEG, dann tan⁻¹(8/3).',
        visual: { kind: 'angle', x: WAIT_LAUNCH.x, y: WAIT_LAUNCH.y, degrees: deg(WAIT_THROW.m), label: `α ≈ ${fmt(deg(WAIT_THROW.m))}°` },
        solution: `α = arctan(8/3) ≈ ${fmt(deg(WAIT_THROW.m))}°`,
      },
      {
        why: 'Die Krümmung k legt fest, wie fest du werfen musst.',
        formula: 'k = g·(1 + m²) / (2v₀²)  →  v₀ = √(g·(1 + m²) / (2k))',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['m', '8/3 (aus Schritt 4)'], ['k', '4/9 (aus Schritt 3)']] },
        prompt: 'v₀ =',
        kind: 'physics',
        answer: WAIT_V0,
        tolerance: 0.04,
        hint: '1 + m² = 73/9 und 2k = 8/9, also v₀ = √(9.81·73/8).',
        solution: `v₀ = √(9.81·73/8) ≈ ${fmt(WAIT_V0)}`,
      },
    ],
    expected: { angle: deg(WAIT_THROW.m), speed: WAIT_V0, f: WAIT_F },
  },

  Häufigkeitstreppe: {
    skills: ['Beschreibende Statistik', 'Wurfparabel (α, v₀)'],
    given: [
      `Bewertungen 1–5 mit Häufigkeiten ${RATING_TABLE.map((r) => r.count).join(', ')}  (n = 25)`,
      `Stufe der Note c bei x = 4c + 2, Höhe ${STEP_SCALE}·F(c); Zielscheibe ${STEP_GAP} über der Stufe der Medianklasse`,
      `Start A(${RATING_LAUNCH.x} | ${RATING_LAUNCH.y}), α = 45° fixiert, g = 9.81`,
    ],
    sought: ['relative und kumulierte Häufigkeiten', 'Medianklasse und Anteil der Noten 4 und 5', 'v₀'],
    approach: {
      question: 'Wie findest du die Klasse, in der der Median liegt?',
      options: [
        {
          text: 'Die erste Klasse, bei der die kumulierte relative Häufigkeit F 50 % erreicht oder überschreitet',
          correct: true,
          feedback: 'Genau. Bis zu dieser Klasse liegt mindestens die Hälfte der Werte – dort steckt der mittlere Wert.',
        },
        {
          text: 'Die Klasse mit der grössten Häufigkeit',
          feedback: 'Das ist der Modus (hier Note 2). Der Median hängt von der Reihenfolge ab, nicht davon, welche Note am häufigsten ist.',
        },
        {
          text: 'Die mittlere Note 3, weil sie in der Mitte der Skala liegt',
          feedback: 'Hier stimmt das Ergebnis zufällig, aber die Begründung nicht: der Median hängt von den Häufigkeiten ab, nicht von der Skala.',
        },
      ],
    },
    theory:
      'Relative Häufigkeit fⱼ = hⱼ / n, kumulierte relative Häufigkeit Fⱼ = f₁ + … + fⱼ. Die Treppe der Fⱼ ist die empirische Verteilungsfunktion. ' +
      `Der Median ist das 50-%-Quantil. ${QUANTILE_RULE} ` +
      'Bei 45° ist m = 1 und 1 + m² = 2; die Bahn durch einen Punkt im Abstand d und Höhenunterschied h braucht v₀² = g·d² / (d − h).',
    steps: [
      {
        why: 'Für die Höhe der Stufen brauchst du zuerst die relativen Häufigkeiten.',
        formula: 'fⱼ = hⱼ / n',
        values: { head: ['Note', 'hⱼ'], rows: RATING_TABLE.map((r) => [String(r.value), String(r.count)]) },
        prompt: 'relative Häufigkeit der Note 2:  f₂ =',
        answer: ratingRow(2).relative,
        hint: 'Die Note 2 wurde 7-mal vergeben, n = 25.',
        solution: `f = ${RATING_TABLE.map((r) => fmt(r.relative)).join(' / ')}`,
      },
      {
        why: 'Die kumulierte Häufigkeit sagt, welcher Anteil höchstens diese Note gegeben hat – das ist die Höhe der Stufe.',
        formula: 'F₂ = f₁ + f₂',
        values: { head: ['Note', 'fⱼ'], rows: RATING_TABLE.map((r) => [String(r.value), fmt(r.relative)]) },
        prompt: 'F₂ =',
        answer: ratingRow(2).cumulativeRelative,
        hint: 'f₁ + f₂ = 0.08 + 0.28.',
        solution: `F₂ = ${fmt(ratingRow(2).cumulativeRelative)}  (< 0.5: die Hälfte ist noch nicht erreicht)`,
      },
      {
        why: 'Erst wenn F die 50-%-Linie erreicht, liegt der Median in dieser Klasse.',
        formula: 'F₃ = F₂ + f₃',
        values: { head: ['Note', 'Fⱼ'], rows: [['2', `${fmt(ratingRow(2).cumulativeRelative)} (aus Schritt 2)`], ['3', '?']] },
        prompt: 'F₃ =',
        answer: ratingRow(3).cumulativeRelative,
        hint: 'f₃ = 4/25 = 0.16.',
        solution: `F₃ = 0.36 + 0.16 = ${fmt(ratingRow(3).cumulativeRelative)} ≥ 0.5`,
      },
      {
        why: 'Die Zielscheibe klebt über der Stufe der Medianklasse.',
        formula: 'n·p = 25·0.5 = 12.5  →  13. Wert der sortierten Daten',
        values: {
          head: ['Note', 'Hⱼ (kumuliert absolut)', 'Fⱼ'],
          rows: RATING_TABLE.map((r) => [String(r.value), String(r.cumulative), fmt(r.cumulativeRelative)]),
        },
        prompt: 'Medianklasse (Note) =',
        key: true,
        answer: RATING_MEDIAN,
        tolerance: 0.01,
        hint: 'n·p ist nicht ganzzahlig, also zählt der 13. Wert. In welcher Note liegt er? H₂ = 9, H₃ = 13.',
        solution: `9 < 13 ≤ 13  →  der 13. Wert ist eine 3: Median = 3  (Modus = 2, Mittelwert = 82/25 = 3.28)`,
      },
      {
        why: 'Eine typische Prüfungsfrage zur Tabelle: welcher Anteil liegt oben?',
        formula: 'Anteil = f₄ + f₅ = 1 − F₃',
        values: { head: ['Grösse', 'Wert'], rows: [['F₃', `${fmt(ratingRow(3).cumulativeRelative)} (aus Schritt 3)`]] },
        prompt: 'Anteil der Noten 4 und 5 in % =',
        key: true,
        answer: SHARE_TOP,
        tolerance: 0.1,
        hint: '1 − F₃, dann mal 100.',
        solution: `1 − 0.52 = 0.48  →  ${fmt(SHARE_TOP)} %`,
      },
      {
        why: 'Jetzt kennst du die Stufe; ihre Höhe plus der Abstand gibt die Höhe der Zielscheibe.',
        formula: `y_Z = ${STEP_SCALE}·F₃ + ${STEP_GAP},  x_Z = 4·3 + 2`,
        values: { head: ['Grösse', 'Wert'], rows: [['F₃', `${fmt(ratingRow(3).cumulativeRelative)} (aus Schritt 3)`], ['Medianklasse', '3 (aus Schritt 4)']] },
        prompt: 'Höhe der Zielscheibe y_Z =',
        answer: RATING_TARGET.y,
        hint: '10·0.52 + 1.2.',
        visual: { kind: 'point', x: RATING_TARGET.x, y: RATING_TARGET.y, label: `Z(${ratingX(RATING_MEDIAN)} | ${fmt(RATING_TARGET.y)})` },
        solution: `y_Z = 5.2 + 1.2 = ${fmt(RATING_TARGET.y)}  →  Z(${RATING_TARGET.x} | ${fmt(RATING_TARGET.y)})`,
      },
      {
        why: 'Der Winkel ist fest. Es bleibt die Geschwindigkeit, mit der die 45°-Bahn genau durch Z geht.',
        formula: 'v₀² = g·d² / (d − h)  (bei 45°)',
        values: {
          head: ['Grösse', 'Wert'],
          rows: [
            ['d = x_Z − x_A', fmt(RATING_D)],
            ['h = y_Z − y_A', `${fmt(RATING_H)} (aus Schritt 6)`],
            ['g', '9.81'],
          ],
        },
        prompt: 'v₀ =',
        kind: 'physics',
        answer: RATING_V0,
        tolerance: 0.04,
        hint: `v₀² = 9.81·144 / (12 − 5.4).`,
        visual: { kind: 'parabola', ...coeffs(RATING_F), from: RATING_LAUNCH.x, to: RATING_TARGET.x, label: 'Bahn bei 45°' },
        solution: `v₀² = 1412.64 / 6.6 ≈ ${fmt(RATING_V0 * RATING_V0)}  →  v₀ ≈ ${fmt(RATING_V0)}`,
      },
    ],
    expected: { angle: 45, speed: RATING_V0, f: RATING_F },
  },

  'Ausreisser-Zaun': {
    skills: ['Beschreibende Statistik', 'Wurfparabel (α, v₀)'],
    given: [
      `Lieferzeiten (Tage): ${DELIVERY.join(', ')}  (n = ${DELIVERY.length})`,
      'Mülleimer am oberen Zaun Q3 + 1.5·IQR, Öffnung gleich hoch wie der Abwurfpunkt',
      `Start A(${FENCE_LAUNCH.x} | ${FENCE_LAUNCH.y}), α = 45° fixiert, g = 9.81`,
    ],
    sought: ['Q1, Q3 und IQR', 'oberer Ausreisserzaun und Ausreisser', 'v₀'],
    approach: {
      question: 'Wo liegt die obere Grenze für Ausreisser?',
      options: [
        {
          text: 'Q3 + 1.5·IQR mit IQR = Q3 − Q1',
          correct: true,
          feedback: 'Genau. Werte, die mehr als 1.5 Boxlängen über der Box liegen, gelten als Ausreisser (ab 3·IQR als starke Ausreisser).',
        },
        {
          text: 'x̄ + 1.5·s',
          feedback: 'Der Boxplot arbeitet mit Quartilen, nicht mit Mittelwert und Standardabweichung – die werden selbst von Ausreissern verzerrt.',
        },
        {
          text: 'Median + 1.5·IQR',
          feedback: 'Der Zaun beginnt am Rand der Box, also bei Q3 – nicht in der Mitte beim Median.',
        },
      ],
    },
    theory:
      `Die Box reicht von Q1 bis Q3, ihre Länge ist der Interquartilsabstand IQR = Q3 − Q1. ${QUANTILE_RULE} ` +
      'Die Zäune Q1 − 1.5·IQR und Q3 + 1.5·IQR trennen normale Werte von Ausreissern; die Whisker enden beim letzten Wert innerhalb der Zäune. ' +
      'Auf gleicher Höhe fliegt die Kugel bei 45° die Weite R = v₀² / g.',
    steps: [
      {
        why: 'Die Box beginnt beim unteren Quartil. Mit 12 Werten ist die Position n·p ganzzahlig.',
        formula: 'n·p = 12·0.25 = 3 (ganzzahlig)  →  Q1 = (x₍₃₎ + x₍₄₎) / 2',
        values: rankTable(DELIVERY),
        prompt: 'Q1 =',
        answer: DELIVERY_BOX.q1,
        hint: 'Sortiere zuerst. Der 3. und der 4. Wert sind 4 und 5.',
        visual: { kind: 'point', x: DELIVERY_BOX.q1, y: 1.2, label: `Q1 = ${fmt(DELIVERY_BOX.q1)}` },
        solution: `Q1 = (4 + 5) / 2 = ${fmt(DELIVERY_BOX.q1)}`,
      },
      {
        why: 'Das obere Ende der Box ist das obere Quartil.',
        formula: 'n·p = 12·0.75 = 9 (ganzzahlig)  →  Q3 = (x₍₉₎ + x₍₁₀₎) / 2',
        values: rankTable(DELIVERY),
        prompt: 'Q3 =',
        answer: DELIVERY_BOX.q3,
        hint: 'Der 9. und der 10. Wert der sortierten Liste.',
        visual: { kind: 'point', x: DELIVERY_BOX.q3, y: 1.2, label: `Q3 = ${fmt(DELIVERY_BOX.q3)}` },
        solution: `Q3 = (8 + 9) / 2 = ${fmt(DELIVERY_BOX.q3)}  (Median = (6 + 7)/2 = ${fmt(DELIVERY_BOX.median)})`,
      },
      {
        why: 'Die Länge der Box ist das Mass, mit dem der Zaun gesetzt wird.',
        formula: 'IQR = Q3 − Q1',
        values: { head: ['Grösse', 'Wert'], rows: [['Q1', `${fmt(DELIVERY_BOX.q1)} (aus Schritt 1)`], ['Q3', `${fmt(DELIVERY_BOX.q3)} (aus Schritt 2)`]] },
        prompt: 'IQR =',
        key: true,
        answer: DELIVERY_BOX.iqr,
        hint: 'Obere minus untere Boxgrenze.',
        solution: `IQR = ${fmt(DELIVERY_BOX.q3)} − ${fmt(DELIVERY_BOX.q1)} = ${fmt(DELIVERY_BOX.iqr)}`,
      },
      {
        why: 'Hier steht der Mülleimer – alles rechts davon ist ein Ausreisser.',
        formula: 'oberer Zaun = Q3 + 1.5·IQR',
        values: { head: ['Grösse', 'Wert'], rows: [['Q3', `${fmt(DELIVERY_BOX.q3)} (aus Schritt 2)`], ['IQR', `${fmt(DELIVERY_BOX.iqr)} (aus Schritt 3)`]] },
        prompt: 'oberer Zaun =',
        key: true,
        answer: DELIVERY_BOX.upperFence,
        hint: '1.5·4 = 6.',
        visual: { kind: 'point', x: DELIVERY_BOX.upperFence, y: FENCE_LAUNCH.y, label: `Zaun ${fmt(DELIVERY_BOX.upperFence)}` },
        solution: `8.5 + 6 = ${fmt(DELIVERY_BOX.upperFence)}  →  ${DELIVERY_BOX.outliers.join(', ')} Tage ist ein Ausreisser (unterer Zaun ${fmt(DELIVERY_BOX.lowerFence)}: keiner)`,
      },
      {
        why: 'Für den Boxplot musst du wissen, wo der obere Whisker aufhört: beim grössten Wert, der noch innerhalb des Zauns liegt.',
        formula: 'oberer Whisker = max{ xᵢ ≤ Q3 + 1.5·IQR }',
        values: { head: ['Grösse', 'Wert'], rows: [['oberer Zaun', `${fmt(DELIVERY_BOX.upperFence)} (aus Schritt 4)`], ['grösste Werte', '9, 10, 18']] },
        prompt: 'Ende des oberen Whiskers =',
        answer: DELIVERY_BOX.upperWhisker,
        tolerance: 0.01,
        hint: '18 liegt über dem Zaun. Welcher Wert ist der grösste darunter?',
        solution: `Whisker bis ${DELIVERY_BOX.upperWhisker}, der Punkt 18 wird einzeln eingezeichnet`,
      },
      {
        why: 'Der Wurf mit 45° landet auf gleicher Höhe genau bei R = v₀²/g. Der Mülleimer steht im Abstand R = Zaun − x_A.',
        formula: 'R = v₀² / g  →  v₀ = √(g·R)',
        values: { head: ['Grösse', 'Wert'], rows: [['R', `${fmt(FENCE_R)} (aus Schritt 4)`], ['g', '9.81']] },
        prompt: 'v₀ =',
        kind: 'physics',
        answer: FENCE_V0,
        tolerance: 0.04,
        hint: '√(9.81·14.5).',
        visual: { kind: 'parabola', ...coeffs(FENCE_F), from: FENCE_LAUNCH.x, to: DELIVERY_BOX.upperFence, label: 'Bahn bei 45°' },
        solution: `v₀ = √(9.81·${fmt(FENCE_R)}) ≈ ${fmt(FENCE_V0)}`,
      },
    ],
    expected: { angle: 45, speed: FENCE_V0, f: FENCE_F },
  },

  'Ein-Sigma-Bereich': {
    skills: ['Beschreibende Statistik', 'Scheitelpunkt', 'Wurfparabel (α, v₀)'],
    given: [
      `Lernzeiten (h): ${STUDY_HOURS.join(', ')}  (Stichprobe, n = ${STUDY_HOURS.length})`,
      `Zielscheiben bei (x̄ − s | ${SIGMA_TARGET_Y}) und (x̄ + s | ${SIGMA_TARGET_Y})`,
      `Start A(${SIGMA_LAUNCH.x} | ${SIGMA_LAUNCH.y}), g = 9.81`,
    ],
    sought: ['Mittelwert x̄ und Standardabweichung s', 'Flugbahn durch beide Zielscheiben', 'α und v₀'],
    approach: {
      question: 'Welche Formel gilt für die Standardabweichung dieser Stichprobe?',
      options: [
        {
          text: 's = √( Σ(xᵢ − x̄)² / (n − 1) )',
          correct: true,
          feedback: 'Genau. Bei einer Stichprobe teilst du durch n − 1: x̄ liegt immer etwas näher an den Daten als der wahre Mittelwert, das gleicht n − 1 aus.',
        },
        {
          text: 'σ = √( Σ(xᵢ − x̄)² / n )',
          feedback: 'Das ist die Standardabweichung der Grundgesamtheit. Hier hast du nur 8 von vielen Studierenden – eine Stichprobe.',
        },
        {
          text: 's = Σ|xᵢ − x̄| / n',
          feedback: 'Das ist die mittlere absolute Abweichung. Die Standardabweichung quadriert die Abweichungen und zieht am Schluss die Wurzel.',
        },
      ],
    },
    theory:
      'Die Standardabweichung misst, wie weit die Werte typischerweise vom Mittelwert entfernt sind: s² = Σ(xᵢ − x̄)² / (n − 1) für eine Stichprobe, ' +
      'σ² = Σ(xᵢ − μ)² / n für die ganze Grundgesamtheit. Der Bereich x̄ ± s ist symmetrisch um x̄ – deshalb hat eine Bahn durch beide Grenzen (auf gleicher Höhe) ihren Scheitel bei x̄. ' +
      THROW_THEORY,
    steps: [
      {
        why: 'Der Bereich x̄ ± s ist um den Mittelwert zentriert – er ist zugleich die Scheitelstelle der Bahn.',
        formula: 'x̄ = Σxᵢ / n',
        values: { head: ['Grösse', 'Wert'], rows: [['Σxᵢ', String(STUDY_HOURS.reduce((a, b) => a + b, 0))], ['n', String(STUDY_HOURS.length)]] },
        prompt: 'x̄ =',
        key: true,
        answer: STUDY_MEAN,
        hint: 'Alle 8 Werte addieren und durch 8 teilen.',
        solution: `x̄ = ${STUDY_HOURS.reduce((a, b) => a + b, 0)} / 8 = ${fmt(STUDY_MEAN)}`,
      },
      {
        why: 'Für die Standardabweichung brauchst du die Summe der quadrierten Abweichungen vom Mittelwert.',
        formula: 'SQ = Σ(xᵢ − x̄)²',
        values: {
          head: ['xᵢ', 'xᵢ − x̄', '(xᵢ − x̄)²'],
          rows: STUDY_HOURS.map((x) => [fmt(x), fmt(x - STUDY_MEAN), fmt((x - STUDY_MEAN) ** 2)]),
        },
        prompt: 'Σ(xᵢ − x̄)² =',
        answer: STUDY_SQ,
        hint: 'Abweichungen quadrieren und addieren: 1 + 16 + 49 + …',
        solution: `Σ(xᵢ − x̄)² = ${fmt(STUDY_SQ)}`,
      },
      {
        why: 'Die Zielscheiben sitzen genau eine Standardabweichung links und rechts vom Mittelwert.',
        formula: 's = √( Σ(xᵢ − x̄)² / (n − 1) )',
        values: { head: ['Grösse', 'Wert'], rows: [['Σ(xᵢ − x̄)²', `${fmt(STUDY_SQ)} (aus Schritt 2)`], ['n − 1', String(STUDY_HOURS.length - 1)]] },
        prompt: 's =',
        key: true,
        answer: STUDY_S,
        hint: '112 / 7 = 16.',
        visual: { kind: 'point', x: STUDY_MEAN + STUDY_S, y: SIGMA_TARGET_Y, label: `x̄ + s = ${fmt(STUDY_MEAN + STUDY_S)}` },
        solution: `s = √16 = ${fmt(STUDY_S)}  →  Z₁(${fmt(STUDY_MEAN - STUDY_S)} | ${SIGMA_TARGET_Y}), Z₂(${fmt(STUDY_MEAN + STUDY_S)} | ${SIGMA_TARGET_Y})  (mit /n wäre σ ≈ ${fmt(STUDY_SIGMA, 3)})`,
      },
      {
        why: 'Beide Zielscheiben sind gleich hoch, also liegt der Scheitel in der Mitte bei x̄. In der Scheitelpunktform fehlen dann nur a und c – zwei Punkte, zwei Gleichungen.',
        formula: `f(x) = a·(x − ${fmt(STUDY_MEAN)})² + c;  f(${SIGMA_LAUNCH.x}) = ${SIGMA_LAUNCH.y},  f(${fmt(STUDY_MEAN - STUDY_S)}) = ${SIGMA_TARGET_Y}`,
        values: {
          head: ['Punkt', 'x', 'y'],
          rows: [
            ['A (Start)', fmt(SIGMA_LAUNCH.x), fmt(SIGMA_LAUNCH.y)],
            ['Z₁ = x̄ − s (aus Schritt 1 und 3)', fmt(STUDY_MEAN - STUDY_S), fmt(SIGMA_TARGET_Y)],
          ],
        },
        prompt: 'a =',
        answer: SIGMA_A,
        tolerance: 0.002,
        hint: '64a + c = 2 und 16a + c = 6. Subtrahiere die Gleichungen.',
        visual: { kind: 'parabola', ...coeffs(SIGMA_F), from: SIGMA_LAUNCH.x, to: STUDY_MEAN + STUDY_S, label: `f(x) = −(x − 10)²/12 + ${fmt(SIGMA_C, 2)}` },
        solution: `48a = −4  →  a = −1/12 ≈ ${fmt(SIGMA_A, 4)},  c = 6 + 16/12 ≈ ${fmt(SIGMA_C, 4)}`,
      },
      {
        why: 'Der Abwurfwinkel ist die Steigung der Bahn im Startpunkt.',
        formula: `f′(x) = 2a·(x − ${fmt(STUDY_MEAN)}),  α = arctan f′(${SIGMA_LAUNCH.x})`,
        values: { head: ['Grösse', 'Wert'], rows: [['a', '−1/12 (aus Schritt 4)'], ['x_A', fmt(SIGMA_LAUNCH.x)]] },
        prompt: 'α in Grad =',
        kind: 'physics',
        answer: deg(SIGMA_SLOPE),
        tolerance: 0.06,
        hint: 'f′(2) = 2·(−1/12)·(−8) = 4/3.',
        visual: { kind: 'angle', x: SIGMA_LAUNCH.x, y: SIGMA_LAUNCH.y, degrees: deg(SIGMA_SLOPE), label: `α ≈ ${fmt(deg(SIGMA_SLOPE))}°` },
        solution: `f′(2) = 4/3  →  α ≈ ${fmt(deg(SIGMA_SLOPE))}°`,
      },
      {
        why: 'Zum Schluss die Wurfgeschwindigkeit, die genau diese Krümmung erzeugt.',
        formula: 'vx = √(g / (−2a)),  v₀ = vx·√(1 + f′(x_A)²)',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['a', '−1/12 (aus Schritt 4)'], ['f′(2)', '4/3 (aus Schritt 5)']] },
        prompt: 'v₀ =',
        kind: 'physics',
        answer: SIGMA_V0,
        tolerance: 0.04,
        hint: 'vx = √(6·9.81) ≈ 7.67 und √(1 + 16/9) = 5/3.',
        solution: `vx ≈ ${fmt(Math.sqrt(G / (-2 * SIGMA_A)))}  →  v₀ = vx·5/3 ≈ ${fmt(SIGMA_V0)}`,
      },
    ],
    expected: { angle: deg(SIGMA_SLOPE), speed: SIGMA_V0, f: SIGMA_F },
  },

  Regressionsflug: {
    skills: ['Regression & Korrelation', 'Steigung & Geradengleichung'],
    given: [
      `Werbebudget x (1000 CHF): ${AD_X.join(', ')}`,
      `Umsatz y (10 000 CHF): ${AD_Y.join(', ')}`,
      `Papierflieger ohne Schwerkraft, Start in (0 | a), Ziele (x̄ | ȳ) und (${AD_FORECAST_X} | ŷ(${AD_FORECAST_X}))`,
    ],
    sought: ['Regressionsgerade ŷ = a + b·x', 'Korrelation r und Bestimmtheitsmass R²', `Prognose ŷ(${AD_FORECAST_X}) und Abwurfwinkel α`],
    approach: {
      question: 'Wie bestimmst du die Steigung b der Regressionsgeraden?',
      options: [
        {
          text: 'b = Σ(xᵢ − x̄)(yᵢ − ȳ) / Σ(xᵢ − x̄)²  (= s_xy / s_x²), dann a = ȳ − b·x̄',
          correct: true,
          feedback: 'Genau. Das ist die Kleinste-Quadrate-Lösung; die Gerade geht immer durch den Schwerpunkt (x̄ | ȳ).',
        },
        {
          text: 'b = (y_letzter − y_erster) / (x_letzter − x_erster)',
          feedback: 'Das ist die Steigung durch zwei einzelne Punkte. Die Regression berücksichtigt alle Punkte und minimiert die quadrierten Abstände.',
        },
        {
          text: 'b = r, der Korrelationskoeffizient',
          feedback: 'r hat keine Einheit und liegt zwischen −1 und 1. Die Steigung ist b = r·s_y / s_x – nur bei gleicher Streuung von x und y sind die Werte gleich.',
        },
      ],
    },
    theory:
      'Die Regressionsgerade ŷ = a + b·x macht die Summe der quadrierten Residuen Σ(yᵢ − ŷᵢ)² minimal. Dabei ist b = s_xy / s_x² und a = ȳ − b·x̄, ' +
      'also liegt der Schwerpunkt (x̄ | ȳ) immer auf der Geraden. r = s_xy / (s_x·s_y) misst die Stärke des linearen Zusammenhangs, ' +
      'R² = r² ist der Anteil der Streuung von y, den die Gerade erklärt. Prognosen ausserhalb des Datenbereichs (Extrapolation) sind unsicher. ' +
      'Ein Flug ohne Schwerkraft ist eine Gerade: α = arctan b, die Geschwindigkeit spielt keine Rolle.',
    steps: [
      {
        why: 'Der Schwerpunkt (x̄ | ȳ) liegt immer auf der Regressionsgeraden – und dort klebt die erste Zielscheibe.',
        formula: 'x̄ = Σxᵢ / n',
        values: { head: ['Grösse', 'Wert'], rows: [['Σxᵢ', String(AD_X.reduce((a, b) => a + b, 0))], ['n', String(AD_X.length)]] },
        prompt: 'x̄ =',
        answer: AD_XBAR,
        hint: 'Summe der x-Werte durch 8.',
        solution: `x̄ = ${AD_X.reduce((a, b) => a + b, 0)} / 8 = ${fmt(AD_XBAR)}`,
      },
      {
        why: 'Die zweite Koordinate des Schwerpunkts.',
        formula: 'ȳ = Σyᵢ / n',
        values: { head: ['Grösse', 'Wert'], rows: [['Σyᵢ', String(AD_Y.reduce((a, b) => a + b, 0))], ['n', String(AD_Y.length)]] },
        prompt: 'ȳ =',
        answer: AD_YBAR,
        hint: 'Summe der y-Werte durch 8.',
        visual: { kind: 'point', x: AD_XBAR, y: AD_YBAR, label: `(x̄ | ȳ) = (${fmt(AD_XBAR)} | ${fmt(AD_YBAR)})` },
        solution: `ȳ = ${AD_Y.reduce((a, b) => a + b, 0)} / 8 = ${fmt(AD_YBAR)}`,
      },
      {
        why: 'Die Summe der Abweichungsprodukte zeigt, ob grosse x mit grossen y zusammengehen – sie steckt in b und in r.',
        formula: 'SP = Σ(xᵢ − x̄)(yᵢ − ȳ)',
        values: {
          head: ['xᵢ', 'yᵢ', 'xᵢ − x̄', 'yᵢ − ȳ', 'Produkt'],
          rows: AD_X.map((x, i) => [fmt(x), fmt(AD_Y[i]), fmt(x - AD_XBAR), fmt(AD_Y[i] - AD_YBAR), fmt((x - AD_XBAR) * (AD_Y[i] - AD_YBAR), 4)]),
        },
        prompt: 'Σ(xᵢ − x̄)(yᵢ − ȳ) =',
        answer: AD_SXY,
        hint: 'Multipliziere in jeder Zeile die beiden Abweichungen und addiere alles.',
        solution: `SP = ${fmt(AD_SXY)}  (positiv: mehr Werbung geht mit mehr Umsatz einher)`,
      },
      {
        why: 'Die Steigung ist der Umsatz-Zuwachs pro 1000 CHF Werbung – und zugleich die Steigung der Flugbahn.',
        formula: 'b = Σ(xᵢ − x̄)(yᵢ − ȳ) / Σ(xᵢ − x̄)²',
        values: { head: ['Grösse', 'Wert'], rows: [['SP', `${fmt(AD_SXY)} (aus Schritt 3)`], ['Σ(xᵢ − x̄)²', fmt(AD_SXX)]] },
        prompt: 'b =',
        key: true,
        answer: AD_LINE.slope,
        hint: `Σ(xᵢ − x̄)² = 16 + 9 + 4 + 1 + 1 + 4 + 9 + 16 = ${fmt(AD_SXX)}.`,
        solution: `b = ${fmt(AD_SXY)} / ${fmt(AD_SXX)} = ${fmt(AD_LINE.slope)}  (pro 1000 CHF Werbung ${fmt(AD_LINE.slope * 10000, 0)} CHF mehr Umsatz)`,
      },
      {
        why: 'Der Achsenabschnitt ist der Startpunkt des Fliegers bei x = 0.',
        formula: 'a = ȳ − b·x̄',
        values: {
          head: ['Grösse', 'Wert'],
          rows: [['x̄', `${fmt(AD_XBAR)} (aus Schritt 1)`], ['ȳ', `${fmt(AD_YBAR)} (aus Schritt 2)`], ['b', `${fmt(AD_LINE.slope)} (aus Schritt 4)`]],
        },
        prompt: 'a =',
        key: true,
        answer: AD_LINE.intercept,
        hint: '8.25 − 0.75·6.',
        visual: { kind: 'line', m: AD_LINE.slope, b: AD_LINE.intercept, from: 0, to: AD_FORECAST_X + 1, label: `ŷ = ${fmt(AD_LINE.intercept)} + ${fmt(AD_LINE.slope)}x` },
        solution: `a = ${fmt(AD_YBAR)} − ${fmt(AD_LINE.slope * AD_XBAR)} = ${fmt(AD_LINE.intercept)}  →  ŷ = ${fmt(AD_LINE.intercept)} + ${fmt(AD_LINE.slope)}x`,
      },
      {
        why: 'Wie gut passt die Gerade? Der Korrelationskoeffizient misst die Stärke des linearen Zusammenhangs.',
        formula: 'r = Σ(xᵢ − x̄)(yᵢ − ȳ) / √( Σ(xᵢ − x̄)² · Σ(yᵢ − ȳ)² )',
        values: {
          head: ['Grösse', 'Wert'],
          rows: [['SP', `${fmt(AD_SXY)} (aus Schritt 3)`], ['Σ(xᵢ − x̄)²', `${fmt(AD_SXX)} (aus Schritt 4)`], ['Σ(yᵢ − ȳ)²', fmt(AD_SYY)]],
        },
        prompt: 'r =',
        key: true,
        answer: AD_R,
        tolerance: 0.002,
        hint: `√(${fmt(AD_SXX)}·${fmt(AD_SYY)}) = √${fmt(AD_SXX * AD_SYY)}.`,
        solution: `r = ${fmt(AD_SXY)} / √${fmt(AD_SXX * AD_SYY)} ≈ ${fmt(AD_R, 4)}  (starker positiver Zusammenhang)`,
      },
      {
        why: 'R² sagt, welcher Anteil der Umsatz-Streuung durch das Werbebudget erklärt wird.',
        formula: 'R² = r²',
        values: { head: ['Grösse', 'Wert'], rows: [['r', `${fmt(AD_R, 4)} (aus Schritt 6)`]] },
        prompt: 'R² =',
        answer: AD_R2,
        tolerance: 0.003,
        hint: 'r quadrieren.',
        solution: `R² ≈ ${fmt(AD_R2, 4)}  →  rund ${fmt(AD_R2 * 100, 0)} % der Streuung erklärt, der Rest ist Zufall oder andere Einflüsse`,
      },
      {
        why: `Die zweite Zielscheibe hängt bei der Prognose für x = ${AD_FORECAST_X}.`,
        formula: `ŷ(${AD_FORECAST_X}) = a + b·${AD_FORECAST_X}`,
        values: { head: ['Grösse', 'Wert'], rows: [['a', `${fmt(AD_LINE.intercept)} (aus Schritt 5)`], ['b', `${fmt(AD_LINE.slope)} (aus Schritt 4)`]] },
        prompt: `ŷ(${AD_FORECAST_X}) =`,
        answer: AD_FORECAST,
        hint: `${fmt(AD_LINE.intercept)} + ${fmt(AD_LINE.slope)}·${AD_FORECAST_X}.`,
        visual: { kind: 'point', x: AD_FORECAST_X, y: AD_FORECAST, label: `ŷ(${AD_FORECAST_X}) = ${fmt(AD_FORECAST)}` },
        solution: `ŷ(${AD_FORECAST_X}) = ${fmt(AD_FORECAST)}  (≈ ${fmt(AD_FORECAST * 10000, 0)} CHF). Vorsicht: x = ${AD_FORECAST_X} liegt ausserhalb der Daten (2–10) – Extrapolation.`,
      },
      {
        why: 'Ohne Schwerkraft fliegt der Flieger geradeaus – sein Winkel ist der Steigungswinkel der Regressionsgeraden.',
        formula: 'α = arctan b',
        values: { head: ['Grösse', 'Wert'], rows: [['b', `${fmt(AD_LINE.slope)} (aus Schritt 4)`]] },
        prompt: 'α in Grad =',
        kind: 'physics',
        answer: deg(AD_LINE.slope),
        tolerance: 0.06,
        hint: 'Taschenrechner auf DEG, dann tan⁻¹(0.75).',
        visual: { kind: 'angle', x: 0, y: AD_LINE.intercept, degrees: deg(AD_LINE.slope), label: `α ≈ ${fmt(deg(AD_LINE.slope))}°` },
        solution: `α = arctan(0.75) ≈ ${fmt(deg(AD_LINE.slope))}°`,
      },
    ],
    expected: { angle: deg(AD_LINE.slope), f: [0, AD_LINE.slope, AD_LINE.intercept] },
  },
};
