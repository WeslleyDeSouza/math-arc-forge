import type { Lesson as GenericLesson, Option } from '@arcforge/learning';

/**
 * The learning layer on top of a level. A lesson walks through an exercise
 * in four phases:
 *
 *   1. understand – what is given, what is asked for
 *   2. approach   – pick the right method (and learn why the others are wrong)
 *   3. calculate  – intermediate results, checked one by one
 *   4. throw      – enter the result and watch it fly
 */

export type Skill =
  | 'Steigung & Geradengleichung'
  | 'Schnittpunkte'
  | 'Spiegelung'
  | 'Gleichungssysteme'
  | 'Scheitelpunkt'
  | 'Nullstellen'
  | 'Wurfparabel (α, v₀)'
  | 'Ableitung & Tangente';

/** Every skill that has exercises, in learning order. */
export const SKILLS: Skill[] = [
  'Steigung & Geradengleichung',
  'Schnittpunkte',
  'Spiegelung',
  'Gleichungssysteme',
  'Scheitelpunkt',
  'Nullstellen',
  'Wurfparabel (α, v₀)',
  'Ableitung & Tangente',
];

/** Topics of the module that have no exercises yet. */
export const PLANNED_SKILLS = ['Funktionsscharen & Ortskurven', 'Kurvendiskussion', 'Optimierung', 'Statistik & Wahrscheinlichkeit'];

export type Lesson = GenericLesson<Skill>;

const deg = (slope: number): number => (Math.atan(slope) * 180) / Math.PI;

// ── reusable answer options ──
const SLOPE_RIGHT: Option = {
  text: 'm = Δy / Δx, dann b durch Einsetzen eines Punktes',
  correct: true,
  feedback: 'Genau. Die Steigung ist der Höhenunterschied pro Schritt nach rechts; b folgt aus y = m·x + b mit einem bekannten Punkt.',
};
const SLOPE_INVERTED: Option = {
  text: 'm = Δx / Δy, dann b durch Einsetzen eines Punktes',
  feedback: 'Vertauscht. Steigung heisst: wie viel geht es nach OBEN (Δy), wenn ich einen Schritt nach RECHTS gehe (Δx). Also Δy oben, Δx unten.',
};
const MIDNIGHT: Option = {
  text: 'Mitternachtsformel x = (−b ± √(b² − 4ac)) / 2a',
  feedback: 'Die Mitternachtsformel löst quadratische Gleichungen. Hier gibt es kein x² – die Bahn ist eine Gerade.',
};
const THROW_THEORY =
  'Aus der Physik: x = x₀ + vx·t und y = y₀ + vy·t − ½·g·t². Löst man nach t auf und setzt ein, entsteht eine Parabel mit a = −g / (2·vx²). ' +
  'Die Startsteigung f′(x₀) = tan α liefert den Winkel, und v₀ = vx / cos α = vx·√(1 + f′(x₀)²).';

/** Lesson for "line through A and B" exercises; also used by the random generator. */
export function lineLesson(ax: number, ay: number, bx: number, by: number): Lesson {
  const m = (by - ay) / (bx - ax);
  const b = ay - m * ax;
  return {
    skills: ['Steigung & Geradengleichung'],
    given: [`Startpunkt A(${ax} | ${ay})`, `Ziel B(${bx} | ${by})`, 'Keine Schwerkraft: die Bahn ist eine Gerade f(x) = m·x + b'],
    sought: ['Steigung m', 'Achsenabschnitt b', 'Steigungswinkel α'],
    approach: { question: 'Wie findest du die Gerade durch zwei Punkte?', options: [SLOPE_INVERTED, SLOPE_RIGHT, MIDNIGHT] },
    theory:
      'Zwei Punkte legen eine Gerade eindeutig fest. Das Steigungsdreieck zwischen A und B hat die Breite Δx und die Höhe Δy; ihr Verhältnis ist überall auf der Geraden gleich.',
    steps: [
      { prompt: 'Δy = y_B − y_A =', answer: by - ay, hint: 'Höhenunterschied: y-Wert des Ziels minus y-Wert des Starts.', solution: `Δy = ${by} − ${ay} = ${by - ay}` },
      { prompt: 'Δx = x_B − x_A =', answer: bx - ax, hint: 'Gleiche Reihenfolge wie bei Δy: Ziel minus Start.', solution: `Δx = ${bx} − ${ax} = ${bx - ax}` },
      { prompt: 'm = Δy / Δx =', answer: m, hint: 'Teile die beiden Werte von eben.', solution: `m = ${by - ay} / ${bx - ax} = ${round(m)}` },
      { prompt: 'b = y_A − m·x_A =', answer: b, hint: 'Setze A in y = m·x + b ein und löse nach b auf.', solution: `b = ${ay} − ${round(m)}·${ax} = ${round(b)}` },
      { prompt: 'α = arctan(m) in Grad =', answer: deg(m), tolerance: 0.06, hint: 'Taschenrechner auf DEG stellen, dann tan⁻¹(m).', solution: `α = arctan(${round(m)}) ≈ ${deg(m).toFixed(2)}°` },
    ],
    expected: { angle: deg(m), f: [0, m, b] },
  };
}

/** Lesson for "target sits in the intersection of two lines". */
export function intersectionLesson(ax: number, ay: number, m1: number, b1: number, m2: number, b2: number, names = ['g', 'h']): Lesson {
  const xs = (b2 - b1) / (m1 - m2);
  const ys = m1 * xs + b1;
  const m = (ys - ay) / (xs - ax);
  const b = ay - m * ax;
  return {
    skills: ['Schnittpunkte', 'Steigung & Geradengleichung'],
    given: [`${names[0]}(x) = ${round(m1)}x + ${round(b1)}`, `${names[1]}(x) = ${round(m2)}x + ${round(b2)}`, `Startpunkt A(${ax} | ${ay})`],
    sought: [`Schnittpunkt S = ${names[0]} ∩ ${names[1]}`, 'Gerade durch A und S', 'Winkel α'],
    approach: {
      question: 'Wie berechnest du den Schnittpunkt zweier Geraden?',
      options: [
        { text: 'Beide Funktionsterme gleichsetzen und nach x auflösen', correct: true, feedback: 'Richtig. Im Schnittpunkt haben beide Geraden denselben x- UND denselben y-Wert, also gilt dort g(x) = h(x).' },
        { text: 'Beide Geraden gleich 0 setzen', feedback: 'Das liefert die Nullstellen (Schnitt mit der x-Achse), nicht den Schnitt der Geraden miteinander.' },
        { text: 'Die Steigungen multiplizieren', feedback: 'm₁·m₂ = −1 prüft, ob die Geraden senkrecht stehen. Den Schnittpunkt liefert es nicht.' },
      ],
    },
    theory: 'Ein Punkt liegt auf beiden Geraden, wenn seine Koordinaten beide Gleichungen erfüllen. Gleichsetzen eliminiert y; es bleibt eine Gleichung mit nur x.',
    steps: [
      { prompt: 'x-Koordinate von S =', answer: xs, hint: `Löse ${round(m1)}x + ${round(b1)} = ${round(m2)}x + ${round(b2)}: alle x nach links, Zahlen nach rechts.`, solution: `${round(m1 - m2)}x = ${round(b2 - b1)}  →  x = ${round(xs)}` },
      { prompt: 'y-Koordinate von S =', answer: ys, hint: 'Setze x in eine der beiden Geraden ein.', solution: `y = ${round(m1)}·${round(xs)} + ${round(b1)} = ${round(ys)}` },
      { prompt: 'Steigung der Geraden durch A und S: m =', answer: m, hint: 'm = Δy / Δx mit den Punkten A und S.', solution: `m = (${round(ys)} − ${ay}) / (${round(xs)} − ${ax}) = ${round(m)}` },
      { prompt: 'α = arctan(m) in Grad =', answer: deg(m), tolerance: 0.06, hint: 'Taschenrechner auf DEG, dann tan⁻¹(m).', solution: `α ≈ ${deg(m).toFixed(2)}°` },
    ],
    expected: { angle: deg(m), f: [0, m, b] },
  };
}

/** Lesson for "parabola with vertex S through the launch point A". */
export function vertexLesson(ax: number, ay: number, sx: number, sy: number, g: number): Lesson {
  const a = (ay - sy) / (sx - ax) ** 2;
  const slope = 2 * a * (ax - sx);
  const vx = Math.sqrt(g / (-2 * a));
  const v0 = vx * Math.hypot(1, slope);
  return {
    skills: ['Scheitelpunkt', 'Wurfparabel (α, v₀)'],
    given: [`Startpunkt A(${ax} | ${ay})`, `Scheitelpunkt S(${sx} | ${sy})`, `g = ${g}`],
    sought: ['Öffnung a', 'Startsteigung f′(x_A)', 'Winkel α und Geschwindigkeit v₀'],
    approach: {
      question: 'Der Scheitelpunkt ist bekannt. Welche Form der Parabel hilft am meisten?',
      options: [
        { text: `Scheitelpunktform f(x) = a·(x − ${sx})² + ${sy}, dann A einsetzen`, correct: true, feedback: 'Genau. In der Scheitelpunktform steht S direkt drin – es bleibt nur noch a unbekannt, und das liefert der Punkt A.' },
        { text: 'Normalform f(x) = ax² + bx + c mit drei Gleichungen', feedback: 'Geht, ist aber ein Umweg: drei Unbekannte statt einer. Wenn S gegeben ist, nimm die Scheitelpunktform.' },
        { text: 'Gerade durch A und S', feedback: 'Eine Gerade hat keinen Scheitelpunkt. Mit Schwerkraft ist die Flugbahn eine Parabel.' },
      ],
    },
    theory: `f(x) = a·(x − xs)² + ys hat ihren höchsten Punkt genau bei x = xs, weil das Quadrat dort 0 ist. ${THROW_THEORY}`,
    steps: [
      { prompt: 'a =', answer: a, tolerance: Math.abs(a) * 0.01, hint: `Setze A ein: ${ay} = a·(${ax} − ${sx})² + ${sy}.`, solution: `${(sx - ax) ** 2}·a = ${ay - sy}  →  a = ${round(a, 4)}` },
      { prompt: `f′(${ax}) = 2a·(${ax} − ${sx}) =`, answer: slope, hint: 'Ableitung der Scheitelpunktform: f′(x) = 2a·(x − xs).', solution: `f′(${ax}) = 2·(${round(a, 4)})·(${ax - sx}) = ${round(slope)}` },
      { prompt: 'α = arctan f′(x_A) in Grad =', answer: deg(slope), tolerance: 0.06, hint: 'Die Startsteigung ist tan α.', solution: `α ≈ ${deg(slope).toFixed(2)}°` },
      { prompt: 'vx = √(g / (−2a)) =', answer: vx, tolerance: 0.03, hint: 'Aus a = −g / (2·vx²) nach vx auflösen.', solution: `vx = √(${g} / ${round(-2 * a, 4)}) ≈ ${vx.toFixed(2)}` },
      { prompt: 'v₀ = vx · √(1 + f′(x_A)²) =', answer: v0, tolerance: 0.04, hint: 'Das ist dasselbe wie vx / cos α.', solution: `v₀ ≈ ${vx.toFixed(2)} · ${Math.hypot(1, slope).toFixed(4)} ≈ ${v0.toFixed(2)}` },
    ],
    expected: { angle: deg(slope), speed: v0, f: [a, -2 * a * sx, a * sx * sx + sy] },
  };
}

function round(n: number, digits = 4): string {
  const r = Number(n.toFixed(digits));
  return (r < 0 ? '−' : '') + String(Math.abs(r));
}

const G = 9.81;
const SQRT_G2 = Math.sqrt(G / 2); // vx for every parabola with a = −1

/** Lessons of the hand-made levels, by level title. */
export const LESSONS: Record<string, Lesson> = {
  'Gerade durch zwei Punkte': lineLesson(4, 3, 24, 13),
  'Schnittpunkt zweier Geraden': intersectionLesson(4, 3, 0.25, 5, -0.5, 20),

  'Spiegelung: Einfallswinkel = Ausfallswinkel': {
    skills: ['Spiegelung', 'Steigung & Geradengleichung'],
    given: ['Startpunkt A(4 | 3)', 'Ziel B(20 | 12)', 'Wand: der Mittelpunkt kehrt bei x = 30 um', 'ideal elastischer Stoss, geradliniger Flug'],
    sought: ['Spiegelpunkt B′', 'Gerade durch A und B′', 'Winkel α'],
    approach: {
      question: 'Wie trifft man ein Ziel über eine Bande?',
      options: [
        { text: 'Ziel an der Wand spiegeln und direkt auf das Spiegelbild zielen', correct: true, feedback: 'Genau. Weil Einfallswinkel = Ausfallswinkel gilt, ist der geknickte Weg A → Wand → B genauso lang und gerade wie der Weg A → B′.' },
        { text: 'Auf die Mitte zwischen A und B zielen', feedback: 'Die Mitte zwischen A und B liegt gar nicht an der Wand. Der Abprallpunkt ergibt sich aus der Spiegelung.' },
        { text: 'Direkt auf B zielen', feedback: 'Der direkte Weg ist durch das Bücherregal versperrt.' },
      ],
    },
    theory: 'Beim Abprall an einer senkrechten Wand wechselt nur vx das Vorzeichen, vy bleibt gleich. Aus der Steigung m wird −m – das Spiegelbild der Bahn.',
    steps: [
      { prompt: 'x-Koordinate von B′ =', answer: 40, hint: 'B ist 10 Einheiten vor der Wand (x = 30). B′ liegt gleich weit dahinter.', solution: 'x = 30 + (30 − 20) = 40  →  B′(40 | 12)' },
      { prompt: 'm = Δy / Δx (von A nach B′) =', answer: 0.25, hint: 'Δy = 12 − 3, Δx = 40 − 4.', solution: 'm = 9 / 36 = 0.25' },
      { prompt: 'b =', answer: 2, hint: 'A einsetzen: 3 = 0.25·4 + b.', solution: 'b = 3 − 1 = 2' },
      { prompt: 'Aufprallhöhe f(30) =', answer: 9.5, hint: 'f(x) = 0.25x + 2.', solution: 'f(30) = 7.5 + 2 = 9.5' },
      { prompt: 'α in Grad =', answer: deg(0.25), tolerance: 0.06, hint: 'α = arctan(0.25).', solution: 'α ≈ 14.04°' },
    ],
    expected: { angle: deg(0.25), f: [0, 0.25, 2] },
  },

  Scheitelpunktform: vertexLesson(4, 3, 14, 10, G),

  'Nullstelle gesucht': {
    skills: ['Nullstellen', 'Wurfparabel (α, v₀)'],
    given: ['Start A(4 | 3), Winkel fest α = 45°', 'Öffnung des Mülleimers: K(28 | 1.6)', 'f(x) = 3 + (x − 4) − k·(x − 4)²  mit  k = g / v₀²'],
    sought: ['k', 'v₀'],
    approach: {
      question: 'Die Kurve soll durch K gehen. Was setzt du an?',
      options: [
        { text: 'f(28) = 1.6 einsetzen und nach k auflösen', correct: true, feedback: 'Genau – eine Punktprobe. Anders gesagt: x = 28 ist eine Nullstelle von f(x) − 1.6.' },
        { text: 'f(x) = 0 setzen', feedback: 'Das wäre die Landestelle am Boden. Die Öffnung liegt aber auf Höhe 1.6.' },
        { text: 'f′(28) = 0 setzen', feedback: 'f′ = 0 gilt im Scheitelpunkt. In K fällt die Kugel schon wieder.' },
      ],
    },
    theory: `Ein Punkt liegt auf einer Kurve, wenn seine Koordinaten die Gleichung erfüllen. ${THROW_THEORY}`,
    steps: [
      { prompt: '(28 − 4)² =', answer: 576, hint: '24 im Quadrat.', solution: '24² = 576' },
      { prompt: 'k =', answer: 25.4 / 576, tolerance: 0.0003, hint: '3 + 24 − 576k = 1.6 nach k auflösen.', solution: '576k = 25.4  →  k ≈ 0.0441' },
      { prompt: 'v₀ = √(g / k) =', answer: Math.sqrt(G / (25.4 / 576)), tolerance: 0.04, hint: 'k = g / v₀² umstellen. g = 9.81.', solution: 'v₀ = √(9.81 / 0.0441) ≈ 14.92' },
    ],
    expected: { angle: 45, speed: Math.sqrt(G / (25.4 / 576)), f: [-25.4 / 576, 1 + (8 * 25.4) / 576, -1 - (16 * 25.4) / 576] },
  },

  'Waagrechter Wurf': {
    skills: ['Wurfparabel (α, v₀)'],
    given: ['Start A(4 | 3), waagrecht: α = 0°', 'Papierflieger: g = 9.81 / 4 = 2.4525', 'Ziel B(20 | 1.6)', 'f(x) = 3 − k·(x − 4)²  mit  k = g / (2·v₀²)'],
    sought: ['k', 'v₀'],
    approach: {
      question: 'Wo liegt der Scheitelpunkt bei einem waagrechten Wurf?',
      options: [
        { text: 'Im Abwurfpunkt A – dort ist die Steigung 0', correct: true, feedback: 'Genau. Waagrecht heisst f′(4) = 0, also ist A selbst der Scheitel: f(x) = 3 − k·(x − 4)².' },
        { text: 'In der Mitte zwischen A und B', feedback: 'Das gilt nur, wenn Start und Ziel gleich hoch liegen. Hier fällt der Flieger von Anfang an.' },
        { text: 'Im Ziel B', feedback: 'In B fällt der Flieger noch – die Steigung ist dort negativ, nicht 0.' },
      ],
    },
    theory: `Ohne Anfangssteigung fehlt der lineare Term: die Bahn ist eine nach unten geöffnete Parabel mit Scheitel im Abwurfpunkt. ${THROW_THEORY}`,
    steps: [
      { prompt: '(20 − 4)² =', answer: 256, hint: '16 im Quadrat.', solution: '16² = 256' },
      { prompt: 'k =', answer: 1.4 / 256, tolerance: 0.00004, hint: '3 − 256k = 1.6 nach k auflösen.', solution: '256k = 1.4  →  k ≈ 0.00547' },
      { prompt: 'v₀ = √(g / (2k)) =', answer: Math.sqrt(2.4525 / (2 * (1.4 / 256))), tolerance: 0.04, hint: 'g = 2.4525 (ein Viertel von 9.81).', solution: 'v₀ = √(2.4525 / 0.010938) ≈ 14.97' },
    ],
    expected: { angle: 0, speed: Math.sqrt(2.4525 / (2 * (1.4 / 256))), f: [-1.4 / 256, (8 * 1.4) / 256, 3 - (16 * 1.4) / 256] },
  },

  'Tangente an die Flugbahn': {
    skills: ['Ableitung & Tangente', 'Gleichungssysteme', 'Wurfparabel (α, v₀)'],
    given: ['Start A(4 | 3)', 'Röhre entlang t(x) = −x + 28', 'In P(22 | 6): f(22) = 6 und f′(22) = −1', 'Ansatz f(x) = 3 + m·(x − 4) − k·(x − 4)²'],
    sought: ['m und k', 'α und v₀'],
    approach: {
      question: 'Die Kurve soll die Gerade t in P berühren. Welche Bedingungen brauchst du?',
      options: [
        { text: 'Gleicher Punkt UND gleiche Steigung: f(22) = 6 und f′(22) = −1', correct: true, feedback: 'Genau. Berühren heisst: gleicher Funktionswert und gleiche Ableitung. Zwei Bedingungen für zwei Unbekannte.' },
        { text: 'Nur f(22) = 6', feedback: 'Dann geht die Kurve zwar durch P, aber in irgendeiner Richtung – die Kugel prallt an der Röhrenwand ab.' },
        { text: 'f′(22) = 0', feedback: 'Das wäre ein Scheitelpunkt in P. Die Röhre fällt aber mit Steigung −1.' },
      ],
    },
    theory: `Die Ableitung f′(x) ist die Steigung der Tangente im Punkt (x | f(x)) – also die Flugrichtung in diesem Moment. ${THROW_THEORY}`,
    steps: [
      { prompt: 'k =', answer: 21 / 324, tolerance: 0.0004, hint: 'f′(22) = m − 36k = −1 → m = 36k − 1. Einsetzen in 3 + 18m − 324k = 6.', solution: '648k − 18 − 324k = 3  →  324k = 21  →  k ≈ 0.0648' },
      { prompt: 'm = 36k − 1 =', answer: 4 / 3, tolerance: 0.006, hint: 'k von eben einsetzen.', solution: 'm = 36·(21/324) − 1 = 4/3 ≈ 1.3333' },
      { prompt: 'α = arctan(m) in Grad =', answer: deg(4 / 3), tolerance: 0.06, hint: 'm ist die Startsteigung f′(4).', solution: 'α ≈ 53.13°' },
      { prompt: 'vx = √(g / (2k)) =', answer: Math.sqrt(G / (2 * (21 / 324))), tolerance: 0.03, hint: 'k = g / (2·vx²), g = 9.81.', solution: 'vx ≈ 8.70' },
      { prompt: 'v₀ = vx · √(1 + m²) =', answer: Math.sqrt(G / (2 * (21 / 324))) * (5 / 3), tolerance: 0.04, hint: '√(1 + (4/3)²) = 5/3.', solution: 'v₀ ≈ 8.70 · 1.6667 ≈ 14.50' },
    ],
    expected: { angle: deg(4 / 3), speed: Math.sqrt(G / (2 * (21 / 324))) * (5 / 3), f: [-21 / 324, 4 / 3 + (8 * 21) / 324, 3 - 16 / 3 - (16 * 21) / 324] },
  },

  // ── based on the FHNW exercise sheets ──
  'Steigung aus zwei Punkten': (() => {
    const lesson = lineLesson(-3, 3, 3, 1);
    lesson.skills = ['Steigung & Geradengleichung', 'Nullstellen'];
    lesson.sought = ['Steigung m und Achsenabschnitt b', 'Nullstelle von f', 'Winkel α'];
    lesson.steps.splice(4, 0, { prompt: 'Nullstelle: x =', answer: 6, hint: 'f(x) = 0 setzen: −x/3 + 2 = 0.', solution: 'x/3 = 2  →  x = 6' });
    return lesson;
  })(),

  'Senkrechte Geraden': intersectionLesson(-2, 2, 2, 1, -0.5, 6, ['f₁', 'f₂']),

  'Parabel durch drei Punkte': {
    skills: ['Gleichungssysteme', 'Nullstellen', 'Scheitelpunkt', 'Wurfparabel (α, v₀)'],
    given: ['A(1 | 0), B(3 | 2), C(5 | −4)', 'f(x) = ax² + bx + c', 'g = 9.81'],
    sought: ['a, b, c', 'Nullstellen und Scheitelpunkt', 'α und v₀'],
    approach: {
      question: 'Drei Punkte, drei unbekannte Koeffizienten. Wie gehst du vor?',
      options: [
        { text: 'Jeden Punkt einsetzen → drei Gleichungen, dann schrittweise eliminieren', correct: true, feedback: 'Genau. Jeder Punkt liefert eine Gleichung in a, b, c. Zieht man die Gleichungen voneinander ab, fällt c weg.' },
        { text: 'Scheitelpunktform mit B als Scheitel', feedback: 'B ist nicht der Scheitel – der liegt bei x = 2.5. Ohne bekannten Scheitel hilft die Scheitelpunktform nicht.' },
        { text: 'Gerade durch A und C', feedback: 'Dann läge B nicht auf der Kurve. Drei Punkte, die nicht auf einer Geraden liegen, bestimmen eine Parabel.' },
      ],
    },
    theory: `Ein Polynom 2. Grades hat drei Koeffizienten; drei Punkte legen es eindeutig fest. ${THROW_THEORY}`,
    steps: [
      { prompt: 'a =', answer: -1, hint: 'II − I: 8a + 2b = 2.  III − II: 16a + 2b = −6.  Subtrahieren.', solution: '8a = −8  →  a = −1' },
      { prompt: 'b =', answer: 5, hint: 'a in 8a + 2b = 2 einsetzen.', solution: '−8 + 2b = 2  →  b = 5' },
      { prompt: 'c =', answer: -4, hint: 'a und b in I: a + b + c = 0 einsetzen.', solution: 'c = −(−1 + 5) = −4' },
      { prompt: 'x-Koordinate des Scheitels =', answer: 2.5, hint: 'xs = −b / (2a), oder die Mitte der Nullstellen 1 und 4.', solution: 'xs = −5 / −2 = 2.5,  S(2.5 | 2.25)' },
      { prompt: 'f′(1) =', answer: 3, hint: 'f′(x) = 2ax + b = −2x + 5.', solution: 'f′(1) = −2 + 5 = 3' },
      { prompt: 'α = arctan f′(1) in Grad =', answer: deg(3), tolerance: 0.06, hint: 'Startsteigung = tan α.', solution: 'α ≈ 71.57°' },
      { prompt: 'v₀ = √(g / 2) · √(1 + 3²) =', answer: SQRT_G2 * Math.sqrt(10), tolerance: 0.03, hint: 'vx = √(g / (−2a)) mit a = −1.', solution: 'v₀ ≈ 2.215 · 3.162 ≈ 7.00' },
    ],
    expected: { angle: deg(3), speed: SQRT_G2 * Math.sqrt(10), f: [-1, 5, -4] },
  },

  'Scheitelpunkt gegeben': {
    skills: ['Scheitelpunkt', 'Wurfparabel (α, v₀)'],
    given: ['f(x) = −x² + bx + c', 'Scheitelpunkt S(4 | 3)', 'Start A(2 | −1), g = 9.81'],
    sought: ['b und c', 'α und v₀'],
    approach: {
      question: 'a = −1 und der Scheitel sind bekannt. Wie kommst du auf b und c?',
      options: [
        { text: 'Scheitelpunktform −(x − 4)² + 3 ausmultiplizieren', correct: true, feedback: 'Genau. Die Scheitelpunktform ist sofort hingeschrieben; ausmultiplizieren liefert b und c.' },
        { text: 'Mitternachtsformel', feedback: 'Die liefert Nullstellen einer bekannten Parabel. Hier sind die Koeffizienten selbst gesucht.' },
        { text: 'b = 4 und c = 3 ablesen', feedback: 'S steht nicht direkt in der Normalform. Es gilt xs = −b / (2a), also b = 8.' },
      ],
    },
    theory: `Normalform und Scheitelpunktform beschreiben dieselbe Parabel: a·(x − xs)² + ys = ax² − 2a·xs·x + (a·xs² + ys). ${THROW_THEORY}`,
    steps: [
      { prompt: 'b =', answer: 8, hint: '−(x − 4)² = −x² + 8x − 16.', solution: 'b = 8' },
      { prompt: 'c =', answer: -13, hint: '−16 + 3.', solution: 'c = −13  →  f(x) = −x² + 8x − 13' },
      { prompt: 'f′(2) =', answer: 4, hint: 'f′(x) = −2x + 8.', solution: 'f′(2) = 4' },
      { prompt: 'α in Grad =', answer: deg(4), tolerance: 0.06, hint: 'α = arctan f′(2).', solution: 'α ≈ 75.96°' },
      { prompt: 'v₀ = √(g / 2) · √(1 + 4²) =', answer: SQRT_G2 * Math.sqrt(17), tolerance: 0.04, hint: 'vx = √(g / 2) ≈ 2.215.', solution: 'v₀ ≈ 2.215 · 4.123 ≈ 9.13' },
    ],
    expected: { angle: deg(4), speed: SQRT_G2 * Math.sqrt(17), f: [-1, 8, -13] },
  },

  'Scheitel und Tangente': {
    skills: ['Nullstellen', 'Scheitelpunkt', 'Ableitung & Tangente', 'Wurfparabel (α, v₀)'],
    given: ['f(x) = −x² + 4x − 3', 'Start in der linken Nullstelle', 'g = 9.81'],
    sought: ['Nullstellen, Scheitelpunkt', 'Tangente t in P(3 | ?)', 'α und v₀'],
    approach: {
      question: 'Wie findest du den Scheitelpunkt mit der Ableitung?',
      options: [
        { text: 'f′(x) = 0 setzen – im Scheitel ist die Tangente waagrecht', correct: true, feedback: 'Genau. Am höchsten Punkt steigt die Kurve nicht mehr und fällt noch nicht: Steigung 0. f″ < 0 bestätigt das Maximum.' },
        { text: 'f(x) = 0 setzen', feedback: 'Das liefert die Nullstellen, also wo die Kurve die x-Achse schneidet.' },
        { text: 'f″(x) = 0 setzen', feedback: 'f″ = 0 sucht Wendepunkte. Eine Parabel hat keinen: f″ = −2 überall.' },
      ],
    },
    theory: `f′(x) gibt für jedes x die Steigung der Kurve an. Wo sie 0 ist, liegt ein Extremum; das Vorzeichen von f″ sagt, ob Maximum oder Minimum. ${THROW_THEORY}`,
    steps: [
      { prompt: 'Linke Nullstelle x =', answer: 1, hint: 'x² − 4x + 3 = (x − 1)(x − 3).', solution: 'x₁ = 1, x₂ = 3' },
      { prompt: 'x-Koordinate des Scheitels =', answer: 2, hint: 'f′(x) = −2x + 4 = 0.', solution: 'x = 2,  S(2 | 1),  f″ = −2 < 0 → Maximum' },
      { prompt: 'Steigung der Tangente in P: f′(3) =', answer: -2, hint: 'x = 3 in f′(x) = −2x + 4 einsetzen.', solution: 'f′(3) = −2' },
      { prompt: 'Achsenabschnitt b der Tangente =', answer: 6, hint: 'P(3 | 0) in y = −2x + b einsetzen.', solution: '0 = −6 + b  →  t: y = −2x + 6' },
      { prompt: 'Startwinkel α = arctan f′(1) in Grad =', answer: deg(2), tolerance: 0.06, hint: 'f′(1) = 2.', solution: 'α ≈ 63.43°' },
      { prompt: 'v₀ = √(g / 2) · √(1 + 2²) =', answer: SQRT_G2 * Math.sqrt(5), tolerance: 0.03, hint: 'vx = √(g / 2) ≈ 2.215.', solution: 'v₀ ≈ 2.215 · 2.236 ≈ 4.95' },
    ],
    expected: { angle: deg(2), speed: SQRT_G2 * Math.sqrt(5), f: [-1, 4, -3] },
  },

  'Zwei Tangenten, ein Schnittpunkt': {
    skills: ['Ableitung & Tangente', 'Nullstellen', 'Schnittpunkte'],
    given: ['f(x) = x² + 4x + 3', 'Start in der kleineren Nullstelle N₁', 'Flug geradlinig entlang der Tangente t₁'],
    sought: ['Nullstellen, f′(x)', 'Tangenten t₁ und t₂', 'Schnittpunkt T, Winkel α'],
    approach: {
      question: 'Wie stellst du die Tangente an f in einem Punkt auf?',
      options: [
        { text: 'Steigung m = f′(x₀), dann den Punkt in y = m·x + b einsetzen', correct: true, feedback: 'Genau. Die Ableitung liefert die Steigung, der Berührpunkt liefert b.' },
        { text: 'Steigung m = f(x₀)', feedback: 'f(x₀) ist die Höhe der Kurve, nicht ihre Steigung. Die Steigung ist f′(x₀).' },
        { text: 'Gerade durch beide Nullstellen', feedback: 'Das wäre eine Sekante (hier die x-Achse), keine Tangente.' },
      ],
    },
    theory: 'Die Tangente berührt die Kurve in einem Punkt und hat dort dieselbe Steigung: t(x) = f′(x₀)·(x − x₀) + f(x₀).',
    steps: [
      { prompt: 'Kleinere Nullstelle x =', answer: -3, hint: 'x² + 4x + 3 = (x + 1)(x + 3).', solution: 'x₁ = −3, x₂ = −1' },
      { prompt: 'Steigung von t₁: f′(−3) =', answer: -2, hint: 'f′(x) = 2x + 4.', solution: 'f′(−3) = −6 + 4 = −2' },
      { prompt: 'Achsenabschnitt von t₁ =', answer: -6, hint: 'N₁(−3 | 0) in y = −2x + b einsetzen.', solution: '0 = 6 + b  →  t₁: y = −2x − 6' },
      { prompt: 'Steigung von t₂: f′(0) =', answer: 4, hint: 't₂ berührt f im y-Achsenabschnitt (0 | 3).', solution: 'f′(0) = 4  →  t₂: y = 4x + 3' },
      { prompt: 'x-Koordinate von T =', answer: -1.5, hint: '−2x − 6 = 4x + 3.', solution: '−6x = 9  →  x = −1.5,  T(−1.5 | −3)' },
      { prompt: 'α = arctan(−2) in Grad =', answer: deg(-2), tolerance: 0.06, hint: 'Der Flieger folgt t₁, Steigung −2.', solution: 'α ≈ −63.43°' },
    ],
    expected: { angle: deg(-2), f: [0, -2, -6] },
  },
};
