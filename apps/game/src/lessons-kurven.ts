import type { Lesson } from './lessons';

/**
 * Lessons of the "Kurvendiskussion" levels (levels-kurven.ts), by level title.
 * The cubic is analysed first; its special points then fix the throw.
 */

const G = 9.81;
const deg = (slope: number): number => (Math.atan(slope) * 180) / Math.PI;

const THROW_THEORY =
  'Für den Wurf gilt wie immer: die Bahn ist eine Parabel mit a = −g / (2·vx²); die Startsteigung f′(x₀) = tan α liefert den Winkel, ' +
  'und v₀ = vx·√(1 + f′(x₀)²).';

// ── Nullstellen eines Polynoms 3. Grades ──
const N_VX = Math.sqrt(G / 1); // a = −0.5
const N_V0 = N_VX * Math.hypot(1, 2.5);

// ── Hoch- und Tiefpunkt ──
const E_VX = Math.sqrt(G / 1); // a = −0.5
const E_V0 = E_VX * Math.hypot(1, 3);

// ── Steilste Stelle der Achterbahn ──
const S_K = 7 / 16;
const S_VX = Math.sqrt(G / (2 * S_K));
const S_V0 = S_VX * Math.hypot(1, 2);

// ── Steckbriefaufgabe ──
const B_V0 = Math.sqrt(G / (2 * 0.25));

export const KURVEN_LESSONS: Record<string, Lesson> = {
  'Nullstellen eines Polynoms 3. Grades': {
    skills: ['Kurvendiskussion', 'Nullstellen', 'Wurfparabel (α, v₀)'],
    given: [
      'p(x) = 0.25x³ − 0.75x² − x + 3',
      'Start in der kleinsten Nullstelle, Mülleimer in der grössten',
      'Zielscheibe im Schnittpunkt von p mit der y-Achse',
      'g = 9.81',
    ],
    sought: ['Definitionsbereich D', 'alle Nullstellen und der y-Achsenabschnitt', 'Wurfparabel f, α und v₀'],
    approach: {
      question: 'Wie findest du die Nullstellen eines Polynoms 3. Grades?',
      options: [
        {
          text: 'Eine Nullstelle raten (Teiler des konstanten Glieds), mit Polynomdivision abspalten, Rest mit der Mitternachtsformel',
          correct: true,
          feedback:
            'Genau. Ist x₀ eine Nullstelle, dann ist (x − x₀) ein Faktor. Nach der Division bleibt ein quadratischer Term, den du wie gewohnt löst.',
        },
        {
          text: 'Direkt die Mitternachtsformel auf p anwenden',
          feedback: 'Die Mitternachtsformel gilt nur für ax² + bx + c. Bei einem x³-Term musst du den Grad zuerst senken.',
        },
        {
          text: 'p′(x) = 0 setzen',
          feedback: 'p′(x) = 0 liefert die Stellen mit waagrechter Tangente (Extremstellen), nicht die Schnittpunkte mit der x-Achse.',
        },
      ],
    },
    theory:
      'Ein Polynom ist für jedes x definiert, also D = ℝ. Ein Polynom 3. Grades hat höchstens drei Nullstellen. ' +
      'Hat es ganzzahlige Nullstellen, so teilen sie das konstante Glied (nach Ausklammern des Leitkoeffizienten). ' +
      THROW_THEORY,
    steps: [
      {
        why: 'Die Kugel startet und landet in Nullstellen von p – also brauchst du zuerst eine Nullstelle, mit der du p zerlegen kannst. Probieren geht am schnellsten mit den Teilern von 12.',
        formula: 'p(x) = 0.25·(x³ − 3x² − 4x + 12);  x₀ ist Nullstelle ⇔ p(x₀) = 0',
        values: { head: ['Kandidat', 'Teiler von 12'], rows: [['x₀', '±1, ±2, ±3, ±4, ±6, ±12']] },
        prompt: 'p(2) =',
        answer: 0,
        tolerance: 0.01,
        hint: 'Setze x = 2 in x³ − 3x² − 4x + 12 ein und multipliziere mit 0.25.',
        solution: 'p(2) = 0.25·(8 − 12 − 8 + 12) = 0  →  x = 2 ist eine Nullstelle',
      },
      {
        why: 'Wenn x = 2 eine Nullstelle ist, steckt der Faktor (x − 2) in p. Die Division lässt einen quadratischen Rest übrig, der die übrigen Nullstellen enthält.',
        formula: '(x³ − 3x² − 4x + 12) : (x − 2) = x² + q·x + r',
        values: { head: ['Grösse', 'Wert'], rows: [['Nullstelle', '2 (aus Schritt 1)']] },
        prompt: 'Koeffizient q von x im Rest x² + q·x + r: q =',
        answer: -1,
        hint: 'x³ : x = x²; x²·(x − 2) = x³ − 2x² abziehen → −x² − 4x …',
        solution: '(x³ − 3x² − 4x + 12) : (x − 2) = x² − x − 6  →  q = −1, r = −6',
      },
      {
        why: 'Die Kugel liegt in der kleinsten Nullstelle. Der quadratische Rest liefert die beiden anderen Nullstellen.',
        formula: 'x² − x − 6 = 0  →  x = (1 ± √(1 + 24)) / 2',
        values: { head: ['a', 'b', 'c'], rows: [['1', '−1', '−6']] },
        key: true,
        prompt: 'Kleinste Nullstelle x =',
        answer: -2,
        hint: 'Mitternachtsformel oder Faktorisieren: welche zwei Zahlen ergeben multipliziert −6 und addiert −1?',
        solution: 'x² − x − 6 = (x + 2)(x − 3)  →  Nullstellen −2, 2, 3',
        visual: { kind: 'point', x: -2, y: 0, label: 'N₁(−2 | 0)' },
      },
      {
        why: 'Der Mülleimer steht in der grössten Nullstelle – das ist der Landepunkt der Wurfparabel.',
        formula: 'p(x) = 0.25·(x + 2)(x − 2)(x − 3)',
        values: { head: ['Nullstelle', 'x'], rows: [['N₁', '−2'], ['N₂', '2'], ['N₃', '?']] },
        key: true,
        prompt: 'Grösste Nullstelle x =',
        answer: 3,
        hint: 'Sieh dir die Faktoren aus Schritt 3 an.',
        solution: 'x = 3  →  Mülleimer in N₃(3 | 0)',
        visual: { kind: 'point', x: 3, y: 0, label: 'N₃(3 | 0)' },
      },
      {
        why: 'Die Zielscheibe klebt dort, wo p die y-Achse schneidet. Auf der y-Achse ist x = 0.',
        formula: 'y-Achsenabschnitt = p(0)',
        values: { head: ['x'], rows: [['0']] },
        prompt: 'p(0) =',
        answer: 3,
        hint: 'Alle Terme mit x fallen weg.',
        solution: 'p(0) = 3  →  Zielscheibe in S(0 | 3)',
        visual: { kind: 'point', x: 0, y: 3, label: 'S(0 | 3)' },
      },
      {
        why: 'Die Flugbahn startet in N₁ und landet in N₃ – beide sind Nullstellen der Parabel. Mit der Nullstellenform bleibt nur a unbekannt, und das legt der Punkt S fest.',
        formula: 'f(x) = a·(x + 2)(x − 3),  f(0) = 3',
        values: { head: ['Punkt', 'x', 'y'], rows: [['N₁ (Start)', '−2', '0'], ['S (Zielscheibe)', '0', '3'], ['N₃ (Mülleimer)', '3', '0']] },
        prompt: 'a =',
        answer: -0.5,
        hint: 'f(0) = a·2·(−3) = −6a.',
        solution: '−6a = 3  →  a = −0.5  →  f(x) = −0.5x² + 0.5x + 3',
        visual: { kind: 'parabola', a: -0.5, b: 0.5, c: 3, from: -2, to: 3, label: 'f' },
      },
      {
        why: 'Der Abwurfwinkel hängt nur davon ab, wie steil die Flugbahn im Startpunkt ist.',
        formula: 'f′(x) = 2a·x + b = −x + 0.5',
        values: { head: ['Grösse', 'Wert'], rows: [['a', '−0.5 (aus Schritt 6)'], ['b', '0.5'], ['x₀', '−2']] },
        prompt: 'f′(−2) =',
        answer: 2.5,
        hint: 'Setze x = −2 in f′(x) = −x + 0.5 ein.',
        solution: 'f′(−2) = 2 + 0.5 = 2.5',
      },
      {
        why: 'Jetzt übersetzt du die Startsteigung in den Winkel, den du am Werfer einstellst.',
        formula: 'α = arctan f′(x₀)',
        values: { head: ['Grösse', 'Wert'], rows: [['f′(−2)', '2.5 (aus Schritt 7)']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: deg(2.5),
        tolerance: 0.06,
        hint: 'Taschenrechner auf DEG, dann tan⁻¹(2.5).',
        solution: `α = arctan 2.5 ≈ ${deg(2.5).toFixed(2)}°`,
        visual: { kind: 'angle', x: -2, y: 0, degrees: deg(2.5), label: 'α' },
      },
      {
        why: 'Wie weit die Parabel geöffnet ist, bestimmt die Wurfgeschwindigkeit: je flacher, desto schneller muss die Kugel sein.',
        formula: 'vx = √(g / (−2a)),  v₀ = vx·√(1 + f′(x₀)²)',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['a', '−0.5'], ['f′(−2)', '2.5']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: N_V0,
        tolerance: 0.04,
        hint: 'vx = √(9.81 / 1) ≈ 3.132.',
        solution: `vx ≈ ${N_VX.toFixed(3)},  v₀ ≈ ${N_VX.toFixed(3)} · ${Math.hypot(1, 2.5).toFixed(4)} ≈ ${N_V0.toFixed(2)}`,
      },
    ],
    expected: { angle: deg(2.5), speed: N_V0, f: [-0.5, 0.5, 3] },
  },

  'Hoch- und Tiefpunkt': {
    skills: ['Kurvendiskussion', 'Ableitung & Tangente', 'Nullstellen', 'Wurfparabel (α, v₀)'],
    given: ['p(x) = −0.125x³ + 1.5x + 2', 'Start im Tiefpunkt T, Zielscheibe im Hochpunkt H', 'Mülleimer in der Nullstelle rechts von H', 'g = 9.81'],
    sought: ['p′, p″ und die Extremstellen', 'Art der Extrema (f″-Test)', 'Nullstellen', 'Wurfparabel f, α und v₀'],
    approach: {
      question: 'p′(x) = 0 hat zwei Lösungen. Wie entscheidest du, welche ein Hoch- und welche ein Tiefpunkt ist?',
      options: [
        {
          text: 'Vorzeichen von p″ an der Stelle prüfen: p″ < 0 → Hochpunkt, p″ > 0 → Tiefpunkt',
          correct: true,
          feedback: 'Genau. p″ < 0 heisst: die Steigung nimmt ab, die Kurve ist rechtsgekrümmt wie eine Kuppe – also ein Maximum.',
        },
        {
          text: 'Der grössere x-Wert ist immer der Hochpunkt',
          feedback: 'Das hängt vom Vorzeichen des Leitkoeffizienten ab. Hier ist es zufällig so, bei 0.125x³ wäre es umgekehrt.',
        },
        {
          text: 'p″(x) = 0 setzen',
          feedback: 'p″(x) = 0 liefert den Wendepunkt, nicht die Art der Extrema.',
        },
      ],
    },
    theory:
      'Bei einem Extremum ist die Tangente waagrecht: p′(x) = 0 ist die notwendige Bedingung. Hinreichend ist zusätzlich p″(x) ≠ 0; das Vorzeichen sagt, ob Kuppe (p″ < 0) oder Mulde (p″ > 0). ' +
      'Liegt ein Extremum auf der x-Achse, berührt p die Achse dort: eine doppelte Nullstelle. ' +
      THROW_THEORY,
    steps: [
      {
        why: 'Die Zielscheibe sitzt auf dem Gipfel, die Kugel liegt im Tal. Beide Stellen haben eine waagrechte Tangente, deshalb suchst du die Nullstellen von p′.',
        formula: 'p′(x) = −0.375x² + 1.5 = 0',
        values: { head: ['Term von p', 'Ableitung'], rows: [['−0.125x³', '−0.375x²'], ['1.5x', '1.5'], ['2', '0']] },
        key: true,
        prompt: 'Positive Extremstelle x =',
        answer: 2,
        hint: '0.375x² = 1.5  →  x² = 4.',
        solution: 'x² = 4  →  x = −2 und x = 2',
      },
      {
        why: 'Ob bei x = 2 ein Gipfel oder ein Tal liegt, verrät die Krümmung dort.',
        formula: 'p″(x) = −0.75x',
        values: { head: ['Grösse', 'Wert'], rows: [['x', '2 (aus Schritt 1)']] },
        prompt: 'p″(2) =',
        answer: -1.5,
        hint: 'Leite p′(x) = −0.375x² + 1.5 noch einmal ab.',
        solution: 'p″(2) = −1.5 < 0  →  Hochpunkt',
      },
      {
        why: 'Jetzt brauchst du die Höhe des Gipfels – dort hängt die Zielscheibe.',
        formula: 'y_H = p(2)',
        values: { head: ['x'], rows: [['2']] },
        key: true,
        prompt: 'p(2) =',
        answer: 4,
        hint: '−0.125·8 + 1.5·2 + 2.',
        solution: 'p(2) = −1 + 3 + 2 = 4  →  H(2 | 4)',
        visual: { kind: 'point', x: 2, y: 4, label: 'H(2 | 4)' },
      },
      {
        why: 'Die Kugel liegt in x = −2. Prüfe, ob dort wirklich ein Tal ist und wie hoch der Startpunkt liegt.',
        formula: 'p″(−2) = −0.75·(−2),  y_T = p(−2)',
        values: { head: ['Grösse', 'Wert'], rows: [['x', '−2 (aus Schritt 1)'], ['p″(−2)', '1.5 > 0 → Tiefpunkt']] },
        key: true,
        prompt: 'p(−2) =',
        answer: 0,
        tolerance: 0.01,
        hint: '−0.125·(−8) + 1.5·(−2) + 2.',
        solution: 'p(−2) = 1 − 3 + 2 = 0  →  T(−2 | 0) liegt auf der x-Achse: doppelte Nullstelle',
        visual: { kind: 'point', x: -2, y: 0, label: 'T(−2 | 0)' },
      },
      {
        why: 'Der Mülleimer steht in der dritten Nullstelle. Weil (x + 2)² ein Faktor von p ist, bleibt nur ein linearer Faktor übrig.',
        formula: 'p(x) = −0.125·(x + 2)²·(x − x₃)',
        values: { head: ['Grösse', 'Wert'], rows: [['konstantes Glied von p', '2'], ['−0.125·4·(−x₃)', '= 0.5·x₃']] },
        prompt: 'Dritte Nullstelle x₃ =',
        answer: 4,
        hint: 'Vergleiche die konstanten Glieder: 0.5·x₃ = 2.',
        solution: 'x₃ = 4  →  p(x) = −0.125·(x + 2)²·(x − 4),  Mülleimer in N(4 | 0)',
        visual: { kind: 'point', x: 4, y: 0, label: 'N(4 | 0)' },
      },
      {
        why: 'Die Flugbahn beginnt in T und endet in N, beide auf der x-Achse. Die Nullstellenform lässt nur a offen, und das legt der Gipfel H fest.',
        formula: 'f(x) = a·(x + 2)(x − 4),  f(2) = 4',
        values: { head: ['Punkt', 'x', 'y'], rows: [['T (Start)', '−2', '0'], ['H (Zielscheibe)', '2', '4'], ['N (Mülleimer)', '4', '0']] },
        prompt: 'a =',
        answer: -0.5,
        hint: 'f(2) = a·4·(−2) = −8a.',
        solution: '−8a = 4  →  a = −0.5  →  f(x) = −0.5x² + x + 4',
        visual: { kind: 'parabola', a: -0.5, b: 1, c: 4, from: -2, to: 4, label: 'f' },
      },
      {
        why: 'Wie steil die Kugel das Tal verlässt, gibt die Ableitung der Flugbahn im Startpunkt an.',
        formula: 'f′(x) = −x + 1',
        values: { head: ['Grösse', 'Wert'], rows: [['x₀', '−2']] },
        prompt: 'f′(−2) =',
        answer: 3,
        hint: 'f(x) = −0.5x² + x + 4 ableiten.',
        solution: 'f′(−2) = 2 + 1 = 3',
      },
      {
        why: 'Die Startsteigung wird zum Winkel, den du am Werfer einstellst.',
        formula: 'α = arctan f′(x₀)',
        values: { head: ['Grösse', 'Wert'], rows: [['f′(−2)', '3 (aus Schritt 7)']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: deg(3),
        tolerance: 0.06,
        hint: 'tan⁻¹(3) im DEG-Modus.',
        solution: `α ≈ ${deg(3).toFixed(2)}°`,
        visual: { kind: 'angle', x: -2, y: 0, degrees: deg(3), label: 'α' },
      },
      {
        why: 'Zum Schluss bestimmt die Öffnung a, wie fest du werfen musst.',
        formula: 'vx = √(g / (−2a)),  v₀ = vx·√(1 + f′(x₀)²)',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['a', '−0.5'], ['f′(−2)', '3']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: E_V0,
        tolerance: 0.04,
        hint: 'vx = √9.81 ≈ 3.132, √(1 + 9) = √10.',
        solution: `v₀ ≈ ${E_VX.toFixed(3)} · ${Math.sqrt(10).toFixed(4)} ≈ ${E_V0.toFixed(2)}`,
      },
    ],
    expected: { angle: deg(3), speed: E_V0, f: [-0.5, 1, 4] },
  },

  'Wendepunkt und Wendetangente': {
    skills: ['Kurvendiskussion', 'Ableitung & Tangente'],
    given: ['p(x) = −0.125x³ + 0.75x² + 1', 'Flug geradlinig entlang der Wendetangente t', 'Zielscheiben im Wendepunkt W und auf t senkrecht über H'],
    sought: ['Hoch- und Tiefpunkt', 'Wendepunkt W und Krümmungsverhalten', 'Wendetangente t, Startpunkt, Winkel α'],
    approach: {
      question: 'Wie findest du den Wendepunkt?',
      options: [
        {
          text: 'p″(x) = 0 setzen und prüfen, dass p″ dort das Vorzeichen wechselt (p‴ ≠ 0)',
          correct: true,
          feedback: 'Genau. Im Wendepunkt wechselt die Krümmung: aus einer Links- wird eine Rechtskurve. Dort ist p″ = 0.',
        },
        {
          text: 'p′(x) = 0 setzen',
          feedback: 'Das sind die Stellen mit waagrechter Tangente, also Hoch- und Tiefpunkt. Im Wendepunkt ist die Steigung hier 1.5, nicht 0.',
        },
        {
          text: 'p(x) = 0 setzen',
          feedback: 'Das liefert Nullstellen. Der Wendepunkt hat mit der Höhe 0 nichts zu tun.',
        },
      ],
    },
    theory:
      'p″ beschreibt, wie sich die Steigung ändert: p″ > 0 linksgekrümmt (Mulde), p″ < 0 rechtsgekrümmt (Kuppe). ' +
      'Im Wendepunkt wechselt das Vorzeichen. Bei einem Polynom 3. Grades liegt W genau in der Mitte zwischen Hoch- und Tiefpunkt. ' +
      'Die Wendetangente ist die Tangente in W: t(x) = p′(x_W)·(x − x_W) + p(x_W).',
    steps: [
      {
        why: 'Die zweite Zielscheibe hängt über dem Hochpunkt. Hoch- und Tiefpunkt sind die Stellen, an denen die Bahn waagrecht ist.',
        formula: 'p′(x) = −0.375x² + 1.5x = −0.375x·(x − 4) = 0',
        values: { head: ['Term von p', 'Ableitung'], rows: [['−0.125x³', '−0.375x²'], ['0.75x²', '1.5x'], ['1', '0']] },
        prompt: 'x-Koordinate des Hochpunkts H =',
        answer: 4,
        hint: 'Die Lösungen sind x = 0 und eine zweite. Welche hat p″ < 0? p″(x) = −0.75x + 1.5.',
        solution: 'x = 0: p″(0) = 1.5 > 0 → T(0 | 1);  x = 4: p″(4) = −1.5 < 0 → H(4 | 5)',
        visual: { kind: 'point', x: 4, y: 5, label: 'H(4 | 5)' },
      },
      {
        why: 'Die erste Zielscheibe klebt im Wendepunkt – dort, wo die Krümmung der Kurve wechselt.',
        formula: 'p″(x) = −0.75x + 1.5 = 0',
        values: { head: ['Grösse', 'Wert'], rows: [['p′(x)', '−0.375x² + 1.5x (aus Schritt 1)']] },
        key: true,
        prompt: 'x-Koordinate von W =',
        answer: 2,
        hint: '0.75x = 1.5.',
        solution: 'x = 2;  p‴ = −0.75 ≠ 0 → Wendepunkt (Mitte zwischen T bei 0 und H bei 4)',
      },
      {
        why: 'Für die Zielscheibe und die Tangente brauchst du auch die Höhe des Wendepunkts.',
        formula: 'y_W = p(2)',
        values: { head: ['x'], rows: [['2 (aus Schritt 2)']] },
        key: true,
        prompt: 'p(2) =',
        answer: 3,
        hint: '−0.125·8 + 0.75·4 + 1.',
        solution: 'p(2) = −1 + 3 + 1 = 3  →  W(2 | 3)',
        visual: { kind: 'point', x: 2, y: 3, label: 'W(2 | 3)' },
      },
      {
        why: 'Für x < 2 ist die Kurve gekrümmt wie eine Mulde, danach wie eine Kuppe. Prüfe das an einer Stelle links von W.',
        formula: 'p″(x) = −0.75x + 1.5;  p″ > 0 → linksgekrümmt',
        values: { head: ['x'], rows: [['0']] },
        prompt: 'p″(0) =',
        answer: 1.5,
        hint: 'Setze x = 0 ein.',
        solution: 'p″(0) = 1.5 > 0 → linksgekrümmt für x < 2;  p″(4) = −1.5 < 0 → rechtsgekrümmt für x > 2',
      },
      {
        why: 'Der Papierflieger fliegt geradlinig entlang der Wendetangente. Ihre Steigung ist die Steigung von p im Wendepunkt.',
        formula: 'm = p′(x_W)',
        values: { head: ['Grösse', 'Wert'], rows: [['x_W', '2 (aus Schritt 2)'], ['p′(x)', '−0.375x² + 1.5x']] },
        key: true,
        prompt: 'm = p′(2) =',
        answer: 1.5,
        hint: '−0.375·4 + 1.5·2.',
        solution: 'm = −1.5 + 3 = 1.5',
      },
      {
        why: 'Mit Steigung und Punkt W ist die Wendetangente festgelegt. Ihr Achsenabschnitt zeigt, wo der Werfer stehen muss.',
        formula: 't(x) = m·x + b,  t(2) = 3',
        values: { head: ['Grösse', 'Wert'], rows: [['m', '1.5 (aus Schritt 5)'], ['W', '(2 | 3)']] },
        prompt: 'Achsenabschnitt b =',
        answer: 0,
        tolerance: 0.01,
        hint: '3 = 1.5·2 + b.',
        solution: 'b = 0  →  t(x) = 1.5x geht durch den Ursprung',
        visual: { kind: 'line', m: 1.5, b: 0, from: 0, to: 4.5, label: 't' },
      },
      {
        why: 'Die zweite Zielscheibe hängt auf t genau über dem Hochpunkt. Wie hoch ist das?',
        formula: 'y = t(x_H)',
        values: { head: ['Grösse', 'Wert'], rows: [['x_H', '4 (aus Schritt 1)'], ['t(x)', '1.5x']] },
        prompt: 't(4) =',
        answer: 6,
        hint: '1.5·4.',
        solution: 't(4) = 6  →  Zielscheibe in (4 | 6), eine Einheit über H',
        visual: { kind: 'point', x: 4, y: 6, label: '(4 | 6)' },
      },
      {
        why: 'Ohne Schwerkraft fliegt der Flieger in genau der Richtung, in die du ihn abwirfst: entlang t.',
        formula: 'α = arctan m',
        values: { head: ['Grösse', 'Wert'], rows: [['m', '1.5']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: deg(1.5),
        tolerance: 0.06,
        hint: 'tan⁻¹(1.5).',
        solution: `α ≈ ${deg(1.5).toFixed(2)}°`,
        visual: { kind: 'angle', x: 0, y: 0, degrees: deg(1.5), label: 'α' },
      },
    ],
    expected: { angle: deg(1.5), f: [0, 1.5, 0] },
  },

  'Steilste Stelle der Achterbahn': {
    skills: ['Kurvendiskussion', 'Ableitung & Tangente', 'Gleichungssysteme', 'Wurfparabel (α, v₀)'],
    given: [
      'Achterbahn p(x) = 0.5x³ − 3x² + 4.5x + 1',
      'Röhre an der steilsten Stelle des Gefälles, in Fahrtrichtung',
      'Start A(−2 | 1),  Ansatz f(x) = 1 + m·(x + 2) − k·(x + 2)²',
      'g = 9.81',
    ],
    sought: ['Monotonie- und Krümmungsverhalten', 'steilste Stelle (Wendepunkt) und Steigung dort', 'm, k, α und v₀'],
    approach: {
      question: 'Wo fällt die Achterbahn am steilsten?',
      options: [
        {
          text: 'Im Wendepunkt: dort ist p′ extremal, also p″(x) = 0',
          correct: true,
          feedback: 'Genau. Die steilste Stelle ist ein Extremum der Steigung p′. Dafür muss die Ableitung von p′, also p″, null sein.',
        },
        {
          text: 'Im Hochpunkt, weil es dort losgeht',
          feedback: 'Im Hochpunkt ist die Bahn gerade waagrecht (p′ = 0) – das ist die flachste Stelle.',
        },
        {
          text: 'In der Mitte zwischen x = 0 und der Nullstelle',
          feedback: 'Die Nullstellen sagen nichts über die Steigung. Gesucht ist das Minimum von p′.',
        },
      ],
    },
    theory:
      'Monotonie: p steigt, wo p′ > 0, und fällt, wo p′ < 0. Krümmung: p″ < 0 rechtsgekrümmt, p″ > 0 linksgekrümmt. ' +
      'Im Wendepunkt hat p′ ein Extremum – dort ist die Kurve am steilsten. ' +
      'Damit die Kugel in die Röhre passt, muss die Flugbahn in W denselben Punkt und dieselbe Steigung wie p haben. ' +
      THROW_THEORY,
    steps: [
      {
        why: 'Zuerst suchst du das Stück, auf dem die Bahn bergab fährt. Es liegt zwischen den beiden Stellen mit waagrechter Tangente.',
        formula: 'p′(x) = 1.5x² − 6x + 4.5 = 1.5·(x − 1)(x − 3)',
        values: { head: ['Term von p', 'Ableitung'], rows: [['0.5x³', '1.5x²'], ['−3x²', '−6x'], ['4.5x', '4.5']] },
        prompt: 'Linker Rand des fallenden Stücks x =',
        answer: 1,
        hint: 'Teile p′(x) = 0 durch 1.5: x² − 4x + 3 = 0.',
        solution: 'x = 1 und x = 3: p′ < 0 auf (1, 3) → fallend auf [1, 3], sonst steigend;  H(1 | 3), T(3 | 1)',
        visual: { kind: 'point', x: 1, y: 3, label: 'H(1 | 3)' },
      },
      {
        why: 'Die steilste Stelle des Gefälles ist dort, wo die Steigung am kleinsten ist – also wo p′ selbst eine waagrechte Tangente hat.',
        formula: 'p″(x) = 3x − 6 = 0',
        values: { head: ['Grösse', 'Wert'], rows: [['p′(x)', '1.5x² − 6x + 4.5 (aus Schritt 1)']] },
        key: true,
        prompt: 'x-Koordinate der steilsten Stelle =',
        answer: 2,
        hint: 'Leite p′ ab und setze null.',
        solution: 'x = 2;  x < 2: p″ < 0 rechtsgekrümmt,  x > 2: p″ > 0 linksgekrümmt → Wendepunkt',
      },
      {
        why: 'Die Röhre sitzt im Wendepunkt. Du brauchst seine Höhe – dort muss die Flugbahn durchgehen.',
        formula: 'y_W = p(2)',
        values: { head: ['x'], rows: [['2 (aus Schritt 2)']] },
        prompt: 'p(2) =',
        answer: 2,
        hint: '0.5·8 − 3·4 + 4.5·2 + 1.',
        solution: 'p(2) = 4 − 12 + 9 + 1 = 2  →  W(2 | 2)',
        visual: { kind: 'point', x: 2, y: 2, label: 'W(2 | 2)' },
      },
      {
        why: 'Die Röhre zeigt in Fahrtrichtung. Die Kugel muss also mit genau der Steigung der Bahn in W ankommen.',
        formula: 'm_W = p′(2)',
        values: { head: ['Grösse', 'Wert'], rows: [['x_W', '2'], ['p′(x)', '1.5x² − 6x + 4.5']] },
        key: true,
        prompt: 'p′(2) =',
        answer: -1.5,
        hint: '1.5·4 − 12 + 4.5.',
        solution: 'p′(2) = 6 − 12 + 4.5 = −1.5  (grösstes Gefälle)',
        visual: { kind: 'line', m: -1.5, b: 5, from: 1.4, to: 2.6, label: 'Wendetangente' },
      },
      {
        why: 'Zwei Bedingungen (Punkt und Steigung in W) für zwei Unbekannte m und k – ein lineares Gleichungssystem.',
        formula: 'f′(2) = m − 8k = −1.5,   f(2) = 1 + 4m − 16k = 2',
        values: { head: ['Bedingung', 'Wert'], rows: [['f(2)', '2 (aus Schritt 3)'], ['f′(2)', '−1.5 (aus Schritt 4)'], ['x_W − x_A', '4']] },
        prompt: 'k =',
        answer: S_K,
        tolerance: 0.003,
        hint: 'Aus der ersten Gleichung m = 8k − 1.5, in die zweite einsetzen.',
        solution: '1 + 32k − 6 − 16k = 2  →  16k = 7  →  k = 0.4375',
      },
      {
        why: 'm ist die Startsteigung der Flugbahn – daraus folgt gleich der Winkel.',
        formula: 'm = 8k − 1.5',
        values: { head: ['Grösse', 'Wert'], rows: [['k', '0.4375 (aus Schritt 5)']] },
        prompt: 'm =',
        answer: 2,
        hint: '8·0.4375 = 3.5.',
        solution: 'm = 3.5 − 1.5 = 2  →  f(x) = −0.4375x² + 0.25x + 3.25',
        visual: { kind: 'parabola', a: -0.4375, b: 0.25, c: 3.25, from: -2, to: 2, label: 'f' },
      },
      {
        why: 'Die Startsteigung übersetzt du in den Abwurfwinkel.',
        formula: 'α = arctan m',
        values: { head: ['Grösse', 'Wert'], rows: [['m', '2 (aus Schritt 6)']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: deg(2),
        tolerance: 0.06,
        hint: 'tan⁻¹(2).',
        solution: `α ≈ ${deg(2).toFixed(2)}°`,
        visual: { kind: 'angle', x: -2, y: 1, degrees: deg(2), label: 'α' },
      },
      {
        why: 'k beschreibt, wie stark die Bahn nach unten gebogen ist – das hängt von der Wurfgeschwindigkeit ab.',
        formula: 'k = g / (2·vx²)  →  vx = √(g / 2k),  v₀ = vx·√(1 + m²)',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['k', '0.4375'], ['m', '2']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: S_V0,
        tolerance: 0.04,
        hint: 'vx = √(9.81 / 0.875) ≈ 3.348.',
        solution: `vx ≈ ${S_VX.toFixed(3)},  v₀ ≈ ${S_VX.toFixed(3)} · √5 ≈ ${S_V0.toFixed(2)}`,
      },
    ],
    expected: { angle: deg(2), speed: S_V0, f: [-S_K, 0.25, 3.25] },
  },

  'Steckbriefaufgabe: Achterbahn': {
    skills: ['Kurvendiskussion', 'Gleichungssysteme', 'Wurfparabel (α, v₀)'],
    given: ['p(x) = ax³ + bx² + cx + d', 'Hochpunkt H(0 | 4), Wendepunkt W(2 | 2)', 'Abwurf in H in Fahrtrichtung, Mülleimer im Tiefpunkt T', 'g = 9.81'],
    sought: ['a, b, c, d', 'Tiefpunkt T', 'α und v₀'],
    approach: {
      question: 'Welche Bedingungen liefern H und W?',
      options: [
        {
          text: 'H: p(0) = 4 und p′(0) = 0;  W: p(2) = 2 und p″(2) = 0',
          correct: true,
          feedback: 'Genau. Jeder besondere Punkt liefert zwei Gleichungen: einmal die Lage, einmal seine Eigenschaft. Vier Gleichungen für vier Unbekannte.',
        },
        {
          text: 'Nur p(0) = 4 und p(2) = 2',
          feedback: 'Zwei Gleichungen reichen nicht für vier Unbekannte – es gäbe unendlich viele solche Polynome.',
        },
        {
          text: 'H: p(0) = 4, p′(0) = 0;  W: p(2) = 2, p′(2) = 0',
          feedback: 'p′ = 0 kennzeichnet eine waagrechte Tangente. Ein Wendepunkt ist durch p″ = 0 bestimmt.',
        },
      ],
    },
    theory:
      'Bei einer Steckbriefaufgabe übersetzt du jede Eigenschaft in eine Gleichung: «Punkt auf dem Graphen» → p(x) = y, ' +
      '«Extremum» → p′(x) = 0, «Wendepunkt» → p″(x) = 0. Ein Polynom 3. Grades braucht vier Bedingungen. ' +
      'In einem Hochpunkt ist die Bahn waagrecht – ein Abwurf in Fahrtrichtung ist dort ein waagrechter Wurf. ' +
      THROW_THEORY,
    steps: [
      {
        why: 'Die Bahn geht durch H. Setzt du x = 0 ein, fallen alle Terme ausser d weg – die einfachste Gleichung zuerst.',
        formula: 'p(0) = d = 4',
        values: { head: ['Punkt', 'x', 'y'], rows: [['H', '0', '4']] },
        prompt: 'd =',
        answer: 4,
        hint: 'p(0) = a·0 + b·0 + c·0 + d.',
        solution: 'd = 4',
      },
      {
        why: 'In H ist die Schiene waagrecht. Das ist die zweite Gleichung, die H liefert.',
        formula: "p′(x) = 3ax² + 2bx + c,  p′(0) = 0",
        values: { head: ['Bedingung', 'x'], rows: [['p′ = 0 (Hochpunkt)', '0']] },
        prompt: 'c =',
        answer: 0,
        tolerance: 0.01,
        hint: 'Setze x = 0 in p′ ein.',
        solution: 'p′(0) = c = 0',
      },
      {
        why: 'Im Wendepunkt wechselt die Krümmung. Das gibt eine Beziehung zwischen a und b.',
        formula: 'p″(x) = 6ax + 2b,  p″(2) = 12a + 2b = 0  →  b = −6a',
        values: {
          head: ['Grösse', 'Wert'],
          rows: [['W (p″ = 0 und p(2) = 2)', '(2 | 2)'], ['c', '0 (aus Schritt 2)'], ['d', '4 (aus Schritt 1)']],
        },
        key: true,
        prompt: 'Die letzte Bedingung ist p(2) = 2. Daraus a =',
        answer: 0.125,
        hint: '8a + 4b + 2c + d = 2 mit b = −6a, c = 0, d = 4.',
        solution: '8a − 24a + 4 = 2  →  −16a = −2  →  a = 0.125',
      },
      {
        why: 'Mit a ist auch b bekannt – damit ist die ganze Schiene bestimmt.',
        formula: 'b = −6a',
        values: { head: ['Grösse', 'Wert'], rows: [['a', '0.125 (aus Schritt 3)']] },
        key: true,
        prompt: 'b =',
        answer: -0.75,
        hint: '−6·0.125.',
        solution: 'b = −0.75  →  p(x) = 0.125x³ − 0.75x² + 4',
      },
      {
        why: 'Der Mülleimer steht im Tiefpunkt. Wie bei jedem Extremum suchst du die Nullstellen von p′.',
        formula: "p′(x) = 0.375x² − 1.5x = 0.375x·(x − 4)",
        values: { head: ['Koeffizient', 'Wert'], rows: [['a', '0.125'], ['b', '−0.75'], ['c', '0']] },
        key: true,
        prompt: 'x-Koordinate von T =',
        answer: 4,
        hint: 'x = 0 ist H. Die andere Lösung mit p″ > 0 ist T.',
        solution: 'x = 4,  p″(4) = 0.75·4 − 1.5 = 1.5 > 0 → Tiefpunkt',
      },
      {
        why: 'Die Höhe von T ist die Höhe der Mülleimer-Öffnung.',
        formula: 'y_T = p(4)',
        values: { head: ['x'], rows: [['4 (aus Schritt 5)']] },
        prompt: 'p(4) =',
        answer: 0,
        tolerance: 0.01,
        hint: '0.125·64 − 0.75·16 + 4.',
        solution: 'p(4) = 8 − 12 + 4 = 0  →  T(4 | 0)',
        visual: { kind: 'point', x: 4, y: 0, label: 'T(4 | 0)' },
      },
      {
        why: 'Die Kugel verlässt die Schiene in H in Fahrtrichtung. Wie steil ist die Schiene dort?',
        formula: 'α = arctan p′(0)',
        values: { head: ['Grösse', 'Wert'], rows: [['p′(0)', '0 (aus Schritt 2)']] },
        kind: 'physics',
        prompt: 'α in Grad =',
        answer: 0,
        tolerance: 0.06,
        hint: 'Im Hochpunkt ist die Tangente waagrecht.',
        solution: 'α = arctan 0 = 0° (waagrechter Wurf)',
      },
      {
        why: 'Waagrechter Wurf: der Scheitel der Flugbahn liegt in H, nur die Öffnung k ist offen. T legt sie fest.',
        formula: 'f(x) = 4 − k·x²,  f(4) = 0',
        values: { head: ['Punkt', 'x', 'y'], rows: [['H (Start)', '0', '4'], ['T (Mülleimer)', '4', '0 (aus Schritt 6)']] },
        prompt: 'k =',
        answer: 0.25,
        hint: '4 − 16k = 0.',
        solution: 'k = 0.25  →  f(x) = −0.25x² + 4  (liegt über der Schiene: f − p = 0.125x²·(4 − x) ≥ 0)',
        visual: { kind: 'parabola', a: -0.25, b: 0, c: 4, from: 0, to: 4, label: 'f' },
      },
      {
        why: 'Zum Schluss rechnest du die Öffnung in die Wurfgeschwindigkeit um. Bei α = 0° ist v₀ = vx.',
        formula: 'k = g / (2·v₀²)  →  v₀ = √(g / 2k)',
        values: { head: ['Grösse', 'Wert'], rows: [['g', '9.81'], ['k', '0.25 (aus Schritt 8)']] },
        kind: 'physics',
        prompt: 'v₀ =',
        answer: B_V0,
        tolerance: 0.04,
        hint: '√(9.81 / 0.5).',
        solution: `v₀ = √19.62 ≈ ${B_V0.toFixed(2)}`,
      },
    ],
    expected: { angle: 0, speed: B_V0, f: [-0.25, 0, 4] },
  },
};
