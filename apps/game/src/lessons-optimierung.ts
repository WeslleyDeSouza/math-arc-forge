import type { Lesson } from './lessons';

/**
 * Lessons of the "Optimierung" levels (levels-optimierung.ts), by level title.
 * Every lesson follows the exam recipe for Extremwertaufgaben:
 *   Zielfunktion aufstellen → Ableitung = 0 → mit f″ (oder Vorzeichenwechsel) prüfen → Ergebnis deuten,
 * and ends with the launch angle α (and v₀ when there is gravity).
 */

const G = 9.81;
const deg = (slope: number): number => (Math.atan(slope) * 180) / Math.PI;

const THROW_THEORY =
  'Für den Wurf gilt: die Bahn ist eine Parabel mit a = −g / (2·vx²); die Startsteigung f′(x₀) = tan α liefert den Winkel, ' +
  'und v₀ = vx·√(1 + f′(x₀)²).';
const GRADIENT_NOTE =
  'Dieselbe Aufgabe kann ein Computer auch numerisch lösen: Gradient Descent (bzw. Ascent beim Maximum) macht kleine Schritte ' +
  'in Richtung der Ableitung, bis sie praktisch 0 ist – und landet bei derselben Stelle.';

/** Spreads [a, b, c] into the fields of a parabola visual. */
function coeffs([a, b, c]: [number, number, number]): { a: number; b: number; c: number } {
  return { a, b, c };
}

/** Coefficients of f(x) = a·(x − xs)² + ys in normal form. */
function fromVertex(a: number, xs: number, ys: number): [number, number, number] {
  return [a, -2 * a * xs, a * xs * xs + ys];
}

/** Coefficients of f(x) = y0 + m·(x − x0) − k·(x − x0)² in normal form. */
function fromLaunch(x0: number, y0: number, m: number, k: number): [number, number, number] {
  return [-k, m + 2 * k * x0, y0 - m * x0 - k * x0 * x0];
}

// ── Gewinnmaximum ──
const PROFIT_A = -1 / 9;
const PROFIT_VX = Math.sqrt(G / (-2 * PROFIT_A));
const PROFIT_V0 = PROFIT_VX * (5 / 3);

// ── Plakat ──
const POSTER_A = -1 / 48;
const POSTER_VX = Math.sqrt(G / (-2 * POSTER_A));
const POSTER_V0 = POSTER_VX * 1.25;

// ── Maximale Wurfweite ──
const RANGE_V0 = 14; // locked in the level
const RANGE_X0 = 4;
const RANGE_RIM = 1.6; // bin standing on the floor
const RANGE_MAX = (RANGE_V0 * RANGE_V0) / G;
const RANGE_K = G / (RANGE_V0 * RANGE_V0); // g·(1 + 1²) / (2·v₀²) at 45°
const SIN70 = Math.sin((70 * Math.PI) / 180);
const TAN35 = Math.tan((35 * Math.PI) / 180);

// ── Sparsamster Wurf ──
const THRIFTY_K = 15 / 144;
const THRIFTY_V0 = Math.sqrt(24 * G);

export const OPTIMIERUNG_LESSONS: Record<string, Lesson> = {
  Gewinnmaximum: {
    skills: ['Optimierung', 'Ableitung & Tangente', 'Scheitelpunkt', 'Wurfparabel (α, v₀)'],
    given: [
      'Erlös E(x) = 1.6x, Kosten K(x) = 0.01x³ − 0.12x² + x + 2  (x in 100 Stück, Beträge in 1000 CHF)',
      'Start A(4 | 2), Mülleimer K(16 | 2), g = 9.81',
      'Die Flugbahn hat ihren Scheitel im Gewinnmaximum H',
    ],
    sought: ['Gewinnfunktion G(x) und ihr Maximum H', 'Flugbahn mit Scheitel H', 'α und v₀'],
    approach: {
      question: 'Wie findest du die Menge mit dem grössten Gewinn?',
      options: [
        {
          text: 'G(x) = E(x) − K(x) bilden, G′(x) = 0 setzen und mit G″ prüfen',
          correct: true,
          feedback: 'Genau. Am höchsten Punkt von G ist die Tangente waagrecht: G′ = 0. G″ < 0 bestätigt, dass es ein Maximum ist.',
        },
        {
          text: 'G(x) = 0 setzen',
          feedback: 'Das liefert die Gewinnschwelle bzw. -grenze – dort ist der Gewinn null, nicht maximal.',
        },
        {
          text: 'K′(x) = 0 setzen',
          feedback: 'K steigt hier überall (K′ > 0). Das Gewinnmaximum hängt von Erlös UND Kosten ab: G′ = E′ − K′ = 0.',
        },
      ],
    },
    theory:
      'Gewinn = Erlös − Kosten. Im Gewinnmaximum gilt G′(x) = 0, also Grenzerlös = Grenzkosten (E′ = K′); G″ < 0 zeigt, dass es ein Hochpunkt ist. ' +
      `${GRADIENT_NOTE} ${THROW_THEORY}`,
    steps: [
      {
        why: 'Die Zielscheibe klebt im Gewinnmaximum. Zuerst brauchst du die Stelle, an der die Gewinnkurve waagrecht verläuft.',
        formula: "G′(x) = −0.03x² + 0.24x + 0.6 = 0",
        values: { head: ['Funktion', 'Term'], rows: [['E(x)', '1.6x'], ['K(x)', '0.01x³ − 0.12x² + x + 2'], ['G(x) = E − K', '−0.01x³ + 0.12x² + 0.6x − 2']] },
        key: true,
        prompt: 'Stelle des Gewinnmaximums x* =',
        answer: 10,
        hint: 'Teile G′(x) = 0 durch −0.03: x² − 8x − 20 = 0. Nur die positive Lösung ergibt eine Menge.',
        visual: { kind: 'point', x: 10, y: 6, label: 'x* = 10' },
        solution: 'x² − 8x − 20 = (x − 10)(x + 2) = 0  →  x = 10  (x = −2 ist keine Menge)',
      },
      {
        why: 'G′ = 0 gilt auch bei Tiefpunkten. Mit der zweiten Ableitung prüfst du, ob hier wirklich ein Maximum liegt.',
        formula: 'G″(x) = −0.06x + 0.24',
        values: { head: ['Grösse', 'Wert'], rows: [['x*', '10 (aus Schritt 1)']] },
        prompt: 'G″(10) =',
        answer: -0.36,
        hint: 'Leite G′(x) = −0.03x² + 0.24x + 0.6 noch einmal ab und setze 10 ein.',
        solution: 'G″(10) = −0.6 + 0.24 = −0.36 < 0  →  Maximum',
      },
      {
        why: 'Für den Ort der Zielscheibe brauchst du auch die Höhe des Hochpunkts – den maximalen Gewinn.',
        formula: 'G(x) = −0.01x³ + 0.12x² + 0.6x − 2',
        values: { head: ['Grösse', 'Wert'], rows: [['x*', '10 (aus Schritt 1)']] },
        key: true,
        prompt: 'Maximaler Gewinn G(10) =',
        answer: 6,
        hint: 'Setze x = 10 in G(x) ein.',
        visual: { kind: 'point', x: 10, y: 6, label: 'H(10 | 6)' },
        solution: 'G(10) = −10 + 12 + 6 − 2 = 6  →  H(10 | 6): 1000 Stück, 6000 CHF Gewinn',
      },
      {
        why: 'Die Flugbahn soll ihren Scheitel genau in H haben. In der Scheitelpunktform fehlt dann nur noch die Öffnung a, die der Startpunkt liefert.',
        formula: 'f(x) = a·(x − 10)² + 6,  f(4) = 2',
        values: { head: ['Punkt', 'x', 'y'], rows: [['A (Startpunkt)', '4', '2'], ['H (Scheitel, aus Schritt 1 und 3)', '10', '6']] },
        prompt: 'a =',
        answer: PROFIT_A,
        tolerance: 0.002,
        hint: 'Setze A ein: 2 = a·(4 − 10)² + 6.',
        visual: { kind: 'parabola', ...coeffs(fromVertex(PROFIT_A, 10, 6)), from: 4, to: 16, label: 'f(x) = −(x − 10)²/9 + 6' },
        solution: '36a = −4  →  a = −1/9 ≈ −0.1111;  Symmetrie: f(16) = 2 – genau die Öffnung des Mülleimers',
      },
      {
        why: 'Der Abwurfwinkel ist die Steigung der Bahn im Startpunkt.',
        formula: 'f′(x) = 2a·(x − 10),  α = arctan f′(4)',
        values: { head: ['Grösse', 'Wert'], rows: [['a', '−1/9 (aus Schritt 4)'], ['x_A', '4']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: deg(4 / 3),
        tolerance: 0.06,
        hint: 'f′(4) = 2·(−1/9)·(−6) = 4/3, dann tan⁻¹.',
        visual: { kind: 'angle', x: 4, y: 2, degrees: deg(4 / 3), label: 'α ≈ 53.13°' },
        solution: 'f′(4) = 4/3  →  α = arctan(4/3) ≈ 53.13°',
      },
      {
        why: 'Jetzt fehlt nur noch, wie fest du werfen musst, damit die Kugel so stark gekrümmt fliegt.',
        formula: 'vx = √(g / (−2a)),  v₀ = vx·√(1 + f′(4)²)',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['a', '−1/9 (aus Schritt 4)'], ["f′(4)", '4/3 (aus Schritt 5)']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: PROFIT_V0,
        tolerance: 0.04,
        hint: 'vx = √(4.5·9.81) ≈ 6.64 und √(1 + 16/9) = 5/3.',
        solution: `vx ≈ ${PROFIT_VX.toFixed(2)}  →  v₀ = vx·5/3 ≈ ${PROFIT_V0.toFixed(2)}`,
      },
    ],
    expected: { angle: deg(4 / 3), speed: PROFIT_V0, f: fromVertex(PROFIT_A, 10, 6) },
  },

  Betriebsoptimum: {
    skills: ['Optimierung', 'Ableitung & Tangente', 'Steigung & Geradengleichung'],
    given: [
      'Kosten K(x) = 0.1x³ − 0.6x² + 1.5x + 3.2  (x in 1000 Stück, K in 1000 CHF)',
      'Stückkosten k(x) = K(x) / x',
      'Papierflieger ohne Schwerkraft, Start im Ursprung O(0 | 0)',
    ],
    sought: ['Betriebsoptimum x* (minimale Stückkosten)', 'Punkt B(x* | K(x*))', 'Abwurfwinkel α'],
    approach: {
      question: 'Wo liegt das Betriebsoptimum?',
      options: [
        {
          text: 'Stückkosten k(x) = K(x)/x bilden, k′(x) = 0 setzen und mit k″ prüfen',
          correct: true,
          feedback: 'Genau. Das Betriebsoptimum ist das Minimum der Stückkosten (Durchschnittskosten), nicht der Gesamtkosten.',
        },
        {
          text: 'K′(x) = 0 setzen',
          feedback: 'K′ = 0.3x² − 1.2x + 1.5 ist nie 0 – die Gesamtkosten steigen immer. Gesucht ist das Minimum von K(x)/x.',
        },
        {
          text: 'K″(x) = 0 setzen',
          feedback: 'Das ist die Wendestelle von K (Minimum der Grenzkosten, hier x = 2) – die Schwelle des Ertragsgesetzes, nicht das Betriebsoptimum.',
        },
      ],
    },
    theory:
      'k(x) = K(x)/x ist die Steigung der Geraden vom Ursprung zum Kurvenpunkt (x | K(x)). Die flachste solche Gerade berührt die Kostenkurve: ' +
      'im Betriebsoptimum sind Stückkosten und Grenzkosten gleich, k(x*) = K′(x*). ' +
      GRADIENT_NOTE,
    steps: [
      {
        why: 'Der Flieger soll mit möglichst flacher Steigung die Kostenkurve treffen – das ist die Stelle mit den tiefsten Stückkosten. Dazu leitest du k(x) ab.',
        formula: "k(x) = 0.1x² − 0.6x + 1.5 + 3.2/x,  k′(x) = 0.2x − 0.6 − 3.2/x² = 0",
        values: { head: ['Funktion', 'Term'], rows: [['K(x)', '0.1x³ − 0.6x² + 1.5x + 3.2'], ['k(x) = K(x)/x', '0.1x² − 0.6x + 1.5 + 3.2/x']] },
        key: true,
        prompt: 'Betriebsoptimum x* =',
        answer: 4,
        hint: 'Multipliziere k′(x) = 0 mit 5x²: x³ − 3x² − 16 = 0. Probiere ganzzahlige Teiler von 16.',
        visual: { kind: 'point', x: 4, y: 6, label: 'x* = 4' },
        solution: 'x³ − 3x² − 16 = 0  →  x = 4  (64 − 48 − 16 = 0)',
      },
      {
        why: 'Du musst sicher sein, dass hier die Stückkosten am kleinsten und nicht am grössten sind.',
        formula: 'k″(x) = 0.2 + 6.4/x³',
        values: { head: ['Grösse', 'Wert'], rows: [['x*', '4 (aus Schritt 1)']] },
        prompt: 'k″(4) =',
        answer: 0.3,
        hint: 'Ableitung von −3.2/x² ist +6.4/x³. Setze x = 4 ein.',
        solution: 'k″(4) = 0.2 + 6.4/64 = 0.3 > 0  →  Minimum',
      },
      {
        why: 'Die minimalen Stückkosten sind genau die Steigung der Geraden vom Ursprung zur Zielscheibe.',
        formula: 'k(x*) = 0.1x*² − 0.6x* + 1.5 + 3.2/x*',
        values: { head: ['Grösse', 'Wert'], rows: [['x*', '4 (aus Schritt 1)']] },
        key: true,
        prompt: 'minimale Stückkosten k(4) =',
        answer: 1.5,
        hint: 'Setze x = 4 in k(x) ein.',
        visual: { kind: 'line', m: 1.5, b: 0, from: 0, to: 6, label: 'y = 1.5x' },
        solution: 'k(4) = 1.6 − 2.4 + 1.5 + 0.8 = 1.5  (1500 CHF pro 1000 Stück)',
      },
      {
        why: 'Damit kennst du die Höhe der Zielscheibe auf der Kostenkurve.',
        formula: 'K(x*) = x*·k(x*)',
        values: { head: ['Grösse', 'Wert'], rows: [['x*', '4 (aus Schritt 1)'], ['k(x*)', '1.5 (aus Schritt 3)']] },
        prompt: 'K(4) =',
        answer: 6,
        hint: 'Entweder in K(x) einsetzen oder x*·k(x*) rechnen.',
        visual: { kind: 'point', x: 4, y: 6, label: 'B(4 | 6)' },
        solution: 'K(4) = 4·1.5 = 6  →  B(4 | 6);  Kontrolle: K′(4) = 4.8 − 4.8 + 1.5 = 1.5 = k(4)',
      },
      {
        why: 'Der Flieger fliegt geradlinig von O nach B; seine Steigung bestimmt den Abwurfwinkel.',
        formula: 'α = arctan(k(x*))',
        values: { head: ['Grösse', 'Wert'], rows: [['Steigung m = K(4)/4', '1.5 (aus Schritt 3)']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: deg(1.5),
        tolerance: 0.06,
        hint: 'Taschenrechner auf DEG, dann tan⁻¹(1.5).',
        visual: { kind: 'angle', x: 0, y: 0, degrees: deg(1.5), label: 'α ≈ 56.31°' },
        solution: 'α = arctan(1.5) ≈ 56.31°',
      },
    ],
    expected: { angle: deg(1.5), f: [0, 1.5, 0] },
  },

  'Grösstes Plakat unter dem Bogen': {
    skills: ['Optimierung', 'Scheitelpunkt', 'Gleichungssysteme', 'Wurfparabel (α, v₀)'],
    given: [
      'Bogen p(x) = 12 − (x − 20)² / 9',
      'Rechteck mit Unterkante auf y = 0, symmetrisch zu x = 20, obere Ecken auf dem Bogen',
      'Start P(2 | 2), g = 9.81',
    ],
    sought: ['Zielfunktion A(u) und ihr Maximum', 'Ecken des grössten Plakats', 'α und v₀ für die Bahn durch beide Ecken'],
    approach: {
      question: 'Wie gehst du bei dieser Extremwertaufgabe vor?',
      options: [
        {
          text: 'Fläche = Breite · Höhe; die Höhe über die Nebenbedingung (Ecke auf dem Bogen) durch u ausdrücken, dann A′(u) = 0',
          correct: true,
          feedback: 'Genau. Die Nebenbedingung macht aus zwei Unbekannten (Breite, Höhe) eine – erst dann kann man ableiten.',
        },
        {
          text: 'Das Plakat so hoch wie möglich machen: Höhe 12',
          feedback: 'Dann hat es die Breite 0 und die Fläche 0. Breiter heisst niedriger – genau diesen Kompromiss optimiert man.',
        },
        {
          text: 'Den Bogen p(x) ableiten und p′(x) = 0 setzen',
          feedback: 'Das liefert nur den Scheitel des Bogens. Optimiert wird aber die Fläche A(u), nicht die Höhe des Bogens.',
        },
      ],
    },
    theory:
      'Rezept für Extremwertaufgaben mit Nebenbedingung: 1. Zielfunktion (was soll maximal werden?), 2. Nebenbedingung nach einer Grösse auflösen und einsetzen, ' +
      `3. ableiten und 0 setzen, 4. mit der zweiten Ableitung prüfen. ${GRADIENT_NOTE} ${THROW_THEORY}`,
    steps: [
      {
        why: 'Die Zielscheiben kleben an den Ecken des grössten Plakats. Dafür brauchst du zuerst die Fläche als Funktion einer einzigen Variablen und deren Nullstelle der Ableitung.',
        formula: "A(u) = 2u·(12 − u²/9) = 24u − 2u³/9,  A′(u) = 24 − 2u²/3 = 0",
        values: { head: ['Grösse', 'Term'], rows: [['Breite', '2u'], ['Höhe = p(20 + u)', '12 − u²/9']] },
        key: true,
        prompt: 'optimale halbe Breite u =',
        answer: 6,
        hint: '2u²/3 = 24  →  u² = 36. Nur u > 0 ist sinnvoll.',
        visual: { kind: 'point', x: 26, y: 8, label: 'u = 6' },
        solution: 'u² = 36  →  u = 6  (Breite 12)',
      },
      {
        why: 'Prüfe, dass bei u = 6 wirklich die grösste und nicht die kleinste Fläche liegt.',
        formula: 'A″(u) = −4u/3',
        values: { head: ['Grösse', 'Wert'], rows: [['u', '6 (aus Schritt 1)']] },
        prompt: 'A″(6) =',
        answer: -8,
        hint: 'Leite A′(u) = 24 − 2u²/3 nochmals ab.',
        solution: 'A″(6) = −8 < 0  →  Maximum',
      },
      {
        why: 'Die Höhe des Plakats ist die y-Koordinate der beiden Zielscheiben.',
        formula: 'h = 12 − u²/9',
        values: { head: ['Grösse', 'Wert'], rows: [['u', '6 (aus Schritt 1)']] },
        key: true,
        prompt: 'Höhe des Plakats =',
        answer: 8,
        hint: '36 / 9 = 4.',
        visual: { kind: 'point', x: 14, y: 8, label: 'E₁(14 | 8)' },
        solution: 'h = 12 − 4 = 8  →  Ecken E₁(14 | 8), E₂(26 | 8), Fläche A = 12·8 = 96',
      },
      {
        why: 'Die Kugel soll durch beide Ecken fliegen. Weil sie gleich hoch liegen, ist die Bahn symmetrisch zu x = 20 – in der Scheitelpunktform fehlen nur a und s.',
        formula: 'f(x) = a·(x − 20)² + s:  36a + s = 8,  324a + s = 2',
        values: { head: ['Punkt', 'x', 'y'], rows: [['P (Startpunkt)', '2', '2'], ['E₁ (aus Schritt 3)', '14', '8'], ['E₂ (aus Schritt 3)', '26', '8']] },
        prompt: 'a =',
        answer: POSTER_A,
        tolerance: 0.0005,
        hint: 'Subtrahiere die beiden Gleichungen: s fällt weg.',
        visual: { kind: 'parabola', ...coeffs(fromVertex(POSTER_A, 20, 8.75)), from: 2, to: 26, label: 'f(x) = −(x − 20)²/48 + 8.75' },
        solution: '288a = −6  →  a = −1/48 ≈ −0.02083,  s = 8 + 36/48 = 8.75',
      },
      {
        why: 'Aus der Startsteigung der Bahn folgt der Abwurfwinkel.',
        formula: 'f′(x) = 2a·(x − 20),  α = arctan f′(2)',
        values: { head: ['Grösse', 'Wert'], rows: [['a', '−1/48 (aus Schritt 4)'], ['x_P', '2']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: deg(0.75),
        tolerance: 0.06,
        hint: 'f′(2) = 2·(−1/48)·(−18) = 0.75.',
        visual: { kind: 'angle', x: 2, y: 2, degrees: deg(0.75), label: 'α ≈ 36.87°' },
        solution: 'f′(2) = 0.75  →  α = arctan(0.75) ≈ 36.87°',
      },
      {
        why: 'Zum Schluss die Wurfgeschwindigkeit, die genau diese Krümmung ergibt.',
        formula: 'vx = √(g / (−2a)),  v₀ = vx·√(1 + f′(2)²)',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['a', '−1/48 (aus Schritt 4)'], ["f′(2)", '0.75 (aus Schritt 5)']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: POSTER_V0,
        tolerance: 0.05,
        hint: 'vx = √(24·9.81) ≈ 15.34, und √(1 + 0.75²) = 1.25.',
        solution: `vx ≈ ${POSTER_VX.toFixed(2)}  →  v₀ = vx·1.25 ≈ ${POSTER_V0.toFixed(2)}`,
      },
    ],
    expected: { angle: deg(0.75), speed: POSTER_V0, f: fromVertex(POSTER_A, 20, 8.75) },
  },

  'Maximale Wurfweite': {
    skills: ['Optimierung', 'Ableitung & Tangente', 'Wurfparabel (α, v₀)'],
    given: [
      `Wurfarm eingestellt: v₀ = ${RANGE_V0} (fest), nur α ist frei`,
      `Start A(${RANGE_X0} | ${RANGE_RIM}), Öffnung des Mülleimers auf gleicher Höhe`,
      'Wurfweite R(α) = v₀²·sin(2α) / g,  g = 9.81',
    ],
    sought: ['Winkel mit maximaler Wurfweite', 'R_max und Ort des Mülleimers', 'Abwurfwinkel α und Flugbahn f'],
    approach: {
      question: 'Wie findest du den Winkel mit der grössten Wurfweite?',
      options: [
        {
          text: 'R′(α) = 0 setzen (Kettenregel) und mit R″ prüfen',
          correct: true,
          feedback: 'Genau. R ist eine Funktion von α; am Maximum ist ihre Ableitung 0 und die zweite Ableitung negativ.',
        },
        {
          text: 'So steil wie möglich werfen: α = 90°',
          feedback: 'Senkrecht nach oben fliegt die Kugel gar nicht nach vorn: sin(180°) = 0, also R = 0.',
        },
        {
          text: 'R(α) = 0 setzen',
          feedback: 'Das liefert die Winkel ohne Weite (0° und 90°) – die Ränder, nicht das Maximum.',
        },
      ],
    },
    theory:
      'Flach geworfen fliegt die Kugel schnell, aber kurz; steil geworfen lange, aber kaum vorwärts. R(α) = v₀²·sin(2α)/g wägt beides ab. ' +
      'Mit der Kettenregel ist R′(α) = 2v₀²·cos(2α)/g. ' +
      GRADIENT_NOTE,
    steps: [
      {
        why: 'Der Mülleimer steht so weit weg, wie man mit v₀ = 14 überhaupt werfen kann. Zuerst suchst du den Winkel, bei dem die Wurfweite nicht mehr wächst.',
        formula: 'R′(α) = 2v₀²·cos(2α) / g = 0',
        values: { head: ['Grösse', 'Wert'], rows: [['v₀', String(RANGE_V0)], ['g', '9.81']] },
        key: true,
        prompt: 'optimaler Winkel α in Grad =',
        answer: 45,
        tolerance: 0.06,
        hint: 'cos(2α) = 0 für 2α = 90°.',
        visual: { kind: 'angle', x: RANGE_X0, y: RANGE_RIM, degrees: 45, label: 'α = 45°' },
        solution: '2α = 90°  →  α = 45°',
      },
      {
        why: 'Prüfe, dass bei diesem Winkel die Weite maximal ist und nicht minimal.',
        formula: 'R″(α) = −4v₀²·sin(2α) / g',
        values: { head: ['Grösse', 'Wert'], rows: [['v₀', String(RANGE_V0)], ['g', '9.81'], ['α', '45° (aus Schritt 1)']] },
        prompt: 'R″(45°) =',
        answer: (-4 * RANGE_V0 * RANGE_V0) / G,
        tolerance: 0.2,
        hint: 'sin(90°) = 1.',
        solution: `R″(45°) = −4·${RANGE_V0 * RANGE_V0} / 9.81 ≈ ${((-4 * RANGE_V0 * RANGE_V0) / G).toFixed(2)} < 0  →  Maximum`,
      },
      {
        why: 'Die maximale Weite sagt dir, wo der Mülleimer steht.',
        formula: 'R_max = v₀²·sin(90°) / g = v₀² / g',
        values: { head: ['Grösse', 'Wert'], rows: [['v₀', String(RANGE_V0)], ['g', '9.81']] },
        key: true,
        prompt: 'R_max =',
        answer: RANGE_MAX,
        tolerance: 0.05,
        hint: `${RANGE_V0}² = ${RANGE_V0 * RANGE_V0}.`,
        visual: { kind: 'point', x: RANGE_X0 + RANGE_MAX, y: RANGE_RIM, label: `R_max ≈ ${RANGE_MAX.toFixed(2)}` },
        solution: `R_max = ${RANGE_V0 * RANGE_V0} / 9.81 ≈ ${RANGE_MAX.toFixed(2)}  →  Mülleimer bei x ≈ ${(RANGE_X0 + RANGE_MAX).toFixed(2)}`,
      },
      {
        why: 'Zur Kontrolle: Was passiert, wenn du den Winkel nur ein wenig verfehlst?',
        formula: 'R(35°) = R_max·sin(70°)',
        values: { head: ['Grösse', 'Wert'], rows: [['R_max', `${RANGE_MAX.toFixed(2)} (aus Schritt 3)`], ['α', '35°']] },
        prompt: 'R(35°) =',
        answer: RANGE_MAX * SIN70,
        tolerance: 0.05,
        hint: 'sin(70°) ≈ 0.9397.',
        visual: { kind: 'parabola', ...coeffs(fromLaunch(RANGE_X0, RANGE_RIM, TAN35, (G * (1 + TAN35 * TAN35)) / (2 * RANGE_V0 * RANGE_V0))), from: RANGE_X0, to: RANGE_X0 + RANGE_MAX * SIN70, label: 'α = 35°: zu kurz' },
        solution: `R(35°) ≈ ${(RANGE_MAX * SIN70).toFixed(2)} – gut 1 Einheit zu kurz, die Kugel prallt vor dem Mülleimer auf.`,
      },
      {
        why: 'Für die Eingabe als Funktion brauchst du noch die Krümmung der Bahn. Bei 45° ist 1/cos²α = 2, dadurch wird der Vorfaktor besonders einfach.',
        formula: 'f(x) = y_A + tan α·(x − x_A) − g·(x − x_A)² / (2v₀²·cos²α)  →  bei 45°: Vorfaktor g / v₀²',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['v₀', String(RANGE_V0)], ['α', '45° (aus Schritt 1)']] },
        kind: 'physics',
        prompt: 'Vorfaktor g / v₀² =',
        answer: RANGE_K,
        tolerance: 0.0003,
        hint: `9.81 / ${RANGE_V0 * RANGE_V0}.`,
        visual: { kind: 'parabola', ...coeffs(fromLaunch(RANGE_X0, RANGE_RIM, 1, RANGE_K)), from: RANGE_X0, to: RANGE_X0 + RANGE_MAX, label: 'α = 45°: maximale Weite' },
        solution: `g / v₀² = 9.81 / ${RANGE_V0 * RANGE_V0} ≈ ${RANGE_K.toFixed(4)}  →  f(x) = ${RANGE_RIM} + (x − ${RANGE_X0}) − ${RANGE_K.toFixed(4)}·(x − ${RANGE_X0})²`,
      },
    ],
    expected: { angle: 45, speed: RANGE_V0, f: fromLaunch(RANGE_X0, RANGE_RIM, 1, RANGE_K) },
  },

  'Sparsamster Wurf': {
    skills: ['Optimierung', 'Ableitung & Tangente', 'Wurfparabel (α, v₀)'],
    given: [
      'Start A(4 | 3), Ziel Z(16 | 12): d = 12, h = 9',
      'Bahn durch Z genau dann, wenn v₀²(m) = 72g·(1 + m²) / (12m − 9),  m = tan α',
      'g = 9.81, Lücke im Regal bei x = 10, höchstens v₀ = 15.49',
    ],
    sought: ['Startsteigung m mit minimalem v₀', 'α und v₀'],
    approach: {
      question: 'Wie findest du die Startsteigung mit dem kleinsten Schwung?',
      options: [
        {
          text: 'v₀²(m) bzw. h(m) = (1 + m²)/(12m − 9) mit der Quotientenregel ableiten und h′(m) = 0 setzen',
          correct: true,
          feedback: 'Genau. Wo v₀² minimal ist, ist auch v₀ minimal – die Wurzel lässt man beim Ableiten weg, die Konstante 72g auch.',
        },
        {
          text: 'Mit 45° werfen – das ist immer am sparsamsten',
          feedback: '45° ist nur optimal, wenn das Ziel gleich hoch liegt wie der Start. Liegt es höher, muss man steiler werfen.',
        },
        {
          text: 'Direkt auf Z zielen: m = 9/12 = 0.75',
          feedback: 'Bei m = 0.75 wäre 12m − 9 = 0: man bräuchte unendlich viel Schwung. Die Schwerkraft zieht die Kugel unter die gerade Linie.',
        },
      ],
    },
    theory:
      'Mit 1/cos²α = 1 + tan²α wird die Wurfparabel zu y = m·u − g·(1 + m²)·u² / (2v₀²). Setzt man das Ziel ein und löst nach v₀² auf, ' +
      'entsteht eine Zielfunktion der Steigung m. Ihr Minimum findet man mit der Quotientenregel. ' +
      GRADIENT_NOTE,
    steps: [
      {
        why: 'Du suchst die Steigung, bei der der Wurf am wenigsten Kraft braucht. Dazu muss der Zähler der Ableitung von h(m) null werden.',
        formula: "h′(m) = [2m·(12m − 9) − 12·(1 + m²)] / (12m − 9)² = (12m² − 18m − 12) / (12m − 9)²",
        values: { head: ['Teil', 'Term', 'Ableitung'], rows: [['Zähler u', '1 + m²', '2m'], ['Nenner v', '12m − 9', '12']] },
        key: true,
        prompt: 'optimale Startsteigung m =',
        answer: 2,
        hint: '12m² − 18m − 12 = 0  →  2m² − 3m − 2 = 0. Nur eine Lösung erfüllt 12m − 9 > 0.',
        visual: { kind: 'line', m: 2, b: -5, from: 4, to: 7, label: 'Startsteigung m = 2' },
        solution: '(2m + 1)(m − 2) = 0  →  m = 2  (m = −0.5 ergibt 12m − 9 < 0)',
      },
      {
        why: 'Prüfe mit dem Vorzeichen von h′, dass m = 2 wirklich den kleinsten Schwung liefert.',
        formula: 'Zähler z(m) = 12m² − 18m − 12, Nenner immer > 0',
        values: { head: ['m', 'z(m)'], rows: [['1.5', '?'], ['2.5', '18']] },
        prompt: 'z(1.5) =',
        answer: -12,
        hint: '12·2.25 − 18·1.5 − 12.',
        solution: 'z(1.5) = 27 − 27 − 12 = −12 < 0,  z(2.5) = 75 − 45 − 12 = 18 > 0  →  Vorzeichenwechsel − → +  →  Minimum',
      },
      {
        why: 'Die Steigung bestimmt den Abwurfwinkel – und genau diese Bahn passt durch die Lücke im Regal.',
        formula: 'α = arctan(m)',
        values: { head: ['Grösse', 'Wert'], rows: [['m', '2 (aus Schritt 1)']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: deg(2),
        tolerance: 0.06,
        hint: 'tan⁻¹(2) im DEG-Modus.',
        visual: { kind: 'angle', x: 4, y: 3, degrees: deg(2), label: 'α ≈ 63.43°' },
        solution: 'α = arctan 2 ≈ 63.43°',
      },
      {
        why: 'Jetzt setzt du die optimale Steigung in die Zielfunktion ein und erhältst den kleinsten nötigen Schwung.',
        formula: 'v₀² = 72g·(1 + m²) / (12m − 9)',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['m', '2 (aus Schritt 1)']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: THRIFTY_V0,
        tolerance: 0.04,
        hint: '72·5/15 = 24, also v₀² = 24·9.81.',
        visual: { kind: 'parabola', ...coeffs(fromLaunch(4, 3, 2, THRIFTY_K)), from: 4, to: 16, label: 'sparsamste Bahn, v₀ ≈ 15.34' },
        solution: `v₀² = 72·9.81·5 / 15 = 235.44  →  v₀ ≈ ${THRIFTY_V0.toFixed(2)}`,
      },
    ],
    expected: { angle: deg(2), speed: THRIFTY_V0, f: fromLaunch(4, 3, 2, THRIFTY_K) },
  },
};
