import type { Lesson } from './lessons';
import {
  BAR_SCALE,
  FREE_THROWS,
  FREE_THROWS_AT_LEAST,
  FREE_THROWS_P,
  FREE_THROWS_V0,
  FREE_THROWS_Y,
  GUST,
  GUST_MEAN,
  GUST_P,
  GUST_Q975,
  GUST_SD,
  GUST_T,
  GUST_V0,
  GUST_Z1,
  GUST_Z2,
  LOTTERY_FAVOURABLE,
  LOTTERY_P,
  LOTTERY_POSSIBLE,
  SCANNER_ALARM,
  SCANNER_BOTH,
  SCANNER_POSTERIOR,
  SCANNER_SCALE,
  WHEEL_E,
  WHEEL_SD,
  rulerX,
} from './levels-wahrscheinlichkeit';

/**
 * Lessons of the "Wahrscheinlichkeitsrechnung" levels (levels-wahrscheinlichkeit.ts),
 * by level title. The first steps compute the probability (or E and σ) –
 * that is the actual exercise; the last steps turn it into the throw.
 */

const G = 9.81;
const deg = (slope: number): number => (Math.atan(slope) * 180) / Math.PI;

/** Coefficients of f(x) = a·(x − xs)² + ys in normal form. */
function fromVertex(a: number, xs: number, ys: number): [number, number, number] {
  return [a, -2 * a * xs, a * xs * xs + ys];
}

/** Coefficients of f(x) = y0 + m·(x − x0) − k·(x − x0)² in normal form. */
function fromLaunch(x0: number, y0: number, m: number, k: number): [number, number, number] {
  return [-k, m + 2 * k * x0, y0 - m * x0 - k * x0 * x0];
}

function coeffs([a, b, c]: [number, number, number]): { a: number; b: number; c: number } {
  return { a, b, c };
}

// ── Lose ziehen ──
const LOTTERY_X = rulerX(LOTTERY_P); // 8
const LOTTERY_V0 = Math.sqrt(G * (LOTTERY_X - 2)); // 45°, same height: R = v₀²/g
const LOTTERY_F = fromLaunch(2, 2, 1, G / (LOTTERY_V0 * LOTTERY_V0));

// ── Glücksrad ──
const WHEEL_A = -WHEEL_SD / (WHEEL_E * WHEEL_E); // −0.16
const WHEEL_SLOPE = (2 * WHEEL_SD) / WHEEL_E; // 1.6
const WHEEL_VX = Math.sqrt(G / (-2 * WHEEL_A));
const WHEEL_V0 = WHEEL_VX * Math.hypot(1, WHEEL_SLOPE);

// ── Zehn Freiwürfe ──
const FREE_THROWS_F = fromLaunch(0, 0, 1, G / (FREE_THROWS_V0 * FREE_THROWS_V0));

// ── Windböe ──
const GUST_F = fromLaunch(GUST.x0, GUST.h, 0, G / (2 * GUST_V0 * GUST_V0));

export const WAHRSCHEINLICHKEIT_LESSONS: Record<string, Lesson> = {
  'Lose ziehen': {
    skills: ['Kombinatorik', 'Wahrscheinlichkeit & Verteilungen', 'Wurfparabel (α, v₀)'],
    given: [
      '10 Lose, davon 4 Gewinne und 6 Nieten',
      '3 Lose auf einmal ziehen (ohne Zurücklegen, Reihenfolge egal)',
      'Leiste: P gehört zu x = 2 + 20·P;  Start A(2 | 2), α = 45°, Mülleimer-Öffnung auf Höhe 2, g = 9.81',
    ],
    sought: ['P(genau 2 Gewinne)', 'Position des Mülleimers', 'v₀'],
    approach: {
      question: 'Wie berechnest du P(genau 2 Gewinne)?',
      options: [
        {
          text: 'Laplace: günstige / mögliche Fälle, beide mit Kombinationen gezählt: C(4, 2)·C(6, 1) / C(10, 3)',
          correct: true,
          feedback:
            'Genau. Jede 3er-Auswahl ist gleich wahrscheinlich, also gilt Laplace. Gezählt wird ohne Reihenfolge: welche 2 der 4 Gewinne und welche 1 der 6 Nieten.',
        },
        {
          text: 'Pfad im Baum: 4/10 · 3/9 · 6/8',
          feedback:
            'Das ist nur EIN Pfad (Gewinn, Gewinn, Niete) = 0.1. Die Niete kann aber an 3 Stellen kommen – es gibt C(3, 2) = 3 solche Pfade: 3·0.1 = 0.3.',
        },
        {
          text: 'Binomialverteilung mit n = 3 und p = 0.4',
          feedback:
            'Die Binomialverteilung setzt gleichbleibendes p voraus (mit Zurücklegen). Ohne Zurücklegen ändert sich p nach jedem Zug – sie gäbe 0.288 statt 0.3.',
        },
      ],
    },
    theory:
      'Laplace: Sind alle Ergebnisse gleich wahrscheinlich, ist P(E) = |E| / |Ω|. Für eine Auswahl ohne Reihenfolge und ohne Zurücklegen zählt der Binomialkoeffizient ' +
      'C(n, k) = n! / (k!·(n − k)!). Günstige Fälle als Produkt: Auswahl aus den Gewinnen mal Auswahl aus den Nieten (Produktregel). ' +
      'Für den Wurf bei 45° auf gleicher Höhe gilt R = v₀² / g.',
    steps: [
      {
        why: 'Für Laplace brauchst du zuerst, wie viele gleich wahrscheinliche Ergebnisse es gibt: alle 3er-Auswahlen aus 10 Losen.',
        formula: '|Ω| = C(10, 3) = 10! / (3!·7!)',
        values: { head: ['Grösse', 'Wert'], rows: [['n (Lose)', '10'], ['k (gezogen)', '3'], ['Reihenfolge', 'egal'], ['Zurücklegen', 'nein']] },
        prompt: 'mögliche Fälle |Ω| =',
        answer: LOTTERY_POSSIBLE,
        hint: 'C(10, 3) = (10·9·8) / (3·2·1).',
        solution: `C(10, 3) = 720 / 6 = ${LOTTERY_POSSIBLE}`,
      },
      {
        why: 'Günstig ist jede Auswahl mit genau 2 Gewinnen – dazu muss das dritte Los eine Niete sein.',
        formula: '|E| = C(4, 2)·C(6, 1)',
        values: { head: ['Teil', 'Anzahl', 'gezogen'], rows: [['Gewinne', '4', '2'], ['Nieten', '6', '1']] },
        prompt: 'günstige Fälle |E| =',
        answer: LOTTERY_FAVOURABLE,
        hint: 'C(4, 2) = 6 Möglichkeiten für die Gewinne, C(6, 1) = 6 für die Niete; Produktregel.',
        solution: `C(4, 2)·C(6, 1) = 6·6 = ${LOTTERY_FAVOURABLE}`,
      },
      {
        why: 'Jetzt die Laplace-Wahrscheinlichkeit: Anteil der günstigen an allen Fällen.',
        formula: 'P(E) = |E| / |Ω|',
        values: { head: ['Grösse', 'Wert'], rows: [['|E|', `${LOTTERY_FAVOURABLE} (aus Schritt 2)`], ['|Ω|', `${LOTTERY_POSSIBLE} (aus Schritt 1)`]] },
        key: true,
        prompt: 'P(genau 2 Gewinne) =',
        answer: LOTTERY_P,
        tolerance: 0.001,
        hint: '36 / 120 kürzen.',
        solution: `P = ${LOTTERY_FAVOURABLE} / ${LOTTERY_POSSIBLE} = ${LOTTERY_P}  (30 %)`,
      },
      {
        why: 'Der Mülleimer steht auf der Leiste bei deiner Wahrscheinlichkeit.',
        formula: 'x = 2 + 20·P',
        values: { head: ['Grösse', 'Wert'], rows: [['P', `${LOTTERY_P} (aus Schritt 3)`]] },
        kind: 'physics',
        prompt: 'x-Position des Mülleimers =',
        answer: LOTTERY_X,
        hint: '20·0.3 = 6.',
        visual: { kind: 'point', x: LOTTERY_X, y: 2, label: `K(${LOTTERY_X} | 2)` },
        solution: `x = 2 + 6 = ${LOTTERY_X}  →  K(${LOTTERY_X} | 2)`,
      },
      {
        why: 'Start und Mülleimer liegen gleich hoch, der Winkel ist 45°: dann hängt die Weite nur noch von v₀ ab.',
        formula: 'R = v₀²·sin(2α) / g = v₀² / g  →  v₀ = √(g·R)',
        values: { head: ['Grösse', 'Wert'], rows: [['R = x_K − x_A', `${LOTTERY_X} − 2 = ${LOTTERY_X - 2}`], ['α', '45°'], ['g', '9.81']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: LOTTERY_V0,
        tolerance: 0.03,
        hint: 'v₀ = √(9.81·6).',
        visual: { kind: 'parabola', ...coeffs(LOTTERY_F), from: 2, to: LOTTERY_X, label: 'f(x) = 2 + (x − 2) − (x − 2)²/6' },
        solution: `v₀ = √(58.86) ≈ ${LOTTERY_V0.toFixed(2)}`,
      },
    ],
    expected: { angle: 45, speed: LOTTERY_V0, f: LOTTERY_F },
  },

  Glücksrad: {
    skills: ['Wahrscheinlichkeit & Verteilungen', 'Scheitelpunkt', 'Wurfparabel (α, v₀)'],
    given: [
      'Auszahlung X: 2 CHF (p = 3/5), 7 CHF (p = 1/5), 12 CHF (p = 1/5)',
      'Einsatz 6 CHF pro Drehung',
      'Start O(0 | 0), Scheitel der Bahn in Z(E(X) | σ), g = 9.81',
    ],
    sought: ['E(X), Var(X) und σ', 'Ist das Spiel fair?', 'α und v₀'],
    approach: {
      question: 'Wie berechnest du den Erwartungswert der Auszahlung?',
      options: [
        {
          text: 'E(X) = Σ xᵢ·P(X = xᵢ): jede Auszahlung mit ihrer Wahrscheinlichkeit gewichten',
          correct: true,
          feedback: 'Genau. Der Erwartungswert ist ein gewichteter Mittelwert – der Durchschnitt der Auszahlung auf lange Sicht.',
        },
        {
          text: 'Mittelwert der drei Beträge: (2 + 7 + 12) / 3',
          feedback: 'Das wäre richtig, wenn alle drei Beträge gleich wahrscheinlich wären. Die 2 CHF liegen aber auf 3 von 5 Feldern.',
        },
        {
          text: 'Den häufigsten Betrag nehmen: 2 CHF',
          feedback: 'Das ist der Modus. Der Erwartungswert berücksichtigt auch die seltenen grossen Gewinne.',
        },
      ],
    },
    theory:
      'E(X) = Σ xᵢ·pᵢ ist der langfristige Durchschnitt. Die Varianz misst die Streuung um E(X): Var(X) = Σ (xᵢ − μ)²·pᵢ = E(X²) − E(X)² (Verschiebungssatz), ' +
      'σ = √Var(X) hat dieselbe Einheit wie X. Ein Spiel ist fair, wenn der erwartete Gewinn E(X) − Einsatz = 0 ist. ' +
      'Für den Wurf: Scheitelpunktform f(x) = a·(x − xs)² + ys, dann α = arctan f′(0) und v₀ = √(g / (−2a))·√(1 + f′(0)²).',
    steps: [
      {
        why: 'Die x-Koordinate der Zielscheibe ist der Erwartungswert der Auszahlung.',
        formula: 'E(X) = Σ xᵢ·pᵢ',
        values: { head: ['xᵢ (CHF)', 'pᵢ', 'xᵢ·pᵢ'], rows: [['2', '0.6', '?'], ['7', '0.2', '?'], ['12', '0.2', '?']] },
        key: true,
        prompt: 'E(X) =',
        answer: WHEEL_E,
        hint: '2·0.6 + 7·0.2 + 12·0.2',
        solution: 'E(X) = 1.2 + 1.4 + 2.4 = 5 CHF',
      },
      {
        why: 'Für die Streuung brauchst du die Varianz. Mit dem Verschiebungssatz rechnest du zuerst E(X²).',
        formula: 'Var(X) = E(X²) − E(X)²,  E(X²) = Σ xᵢ²·pᵢ',
        values: { head: ['xᵢ²', 'pᵢ', 'xᵢ²·pᵢ'], rows: [['4', '0.6', '2.4'], ['49', '0.2', '9.8'], ['144', '0.2', '28.8']] },
        prompt: 'Var(X) =',
        answer: WHEEL_SD * WHEEL_SD,
        hint: 'E(X²) = 2.4 + 9.8 + 28.8 = 41; davon E(X)² = 25 abziehen.',
        solution: 'E(X²) = 41  →  Var(X) = 41 − 25 = 16',
      },
      {
        why: 'Die y-Koordinate der Zielscheibe ist die Standardabweichung – sie hat wieder die Einheit CHF.',
        formula: 'σ = √Var(X)',
        values: { head: ['Grösse', 'Wert'], rows: [['Var(X)', '16 (aus Schritt 2)']] },
        key: true,
        prompt: 'σ =',
        answer: WHEEL_SD,
        hint: 'Wurzel aus 16.',
        visual: { kind: 'point', x: WHEEL_E, y: WHEEL_SD, label: 'Z(5 | 4)' },
        solution: 'σ = 4 CHF  →  Z(E | σ) = Z(5 | 4)',
      },
      {
        why: 'Fair ist ein Spiel, wenn du auf lange Sicht weder gewinnst noch verlierst.',
        formula: 'E(Gewinn) = E(X) − Einsatz',
        values: { head: ['Grösse', 'Wert'], rows: [['E(X)', '5 (aus Schritt 1)'], ['Einsatz', '6']] },
        prompt: 'erwarteter Gewinn pro Drehung =',
        answer: WHEEL_E - 6,
        hint: 'Auszahlung minus Einsatz.',
        solution: 'E(Gewinn) = 5 − 6 = −1 CHF < 0  →  nicht fair, die Bank gewinnt pro Drehung im Mittel 1 CHF',
      },
      {
        why: 'Die Bahn hat ihren Scheitel in Z und geht durch den Ursprung: in der Scheitelpunktform fehlt nur noch a.',
        formula: 'f(x) = a·(x − 5)² + 4,  f(0) = 0',
        values: { head: ['Punkt', 'x', 'y'], rows: [['O (Start)', '0', '0'], ['Z (Scheitel, aus Schritt 1 und 3)', '5', '4']] },
        kind: 'physics',
        prompt: 'a =',
        answer: WHEEL_A,
        tolerance: 0.002,
        hint: '0 = a·25 + 4.',
        visual: { kind: 'parabola', ...coeffs(fromVertex(WHEEL_A, WHEEL_E, WHEEL_SD)), from: 0, to: 2 * WHEEL_E, label: 'f(x) = −0.16(x − 5)² + 4' },
        solution: 'a = −4/25 = −0.16',
      },
      {
        why: 'Der Abwurfwinkel ist die Steigung der Bahn im Ursprung.',
        formula: 'f′(x) = 2a·(x − 5),  α = arctan f′(0)',
        values: { head: ['Grösse', 'Wert'], rows: [['a', '−0.16 (aus Schritt 5)'], ['x_O', '0']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: deg(WHEEL_SLOPE),
        tolerance: 0.06,
        hint: 'f′(0) = 2·(−0.16)·(−5) = 1.6, dann tan⁻¹.',
        visual: { kind: 'angle', x: 0, y: 0, degrees: deg(WHEEL_SLOPE), label: `α ≈ ${deg(WHEEL_SLOPE).toFixed(2)}°` },
        solution: `f′(0) = 1.6  →  α = arctan(1.6) ≈ ${deg(WHEEL_SLOPE).toFixed(2)}°`,
      },
      {
        why: 'Zum Schluss die Wurfgeschwindigkeit, die genau diese Krümmung ergibt.',
        formula: 'vx = √(g / (−2a)),  v₀ = vx·√(1 + f′(0)²)',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['a', '−0.16 (aus Schritt 5)'], ["f′(0)", '1.6 (aus Schritt 6)']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: WHEEL_V0,
        tolerance: 0.04,
        hint: 'vx = √(9.81 / 0.32) ≈ 5.54 und √(1 + 2.56) ≈ 1.887.',
        solution: `vx ≈ ${WHEEL_VX.toFixed(2)}  →  v₀ ≈ ${WHEEL_V0.toFixed(2)}`,
      },
    ],
    expected: { angle: deg(WHEEL_SLOPE), speed: WHEEL_V0, f: fromVertex(WHEEL_A, WHEEL_E, WHEEL_SD) },
  },

  'Bayes: Alarm im Prüfgerät': {
    skills: ['Wahrscheinlichkeit & Verteilungen', 'Steigung & Geradengleichung'],
    given: [
      'P(D) = 0.1  (Teil defekt)',
      'P(A | D) = 0.9  (Alarm bei defektem Teil),  P(A | D̄) = 0.15  (Fehlalarm)',
      `Papierflieger ohne Schwerkraft ab O(0 | 0), Ziel B(${SCANNER_SCALE}·P(A) | ${SCANNER_SCALE}·P(D ∩ A))`,
    ],
    sought: ['P(D ∩ A) und P(A)', 'P(D | A)', 'Abwurfwinkel α'],
    approach: {
      question: 'Das Gerät meldet Alarm. Wie wahrscheinlich ist das Teil defekt?',
      options: [
        {
          text: 'Satz von Bayes: P(D | A) = P(D ∩ A) / P(A), mit P(A) aus der totalen Wahrscheinlichkeit (alle Pfade mit Alarm)',
          correct: true,
          feedback: 'Genau. Unter allen Alarmen zählt nur der Anteil, der von defekten Teilen kommt – auch die vielen Fehlalarme gehören zu P(A).',
        },
        {
          text: 'P(D | A) = P(A | D) = 0.9',
          feedback:
            'Das ist die häufigste Verwechslung. P(A | D) sagt, wie oft ein defektes Teil Alarm auslöst – nicht, wie oft ein Alarm ein defektes Teil bedeutet.',
        },
        {
          text: 'P(D | A) = P(D) = 0.1, der Alarm ändert nichts',
          feedback: 'Der Alarm ist eine Information: defekte Teile lösen ihn viel öfter aus als gute. Die Wahrscheinlichkeit steigt also über 0.1.',
        },
      ],
    },
    theory:
      'Pfadregel: Wahrscheinlichkeiten entlang eines Pfades multiplizieren, P(D ∩ A) = P(D)·P(A | D). Totale Wahrscheinlichkeit: alle Pfade zum Ereignis addieren, ' +
      'P(A) = P(D)·P(A | D) + P(D̄)·P(A | D̄). Bayes: P(D | A) = P(D ∩ A) / P(A). ' +
      'Die Gerade von O nach B(P(A) | P(D ∩ A)) (mal 20) hat die Steigung P(D ∩ A) / P(A) – eine bedingte Wahrscheinlichkeit ist ein Verhältnis, genau wie eine Steigung.',
    steps: [
      {
        why: 'Der Alarm kommt auf zwei Pfaden zustande. Zuerst der Pfad "defekt und Alarm" – er ist der Zähler im Satz von Bayes.',
        formula: 'P(D ∩ A) = P(D)·P(A | D)',
        values: { head: ['Grösse', 'Wert'], rows: [['P(D)', '0.1'], ['P(A | D)', '0.9']] },
        prompt: 'P(D ∩ A) =',
        answer: SCANNER_BOTH,
        tolerance: 0.001,
        hint: 'Pfadregel: entlang des Pfades multiplizieren.',
        solution: 'P(D ∩ A) = 0.1·0.9 = 0.09',
      },
      {
        why: 'Der zweite Pfad zum Alarm: einwandfreies Teil, trotzdem Alarm (Fehlalarm).',
        formula: 'P(D̄ ∩ A) = P(D̄)·P(A | D̄)',
        values: { head: ['Grösse', 'Wert'], rows: [['P(D̄) = 1 − P(D)', '0.9'], ['P(A | D̄)', '0.15']] },
        prompt: 'P(D̄ ∩ A) =',
        answer: (1 - 0.1) * 0.15,
        tolerance: 0.001,
        hint: '0.9·0.15',
        solution: 'P(D̄ ∩ A) = 0.9·0.15 = 0.135',
      },
      {
        why: 'Alle Alarme zusammen: die Summe beider Pfade. Das ist der Nenner im Satz von Bayes und die x-Koordinate des Ziels (mal 20).',
        formula: 'P(A) = P(D ∩ A) + P(D̄ ∩ A)',
        values: { head: ['Pfad', 'Wahrscheinlichkeit'], rows: [['D ∩ A (Schritt 1)', '0.09'], ['D̄ ∩ A (Schritt 2)', '0.135']] },
        key: true,
        prompt: 'P(A) =',
        answer: SCANNER_ALARM,
        tolerance: 0.001,
        hint: 'Satz der totalen Wahrscheinlichkeit: addieren.',
        visual: { kind: 'point', x: SCANNER_SCALE * SCANNER_ALARM, y: SCANNER_SCALE * SCANNER_BOTH, label: 'B(4.5 | 1.8)' },
        solution: `P(A) = 0.225  →  B(20·0.225 | 20·0.09) = B(${SCANNER_SCALE * SCANNER_ALARM} | ${SCANNER_SCALE * SCANNER_BOTH})`,
      },
      {
        why: 'Jetzt die eigentliche Frage: Welcher Anteil aller Alarme stammt von defekten Teilen?',
        formula: 'P(D | A) = P(D ∩ A) / P(A)',
        values: { head: ['Grösse', 'Wert'], rows: [['P(D ∩ A)', '0.09 (aus Schritt 1)'], ['P(A)', '0.225 (aus Schritt 3)']] },
        key: true,
        prompt: 'P(D | A) =',
        answer: SCANNER_POSTERIOR,
        tolerance: 0.002,
        hint: '0.09 / 0.225',
        visual: { kind: 'line', m: SCANNER_POSTERIOR, b: 0, from: 0, to: SCANNER_SCALE * SCANNER_ALARM, label: 'Steigung = P(D | A)' },
        solution: 'P(D | A) = 0.4: nur 40 % der Alarme betreffen wirklich defekte Teile – die vielen guten Teile erzeugen viele Fehlalarme.',
      },
      {
        why: 'Der Flieger fliegt geradlinig von O nach B. Seine Steigung ist Δy / Δx = P(D ∩ A) / P(A) = P(D | A).',
        formula: 'α = arctan(m),  m = P(D | A)',
        values: { head: ['Grösse', 'Wert'], rows: [['m', '0.4 (aus Schritt 4)']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: deg(SCANNER_POSTERIOR),
        tolerance: 0.06,
        hint: 'Taschenrechner auf DEG, dann tan⁻¹(0.4).',
        visual: { kind: 'angle', x: 0, y: 0, degrees: deg(SCANNER_POSTERIOR), label: `α ≈ ${deg(SCANNER_POSTERIOR).toFixed(2)}°` },
        solution: `α = arctan(0.4) ≈ ${deg(SCANNER_POSTERIOR).toFixed(2)}°`,
      },
    ],
    expected: { angle: deg(SCANNER_POSTERIOR), f: [0, SCANNER_POSTERIOR, 0] },
  },

  'Zehn Freiwürfe': {
    skills: ['Wahrscheinlichkeit & Verteilungen', 'Kombinatorik', 'Wurfparabel (α, v₀)'],
    given: [
      'n = 10 unabhängige Freiwürfe, Trefferwahrscheinlichkeit p = 0.7',
      `Histogramm an der Wand: Nadel bei (k | ${BAR_SCALE}·P(X = k)), die Nadel bei k = 8 fehlt`,
      'Start O(0 | 0), α = 45°, g = 9.81',
    ],
    sought: ['P(X = 8) und die Höhe der Zielscheibe', 'P(X ≥ 8) und E(X)', 'v₀'],
    approach: {
      question: 'Wie gross ist P(genau 8 Treffer)?',
      options: [
        {
          text: 'Binomialverteilung: P(X = 8) = C(10, 8)·0.7⁸·0.3²',
          correct: true,
          feedback: 'Genau. n unabhängige Versuche mit gleichem p: jede Reihenfolge mit 8 Treffern hat 0.7⁸·0.3², und es gibt C(10, 8) solche Reihenfolgen.',
        },
        {
          text: 'P(X = 8) = 0.7⁸',
          feedback: 'Das ist "die ersten 8 treffen" – ohne die 2 Fehlwürfe (0.3²) und ohne die vielen möglichen Reihenfolgen C(10, 8).',
        },
        {
          text: 'Laplace: 8 / 10',
          feedback: 'Die 11 möglichen Trefferzahlen 0…10 sind nicht gleich wahrscheinlich – Laplace gilt hier nicht.',
        },
      ],
    },
    theory:
      'Bernoulli-Kette: n unabhängige Versuche mit Erfolgswahrscheinlichkeit p. Die Anzahl Erfolge X ~ B(n, p) hat P(X = k) = C(n, k)·pᵏ·(1 − p)ⁿ⁻ᵏ, ' +
      'E(X) = n·p und σ = √(n·p·(1 − p)). "Mindestens k" ist eine Summe von Balken: P(X ≥ k) = P(k) + … + P(n) = 1 − P(X ≤ k − 1). ' +
      'Für den Wurf bei 45° aus dem Ursprung: f(x) = x − (g / v₀²)·x².',
    steps: [
      {
        why: 'Zuerst zählst du, auf wie viele Arten 8 Treffer unter 10 Würfen verteilt sein können.',
        formula: 'C(10, 8) = 10! / (8!·2!)',
        values: { head: ['Grösse', 'Wert'], rows: [['n', '10'], ['k', '8']] },
        prompt: 'C(10, 8) =',
        answer: 45,
        hint: 'C(10, 8) = C(10, 2) = (10·9) / 2.',
        solution: 'C(10, 8) = 45',
      },
      {
        why: 'Jede dieser Reihenfolgen hat dieselbe Wahrscheinlichkeit 0.7⁸·0.3². Das gibt die Höhe des fehlenden Balkens.',
        formula: 'P(X = 8) = C(10, 8)·p⁸·(1 − p)²',
        values: { head: ['Grösse', 'Wert'], rows: [['C(10, 8)', '45 (aus Schritt 1)'], ['p', '0.7'], ['1 − p', '0.3']] },
        key: true,
        prompt: 'P(X = 8) =',
        answer: FREE_THROWS_P,
        tolerance: 0.0015,
        hint: '0.7⁸ ≈ 0.05765, 0.3² = 0.09.',
        solution: `P(X = 8) = 45·0.05765·0.09 ≈ ${FREE_THROWS_P.toFixed(4)}`,
      },
      {
        why: 'Die Zielscheibe sitzt auf der Spitze des fehlenden Balkens.',
        formula: `y = ${BAR_SCALE}·P(X = 8)`,
        values: { head: ['Grösse', 'Wert'], rows: [['P(X = 8)', `${FREE_THROWS_P.toFixed(4)} (aus Schritt 2)`]] },
        kind: 'physics',
        prompt: 'Höhe der Zielscheibe y =',
        answer: FREE_THROWS_Y,
        tolerance: 0.02,
        hint: `${BAR_SCALE}·${FREE_THROWS_P.toFixed(4)}`,
        visual: { kind: 'point', x: FREE_THROWS.k, y: FREE_THROWS_Y, label: `(8 | ${FREE_THROWS_Y.toFixed(2)})` },
        solution: `y ≈ ${FREE_THROWS_Y.toFixed(3)}`,
      },
      {
        why: 'Prüfungsklassiker: "mindestens 8 Treffer" – die Balken 8, 9 und 10 zusammen.',
        formula: 'P(X ≥ 8) = P(X = 8) + P(X = 9) + P(X = 10)',
        values: { head: ['k', 'P(X = k)'], rows: [['8', FREE_THROWS_P.toFixed(4)], ['9', '10·0.7⁹·0.3 ≈ 0.1211'], ['10', '0.7¹⁰ ≈ 0.0282']] },
        key: true,
        prompt: 'P(X ≥ 8) =',
        answer: FREE_THROWS_AT_LEAST,
        tolerance: 0.0015,
        hint: 'Die drei Balken addieren.',
        solution: `P(X ≥ 8) ≈ ${FREE_THROWS_AT_LEAST.toFixed(4)}  (= 1 − P(X ≤ 7))`,
      },
      {
        why: 'Wo liegt die Mitte der Verteilung? Der Erwartungswert – hier zugleich der höchste Balken des Histogramms.',
        formula: 'E(X) = n·p',
        values: { head: ['Grösse', 'Wert'], rows: [['n', '10'], ['p', '0.7']] },
        prompt: 'E(X) =',
        answer: 7,
        hint: 'Im Mittel trifft man 70 % von 10 Würfen.',
        solution: 'E(X) = 7  (σ = √(10·0.7·0.3) = √2.1 ≈ 1.45)',
      },
      {
        why: 'Bei 45° ist die Startsteigung 1; die Bahn f(x) = x − (g / v₀²)·x² muss durch die Zielscheibe gehen.',
        formula: 'f(8) = 8 − (g / v₀²)·64 = y  →  v₀ = √(64g / (8 − y))',
        values: { head: ['Grösse', 'Wert'], rows: [['y', `${FREE_THROWS_Y.toFixed(3)} (aus Schritt 3)`], ['g', '9.81']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: FREE_THROWS_V0,
        tolerance: 0.05,
        hint: `8 − ${FREE_THROWS_Y.toFixed(3)} = ${(8 - FREE_THROWS_Y).toFixed(3)}; v₀² = 64·9.81 / ${(8 - FREE_THROWS_Y).toFixed(3)}.`,
        visual: { kind: 'parabola', ...coeffs(FREE_THROWS_F), from: 0, to: FREE_THROWS.k, label: 'f(x) = x − (g / v₀²)·x²' },
        solution: `v₀² ≈ ${(FREE_THROWS_V0 ** 2).toFixed(1)}  →  v₀ ≈ ${FREE_THROWS_V0.toFixed(2)}`,
      },
    ],
    expected: { angle: 45, speed: FREE_THROWS_V0, f: FREE_THROWS_F },
  },

  'Windböe: Landezone': {
    skills: ['Wahrscheinlichkeit & Verteilungen', 'Wurfparabel (α, v₀)'],
    given: [
      `Waagrechter Wurf aus A(${GUST.x0} | ${GUST.h}), g = 9.81`,
      `Ziel ohne Wind: x = ${GUST.aim};  Landezone ${GUST.zone.from} ≤ x ≤ ${GUST.zone.to}`,
      `Wind W ~ N(μ = ${GUST.wind.mean}, σ = ${GUST.wind.sd}) als waagrechte Beschleunigung;  X = ${GUST.aim} + ½·W·T²`,
    ],
    sought: ['Fallzeit T und v₀', 'μ und σ des Landepunkts X', 'P(Landung in der Zone)', 'Weite der weitesten 2.5 %'],
    approach: {
      question: 'Wie berechnest du die Wahrscheinlichkeit, in der Zone zu landen?',
      options: [
        {
          text: 'X ist normalverteilt: μ_X und σ_X aus X = 14 + ½·W·T² bestimmen, die Zonengrenzen standardisieren, P = Φ(z₂) − Φ(z₁)',
          correct: true,
          feedback:
            'Genau. Eine lineare Funktion einer normalverteilten Grösse ist wieder normalverteilt; Erwartungswert und σ werden mit transformiert.',
        },
        {
          text: 'Mit den Werten des Windes standardisieren: z = (x − 0.6) / 3',
          feedback: 'Die Zonengrenzen sind Landepunkte, nicht Windstärken. Zuerst musst du μ und σ des Landepunkts X bestimmen.',
        },
        {
          text: 'Laplace: Zonenbreite durch die Breite des Raums',
          feedback: 'Die Landepunkte sind nicht gleichverteilt – sie häufen sich um μ_X (Glockenkurve).',
        },
      ],
    },
    theory:
      'Der Wind wirkt nur waagrecht, also hängt die Fallzeit T nicht von ihm ab. Mit konstanter Beschleunigung W gilt x(T) = x₀ + v₀·T + ½·W·T²: ' +
      'X = a + b·W mit b = ½·T². Für X = a + b·W gilt E(X) = a + b·μ_W und σ_X = |b|·σ_W, und X ist wieder normalverteilt. ' +
      'Standardisieren: z = (x − μ) / σ, P(x₁ ≤ X ≤ x₂) = Φ(z₂) − Φ(z₁). Quantil: x = μ + z·σ mit Φ(z) = 0.975 → z = 1.96.',
    steps: [
      {
        why: 'Die Fallzeit bestimmt, wie weit die Kugel kommt und wie lange der Wind sie schiebt.',
        formula: 'h = ½·g·T²  →  T = √(2h / g)',
        values: { head: ['Grösse', 'Wert'], rows: [['h', String(GUST.h)], ['g', '9.81']] },
        kind: 'physics',
        prompt: 'Fallzeit T in s =',
        answer: GUST_T,
        hint: '2·4.905 / 9.81 = 1.',
        solution: 'T = √(9.81 / 9.81) = 1 s',
      },
      {
        why: 'Ohne Wind fliegt die Kugel waagrecht mit konstanter Geschwindigkeit v₀ – in T Sekunden von x = 2 bis x = 14.',
        formula: 'x_L = x₀ + v₀·T  →  v₀ = (x_L − x₀) / T',
        values: { head: ['Grösse', 'Wert'], rows: [['x₀', String(GUST.x0)], ['x_L (Ziel ohne Wind)', String(GUST.aim)], ['T', '1 (aus Schritt 1)']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: GUST_V0,
        hint: '(14 − 2) / 1',
        visual: { kind: 'parabola', ...coeffs(GUST_F), from: GUST.x0, to: GUST.aim, label: 'Bahn ohne Wind' },
        solution: 'v₀ = 12  (Bahn ohne Wind: f(x) = 4.905 − (9.81 / 288)·(x − 2)²)',
      },
      {
        why: 'Im Mittel bläst ein leichter Rückenwind. Er verschiebt den mittleren Landepunkt.',
        formula: 'μ_X = 14 + ½·μ_W·T²',
        values: { head: ['Grösse', 'Wert'], rows: [['μ_W', String(GUST.wind.mean)], ['T', '1 (aus Schritt 1)']] },
        prompt: 'μ_X =',
        answer: GUST_MEAN,
        hint: '½·0.6 = 0.3',
        visual: { kind: 'point', x: GUST_MEAN, y: 0, label: 'μ = 14.3' },
        solution: 'μ_X = 14 + 0.3 = 14.3',
      },
      {
        why: 'Die Streuung des Windes überträgt sich mit dem Faktor ½·T² auf den Landepunkt.',
        formula: 'σ_X = ½·σ_W·T²',
        values: { head: ['Grösse', 'Wert'], rows: [['σ_W', String(GUST.wind.sd)], ['T', '1 (aus Schritt 1)']] },
        prompt: 'σ_X =',
        answer: GUST_SD,
        hint: '½·3',
        solution: 'σ_X = 1.5  →  X ~ N(14.3, 1.5)',
      },
      {
        why: 'Um die Tabelle von Φ zu benutzen, rechnest du die linke Zonengrenze in Standardabweichungen um.',
        formula: 'z₁ = (x₁ − μ_X) / σ_X',
        values: { head: ['Grösse', 'Wert'], rows: [['x₁', String(GUST.zone.from)], ['μ_X', '14.3 (aus Schritt 3)'], ['σ_X', '1.5 (aus Schritt 4)']] },
        prompt: 'z₁ =',
        answer: GUST_Z1,
        hint: '(12.2 − 14.3) / 1.5',
        solution: 'z₁ = −2.1 / 1.5 = −1.4',
      },
      {
        why: 'Dasselbe für die rechte Zonengrenze.',
        formula: 'z₂ = (x₂ − μ_X) / σ_X',
        values: { head: ['Grösse', 'Wert'], rows: [['x₂', String(GUST.zone.to)], ['μ_X', '14.3 (aus Schritt 3)'], ['σ_X', '1.5 (aus Schritt 4)']] },
        prompt: 'z₂ =',
        answer: GUST_Z2,
        hint: '(15.8 − 14.3) / 1.5',
        solution: 'z₂ = 1.5 / 1.5 = 1',
      },
      {
        why: 'Die Wahrscheinlichkeit für die Zone ist die Fläche unter der Glockenkurve zwischen z₁ und z₂.',
        formula: 'P(x₁ ≤ X ≤ x₂) = Φ(z₂) − Φ(z₁),  Φ(−z) = 1 − Φ(z)',
        values: { head: ['z', 'Φ(z) aus der Tabelle'], rows: [['1', '0.8413'], ['1.4', '0.9192']] },
        key: true,
        prompt: 'P(Landung in der Zone) =',
        answer: GUST_P,
        tolerance: 0.002,
        hint: 'Φ(−1.4) = 1 − 0.9192 = 0.0808.',
        solution: `P = 0.8413 − 0.0808 ≈ ${GUST_P.toFixed(4)}: etwa 3 von 4 Würfen landen in der Zone – auch mit dem richtigen v₀.`,
      },
      {
        why: 'Wie weit fliegen die weitesten Würfe? Gesucht ist der Punkt, den nur 2.5 % überschreiten: das 97.5 %-Quantil.',
        formula: 'x = μ_X + z·σ_X  mit  Φ(z) = 0.975  →  z = 1.96',
        values: { head: ['Grösse', 'Wert'], rows: [['μ_X', '14.3 (aus Schritt 3)'], ['σ_X', '1.5 (aus Schritt 4)'], ['z', '1.96']] },
        key: true,
        prompt: 'Weite der weitesten 2.5 %: x =',
        answer: GUST_Q975,
        tolerance: 0.02,
        hint: '14.3 + 1.96·1.5',
        visual: { kind: 'point', x: GUST_Q975, y: 0, label: '97.5 %' },
        solution: `x = 14.3 + 2.94 ≈ ${GUST_Q975.toFixed(2)}`,
      },
    ],
    expected: { angle: 0, speed: GUST_V0, f: GUST_F },
  },
};
