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
  | 'Ableitung & Tangente'
  | 'Kurvendiskussion'
  | 'Optimierung'
  | 'Beschreibende Statistik'
  | 'Regression & Korrelation'
  | 'Kombinatorik'
  | 'Wahrscheinlichkeit & Verteilungen';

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
  'Kurvendiskussion',
  'Optimierung',
  'Beschreibende Statistik',
  'Regression & Korrelation',
  'Kombinatorik',
  'Wahrscheinlichkeit & Verteilungen',
];

/**
 * Skills that are about operating the simulation rather than the exam
 * curriculum. In the student profile they are neither asked nor measured.
 */
export const PHYSICS_SKILLS: Skill[] = ['Wurfparabel (α, v₀)', 'Spiegelung'];

/** Topics of the module that have no exercises yet. */
export const PLANNED_SKILLS = ['Funktionsscharen & Ortskurven', 'Machine Learning'];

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
      {
        prompt: 'Δy = y_B − y_A =',
        why: 'Damit der Flieger genau im Ziel B ankommt, musst du zuerst wissen, wie viel höher oder tiefer B als der Startpunkt A liegt. Dieser Höhenunterschied ist die senkrechte Seite des Steigungsdreiecks.',
        formula: 'Δy = y_B − y_A',
        values: { head: ['Punkt', 'x', 'y'], rows: [['A (Startpunkt)', round(ax), round(ay)], ['B (Ziel)', round(bx), round(by)]] },
        answer: by - ay, hint: 'Höhenunterschied: y-Wert des Ziels minus y-Wert des Starts.', solution: `Δy = ${by} − ${ay} = ${by - ay}`,
      },
      {
        prompt: 'Δx = x_B − x_A =',
        visual: { kind: 'triangle', from: [ax, ay], to: [bx, by] },
        why: 'Jetzt brauchst du die waagrechte Seite des Steigungsdreiecks: wie weit das Ziel rechts vom Start liegt. Rechne in derselben Reihenfolge wie bei Δy (Ziel minus Start), sonst kippt das Vorzeichen der Steigung.',
        formula: 'Δx = x_B − x_A',
        values: { head: ['Punkt', 'x', 'y'], rows: [['A (Startpunkt)', round(ax), round(ay)], ['B (Ziel)', round(bx), round(by)]] },
        answer: bx - ax, hint: 'Gleiche Reihenfolge wie bei Δy: Ziel minus Start.', solution: `Δx = ${bx} − ${ax} = ${bx - ax}`,
      },
      {
        prompt: 'm = Δy / Δx =',
        key: true,
        why: 'Die Steigung sagt, wie steil der Flieger fliegen muss: wie viel er pro Schritt nach rechts steigt. Da du beide Seiten des Steigungsdreiecks kennst, teilst du die Höhe durch die Breite.',
        formula: 'm = Δy / Δx',
        values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['Δy', round(by - ay), 'aus Schritt 1'], ['Δx', round(bx - ax), 'aus Schritt 2']] },
        answer: m, hint: 'Teile die beiden Werte von eben.', solution: `m = ${by - ay} / ${bx - ax} = ${round(m)}`,
      },
      {
        prompt: 'b = y_A − m·x_A =',
        key: true,
        visual: { kind: 'line', m, b, from: ax, to: bx, label: `f: y = ${lineTerm(m, b)}` },
        why: 'Die Steigung allein legt die Bahn noch nicht fest – alle parallelen Geraden haben dieselbe. Damit die Bahn wirklich im Startpunkt A beginnt, muss A die Geradengleichung erfüllen; daraus folgt b.',
        formula: 'y_A = m·x_A + b  ⇒  b = y_A − m·x_A',
        values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m', round(m), 'aus Schritt 3'], ['x_A', round(ax), 'Startpunkt A'], ['y_A', round(ay), 'Startpunkt A']] },
        answer: b, hint: 'Setze A in y = m·x + b ein und löse nach b auf.', solution: `b = ${ay} − ${round(m)}·${ax} = ${round(b)}`,
      },
      {
        prompt: 'α = arctan(m) in Grad =',
        // the Steigungswinkel of a line is curriculum (FHNW linear functions)
        key: true,
        visual: { kind: 'angle', x: ax, y: ay, degrees: deg(m), label: `α ≈ ${deg(m).toFixed(2)}°` },
        why: 'Der Winkel fehlt noch für den Wurf: Die Schleuder wird mit einem Winkel eingestellt, nicht mit einer Steigung. Im Steigungsdreieck ist tan α = Δy / Δx = m, also holt die Umkehrfunktion arctan den Winkel zurück.',
        formula: 'tan α = m  ⇒  α = arctan(m)',
        values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m', round(m), 'aus Schritt 3']] },
        answer: deg(m), tolerance: 0.06, hint: 'Taschenrechner auf DEG stellen, dann tan⁻¹(m).', solution: `α = arctan(${round(m)}) ≈ ${deg(m).toFixed(2)}°`,
      },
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
    given: [`${names[0]}(x) = ${lineTerm(m1, b1)}`, `${names[1]}(x) = ${lineTerm(m2, b2)}`, `Startpunkt A(${ax} | ${ay})`],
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
      {
        prompt: 'x-Koordinate von S =',
        key: true,
        why: `Die Zielscheibe sitzt dort, wo sich ${names[0]} und ${names[1]} kreuzen. In diesem Punkt haben beide Geraden bei gleichem x dieselbe Höhe – deshalb setzt du die beiden Funktionsterme gleich und löst nach x auf.`,
        formula: `${names[0]}(x) = ${names[1]}(x)  ⇒  m₁·x + b₁ = m₂·x + b₂  ⇒  x = (b₂ − b₁) / (m₁ − m₂)`,
        values: { head: ['Gerade', 'Steigung m', 'Achsenabschnitt b'], rows: [[names[0], round(m1), round(b1)], [names[1], round(m2), round(b2)]] },
        answer: xs, hint: `Löse ${lineTerm(m1, b1)} = ${lineTerm(m2, b2)}: alle x nach links, Zahlen nach rechts.`, solution: `${round(m1 - m2)}x = ${round(b2 - b1)}  →  x = ${round(xs)}`,
      },
      {
        prompt: 'y-Koordinate von S =',
        key: true,
        visual: { kind: 'point', x: xs, y: ys, label: `S(${round(xs)} | ${round(ys)})` },
        why: 'Um auf S zu zielen, brauchst du auch seine Höhe. Weil S auf beiden Geraden liegt, darfst du das gefundene x in eine beliebige der beiden einsetzen – beide liefern dasselbe y.',
        formula: `y_S = ${names[0]}(x_S) = m₁·x_S + b₁`,
        values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['x_S', round(xs), 'aus Schritt 1'], ['m₁', round(m1), `Steigung von ${names[0]}`], ['b₁', round(b1), `Achsenabschnitt von ${names[0]}`]] },
        answer: ys, hint: 'Setze x in eine der beiden Geraden ein.', solution: `y = ${round(m1)}·${round(xs)} + ${round(b1)} = ${round(ys)}`,
      },
      {
        prompt: 'Steigung der Geraden durch A und S: m =',
        visual: { kind: 'line', m, b, from: ax, to: xs, label: `f: y = ${lineTerm(m, b)}` },
        why: 'Jetzt möchtest du wissen, wie steil der Flieger fliegen muss, um von A nach S zu gelangen. Da du zwei Punkte kennst und die Steigung suchst, verwendest du die Steigungsformel.',
        formula: 'm = (y_S − y_A) / (x_S − x_A)',
        values: { head: ['Punkt', 'x', 'y'], rows: [['A (Startpunkt)', round(ax), round(ay)], ['S (aus Schritt 1 und 2)', round(xs), round(ys)]] },
        answer: m, hint: 'm = Δy / Δx mit den Punkten A und S.', solution: `m = (${round(ys)} − ${ay}) / (${round(xs)} − ${ax}) = ${round(m)}`,
      },
      {
        prompt: 'α = arctan(m) in Grad =',
        // only the launch angle: the curriculum content is the intersection S
        kind: 'physics',
        visual: { kind: 'angle', x: ax, y: ay, degrees: deg(m), label: `α ≈ ${deg(m).toFixed(2)}°` },
        why: 'Der Winkel fehlt noch für den Wurf: Die Schleuder wird mit α eingestellt, nicht mit m. Weil die Steigung der Tangens des Steigungswinkels ist, liefert arctan den Winkel.',
        formula: 'tan α = m  ⇒  α = arctan(m)',
        values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m', round(m), 'aus Schritt 3']] },
        answer: deg(m), tolerance: 0.06, hint: 'Taschenrechner auf DEG, dann tan⁻¹(m).', solution: `α ≈ ${deg(m).toFixed(2)}°`,
      },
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
      {
        prompt: 'a =',
        key: true,
        visual: { kind: 'parabola', a, b: -2 * a * sx, c: a * sx * sx + sy, from: ax, to: 2 * sx - ax, label: `f(x) = ${round(a)}·(x − ${sx})² + ${sy}` },
        why: 'Die Kugel soll ihren höchsten Punkt genau in S erreichen. In der Scheitelpunktform steckt S schon drin, unbekannt ist nur die Öffnung a – und die legt der Startpunkt A fest, weil die Bahn durch ihn gehen muss (Punktprobe).',
        formula: 'f(x_A) = y_A:  y_A = a·(x_A − x_S)² + y_S  ⇒  a = (y_A − y_S) / (x_A − x_S)²',
        values: { head: ['Punkt', 'x', 'y'], rows: [['A (Startpunkt)', round(ax), round(ay)], ['S (Scheitelpunkt)', round(sx), round(sy)]] },
        answer: a, tolerance: Math.abs(a) * 0.01, hint: `Setze A ein: ${ay} = a·(${ax} − ${sx})² + ${sy}.`, solution: `${(sx - ax) ** 2}·a = ${ay - sy}  →  a = ${round(a, 4)}`,
      },
      {
        prompt: `f′(${ax}) = 2a·(${ax} − ${sx}) =`,
        visual: { kind: 'line', m: slope, b: ay - slope * ax, from: ax, to: ax + (sx - ax) / 2, label: `Tangente: y = ${lineTerm(slope, ay - slope * ax)}` },
        why: 'Für den Abwurf musst du wissen, in welche Richtung die Kugel in A losfliegt. Diese Richtung ist die Steigung der Tangente in A, also die Ableitung der Flugbahn an der Stelle x_A.',
        formula: 'f(x) = a·(x − x_S)² + y_S  ⇒  f′(x) = 2a·(x − x_S)  (Kettenregel)',
        values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', round(a), 'aus Schritt 1'], ['x_A', round(ax), 'Startpunkt A'], ['x_S', round(sx), 'Scheitelpunkt S']] },
        answer: slope, hint: 'Ableitung der Scheitelpunktform: f′(x) = 2a·(x − xs).', solution: `f′(${ax}) = 2·(${round(a, 4)})·(${ax - sx}) = ${round(slope)}`,
      },
      {
        prompt: 'α = arctan f′(x_A) in Grad =',
        kind: 'physics',
        visual: { kind: 'angle', x: ax, y: ay, degrees: deg(slope), label: `α ≈ ${deg(slope).toFixed(2)}°` },
        why: 'Der Winkel fehlt noch für den Wurf. Die Startsteigung ist der Tangens des Abwurfwinkels, also gewinnst du α mit der Umkehrfunktion arctan.',
        formula: 'tan α = f′(x_A)  ⇒  α = arctan f′(x_A)',
        values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['f′(x_A)', round(slope), 'aus Schritt 2']] },
        answer: deg(slope), tolerance: 0.06, hint: 'Die Startsteigung ist tan α.', solution: `α ≈ ${deg(slope).toFixed(2)}°`,
      },
      {
        prompt: 'vx = √(g / (−2a)) =',
        kind: 'physics',
        why: 'Jetzt geht es um die Stärke des Wurfs. Wie weit sich die Wurfparabel öffnet, hängt nur von g und der waagrechten Geschwindigkeit vx ab – je schneller nach vorne, desto flacher die Bahn. Darum löst du diese Beziehung nach vx auf.',
        formula: 'a = −g / (2·vx²)  ⇒  vx = √(g / (−2a))',
        values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['g', round(g), 'Erdbeschleunigung'], ['a', round(a), 'aus Schritt 1']] },
        answer: vx, tolerance: 0.03, hint: 'Aus a = −g / (2·vx²) nach vx auflösen.', solution: `vx = √(${g} / ${round(-2 * a, 4)}) ≈ ${vx.toFixed(2)}`,
      },
      {
        prompt: 'v₀ = vx · √(1 + f′(x_A)²) =',
        kind: 'physics',
        why: 'Die Schleuder braucht die gesamte Abwurfgeschwindigkeit, nicht nur den waagrechten Anteil. vx und der senkrechte Anteil vy = vx·f′(x_A) bilden ein rechtwinkliges Dreieck; v₀ ist seine Hypotenuse (Pythagoras).',
        formula: 'v₀ = √(vx² + vy²) = vx·√(1 + f′(x_A)²)',
        values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['vx', round(vx, 2), 'aus Schritt 4'], ['f′(x_A)', round(slope), 'aus Schritt 2']] },
        answer: v0, tolerance: 0.04, hint: 'Das ist dasselbe wie vx / cos α.', solution: `v₀ ≈ ${vx.toFixed(2)} · ${Math.hypot(1, slope).toFixed(4)} ≈ ${v0.toFixed(2)}`,
      },
    ],
    expected: { angle: deg(slope), speed: v0, f: [a, -2 * a * sx, a * sx * sx + sy] },
  };
}

/** "0.5x + 1" or "−0.3333x − 2" – a line term with Unicode minus signs. */
function lineTerm(m: number, b: number): string {
  return `${round(m)}x ${b < 0 ? '−' : '+'} ${round(Math.abs(b))}`;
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
    transfer: true,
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
      { prompt: 'x-Koordinate von B′ =', visual: { kind: 'point', x: 40, y: 12, label: 'B′(40 | 12)' }, why: 'Der direkte Weg zur Zielscheibe ist versperrt, also nutzt du die Wand als Bande. Weil Einfallswinkel = Ausfallswinkel gilt, darfst du B an der Wand spiegeln: B′ liegt gleich weit hinter der Wand wie B davor, auf derselben Höhe.', formula: 'x_B′ = x_W + (x_W − x_B) = 2·x_W − x_B,   y_B′ = y_B', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['x_W (Wand)', '30', 'Umkehrpunkt des Mittelpunkts'], ['x_B', '20', 'Ziel B'], ['y_B', '12', 'Ziel B']] }, answer: 40, hint: 'B ist 10 Einheiten vor der Wand (x = 30). B′ liegt gleich weit dahinter.', solution: 'x = 30 + (30 − 20) = 40  →  B′(40 | 12)' },
      { prompt: 'm = Δy / Δx (von A nach B′) =', key: true, visual: { kind: 'triangle', from: [4, 3], to: [40, 12] }, why: 'Jetzt zielst du so, als wäre die Wand ein Fenster und B′ das Ziel. Für die Gerade von A nach B′ brauchst du ihre Steigung – bei zwei bekannten Punkten liefert sie die Steigungsformel.', formula: 'm = (y_B′ − y_A) / (x_B′ − x_A)', values: { head: ['Punkt', 'x', 'y'], rows: [['A (Startpunkt)', '4', '3'], ['B′ (aus Schritt 1)', '40', '12']] }, answer: 0.25, hint: 'Δy = 12 − 3, Δx = 40 − 4.', solution: 'm = 9 / 36 = 0.25' },
      { prompt: 'b =', key: true, answer: 2, visual: { kind: 'line', m: 0.25, b: 2, from: 4, to: 40, label: 'f: y = 0.25x + 2' }, why: 'Damit die Bahn wirklich in A startet, muss A die Geradengleichung erfüllen. Mit der bekannten Steigung bleibt nur der Achsenabschnitt b als Unbekannte.', formula: 'y_A = m·x_A + b  ⇒  b = y_A − m·x_A', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m', '0.25', 'aus Schritt 2'], ['x_A', '4', 'Startpunkt A'], ['y_A', '3', 'Startpunkt A']] }, hint: 'A einsetzen: 3 = 0.25·4 + b.', solution: 'b = 3 − 1 = 2' },
      { prompt: 'Aufprallhöhe f(30) =', visual: { kind: 'point', x: 30, y: 9.5, label: 'Aufprall (30 | 9.5)' }, why: 'Zur Kontrolle willst du wissen, auf welcher Höhe der Radiergummi die Wand trifft. Bis zur Wand fliegt er auf der Geraden f, also setzt du die Wandposition in f ein.', formula: 'Aufprallhöhe = f(x_W) = m·x_W + b', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m', '0.25', 'aus Schritt 2'], ['b', '2', 'aus Schritt 3'], ['x_W', '30', 'Wand']] }, answer: 9.5, hint: 'f(x) = 0.25x + 2.', solution: 'f(30) = 7.5 + 2 = 9.5' },
      { prompt: 'α in Grad =', kind: 'physics', answer: deg(0.25), visual: { kind: 'angle', x: 4, y: 3, degrees: deg(0.25), label: 'α ≈ 14.04°' }, why: 'Der Winkel fehlt noch für den Wurf: Die Schleuder wird mit einem Winkel eingestellt. Weil die Steigung der Tangens des Steigungswinkels ist, holst du α mit arctan zurück.', formula: 'tan α = m  ⇒  α = arctan(m)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m', '0.25', 'aus Schritt 2']] }, tolerance: 0.06, hint: 'α = arctan(0.25).', solution: 'α ≈ 14.04°' },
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
      { prompt: '(28 − 4)² =', why: 'Damit die Kugel im Mülleimer landet, muss die Bahn durch K gehen. Setzt du x = 28 in f ein, taucht der waagrechte Abstand zum Startpunkt im Quadrat auf – den rechnest du zuerst separat aus.', formula: '(x_K − x_A)²', values: { head: ['Punkt', 'x', 'y'], rows: [['A (Startpunkt)', '4', '3'], ['K (Öffnung)', '28', '1.6']] }, answer: 576, hint: '24 im Quadrat.', solution: '24² = 576' },
      { prompt: 'k =', key: true, answer: 25.4 / 576, visual: { kind: 'parabola', a: -25.4 / 576, b: 1 + (8 * 25.4) / 576, c: -1 - (16 * 25.4) / 576, from: 4, to: 28, label: 'f(x) = 3 + (x − 4) − 0.0441·(x − 4)²' }, why: 'Jetzt machst du die Punktprobe: f(28) muss genau die Höhe der Öffnung ergeben. Weil k die einzige Unbekannte ist, entsteht eine lineare Gleichung, die du nach k auflöst.', formula: 'f(x_K) = y_K:  3 + (x_K − 4) − k·(x_K − 4)² = y_K  ⇒  k = (3 + (x_K − 4) − y_K) / (x_K − 4)²', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['x_K − 4', '24', 'Abstand zu A'], ['(x_K − 4)²', '576', 'aus Schritt 1'], ['y_K', '1.6', 'Öffnung K']] }, tolerance: 0.0003, hint: '3 + 24 − 576k = 1.6 nach k auflösen.', solution: '576k = 25.4  →  k ≈ 0.0441' },
      { prompt: 'v₀ = √(g / k) =', kind: 'physics', why: 'Der Winkel ist fest, die Schleuder braucht nur noch die Abwurfgeschwindigkeit. k hängt über k = g / v₀² direkt mit v₀ zusammen, also stellst du diese Beziehung nach v₀ um.', formula: 'k = g / v₀²  ⇒  v₀ = √(g / k)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['g', '9.81', 'Erdbeschleunigung'], ['k', '≈ 0.0441', 'aus Schritt 2']] }, answer: Math.sqrt(G / (25.4 / 576)), tolerance: 0.04, hint: 'k = g / v₀² umstellen. g = 9.81.', solution: 'v₀ = √(9.81 / 0.0441) ≈ 14.92' },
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
      { prompt: '(20 − 4)² =', why: 'Damit der Flieger die Zielscheibe trifft, muss die Bahn durch B gehen. Beim Einsetzen von x = 20 brauchst du den waagrechten Abstand zum Abwurfpunkt im Quadrat.', formula: '(x_B − x_A)²', values: { head: ['Punkt', 'x', 'y'], rows: [['A (Abwurfpunkt)', '4', '3'], ['B (Ziel)', '20', '1.6']] }, answer: 256, hint: '16 im Quadrat.', solution: '16² = 256' },
      { prompt: 'k =', key: true, answer: 1.4 / 256, visual: { kind: 'parabola', a: -1.4 / 256, b: (8 * 1.4) / 256, c: 3 - (16 * 1.4) / 256, from: 4, to: 20, label: 'f(x) = 3 − 0.00547·(x − 4)²' }, why: 'Mit der Punktprobe f(20) = 1.6 legst du fest, wie stark die Bahn bis zum Ziel absinkt. k ist die einzige Unbekannte, also löst du die Gleichung nach k auf.', formula: 'f(x_B) = y_B:  3 − k·(x_B − 4)² = y_B  ⇒  k = (3 − y_B) / (x_B − 4)²', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['(x_B − 4)²', '256', 'aus Schritt 1'], ['y_A', '3', 'Abwurfhöhe'], ['y_B', '1.6', 'Ziel B']] }, tolerance: 0.00004, hint: '3 − 256k = 1.6 nach k auflösen.', solution: '256k = 1.4  →  k ≈ 0.00547' },
      { prompt: 'v₀ = √(g / (2k)) =', kind: 'physics', why: 'Beim waagrechten Wurf ist die ganze Abwurfgeschwindigkeit waagrecht, und k = g / (2·v₀²) verbindet sie mit der Krümmung der Bahn. Nach v₀ umgestellt, erhältst du die Geschwindigkeit für die Schleuder.', formula: 'k = g / (2·v₀²)  ⇒  v₀ = √(g / (2k))', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['g', '2.4525', 'Papierflieger (¼ von 9.81)'], ['k', '≈ 0.00547', 'aus Schritt 2']] }, answer: Math.sqrt(2.4525 / (2 * (1.4 / 256))), tolerance: 0.04, hint: 'g = 2.4525 (ein Viertel von 9.81).', solution: 'v₀ = √(2.4525 / 0.010938) ≈ 14.97' },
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
      { prompt: 'k =', key: true, answer: 21 / 324, why: 'Die Kugel muss in P am richtigen Ort UND in Rollenrichtung fliegen – zwei Bedingungen für die zwei Unbekannten m und k. Du stellst die Steigungsbedingung nach m um und setzt sie in die Ortsbedingung ein (Einsetzverfahren), dann bleibt nur k.', formula: 'I: f(22) = 3 + 18m − 324k = 6   II: f′(22) = m − 2k·(22 − 4) = −1', values: { head: ['Bedingung', 'Bedeutung'], rows: [['f(22) = 6', 'P liegt auf der Flugbahn'], ['f′(22) = −1', 'Flugrichtung = Steigung der Rolle t'], ['f′(x) = m − 2k·(x − 4)', 'Ableitung des Ansatzes']] }, tolerance: 0.0004, hint: 'f′(22) = m − 36k = −1 → m = 36k − 1. Einsetzen in 3 + 18m − 324k = 6.', solution: '648k − 18 − 324k = 3  →  324k = 21  →  k ≈ 0.0648' },
      { prompt: 'm = 36k − 1 =', key: true, visual: { kind: 'parabola', a: -21 / 324, b: 4 / 3 + (8 * 21) / 324, c: 3 - 16 / 3 - (16 * 21) / 324, from: 4, to: 22, label: 'f(x) = 3 + 4/3·(x − 4) − 0.0648·(x − 4)²' }, why: 'Mit k ist die zweite Unbekannte schnell gefunden: Du setzt k in die nach m umgestellte Steigungsbedingung II ein.', formula: 'II: m − 36k = −1  ⇒  m = 36k − 1', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['k', '21/324 ≈ 0.0648', 'aus Schritt 1']] }, answer: 4 / 3, tolerance: 0.006, hint: 'k von eben einsetzen.', solution: 'm = 36·(21/324) − 1 = 4/3 ≈ 1.3333' },
      { prompt: 'α = arctan(m) in Grad =', kind: 'physics', answer: deg(4 / 3), visual: { kind: 'angle', x: 4, y: 3, degrees: deg(4 / 3), label: 'α ≈ 53.13°' }, why: 'Im Ansatz ist m genau die Steigung im Startpunkt, denn f′(4) = m. Für die Schleuder brauchst du daraus den Abwurfwinkel.', formula: 'f′(4) = m = tan α  ⇒  α = arctan(m)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m', '4/3', 'aus Schritt 2']] }, tolerance: 0.06, hint: 'm ist die Startsteigung f′(4).', solution: 'α ≈ 53.13°' },
      { prompt: 'vx = √(g / (2k)) =', kind: 'physics', why: 'Jetzt geht es um die Wurfstärke. Der Faktor vor (x − 4)² ist −k, und für jede Wurfparabel gilt: Öffnung = −g / (2·vx²). Daraus löst du die waagrechte Geschwindigkeit vx.', formula: 'k = g / (2·vx²)  ⇒  vx = √(g / (2k))', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['g', '9.81', 'Erdbeschleunigung'], ['k', '≈ 0.0648', 'aus Schritt 1']] }, answer: Math.sqrt(G / (2 * (21 / 324))), tolerance: 0.03, hint: 'k = g / (2·vx²), g = 9.81.', solution: 'vx ≈ 8.70' },
      { prompt: 'v₀ = vx · √(1 + m²) =', kind: 'physics', why: 'Die Schleuder braucht die gesamte Abwurfgeschwindigkeit. vx und der senkrechte Anteil vy = vx·m bilden ein rechtwinkliges Dreieck, v₀ ist seine Hypotenuse (Pythagoras).', formula: 'v₀ = √(vx² + vy²) = vx·√(1 + m²)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['vx', '≈ 8.70', 'aus Schritt 4'], ['m', '4/3', 'aus Schritt 2']] }, answer: Math.sqrt(G / (2 * (21 / 324))) * (5 / 3), tolerance: 0.04, hint: '√(1 + (4/3)²) = 5/3.', solution: 'v₀ ≈ 8.70 · 1.6667 ≈ 14.50' },
    ],
    expected: { angle: deg(4 / 3), speed: Math.sqrt(G / (2 * (21 / 324))) * (5 / 3), f: [-21 / 324, 4 / 3 + (8 * 21) / 324, 3 - 16 / 3 - (16 * 21) / 324] },
  },

  // ── based on the FHNW exercise sheets ──
  'Steigung aus zwei Punkten': (() => {
    const lesson = lineLesson(-3, 3, 3, 1);
    lesson.skills = ['Steigung & Geradengleichung', 'Nullstellen'];
    lesson.sought = ['Steigung m und Achsenabschnitt b', 'Nullstelle von f', 'Winkel α'];
    lesson.steps.splice(4, 0, { prompt: 'Nullstelle: x =', key: true, visual: { kind: 'point', x: 6, y: 0, label: 'N(6 | 0)' }, why: 'Die zweite Zielscheibe hängt dort, wo die Flugbahn die x-Achse kreuzt. Dort ist die Höhe 0, also setzt du f(x) = 0 und löst die lineare Gleichung nach x auf.', formula: 'f(x) = m·x + b = 0  ⇒  x = −b / m', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m', '−1/3', 'aus Schritt 3'], ['b', '2', 'aus Schritt 4']] }, answer: 6, hint: 'f(x) = 0 setzen: −x/3 + 2 = 0.', solution: 'x/3 = 2  →  x = 6' });
    // the exercise asks for m, f and the root – here α is only the launch angle
    const angle = lesson.steps[5];
    angle.kind = 'physics';
    delete angle.key;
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
      { prompt: 'a =', key: true, answer: -1, why: 'Damit die Kugel durch A, B und C fliegt, müssen alle drei Punkte die Gleichung f(x) = ax² + bx + c erfüllen – das gibt drei Gleichungen für drei Unbekannte. Durch Subtrahieren eliminierst du zuerst c und dann b, bis nur a übrig bleibt.', formula: 'I: a + b + c = 0   II: 9a + 3b + c = 2   III: 25a + 5b + c = −4', values: { head: ['Punkt', 'x', 'y'], rows: [['A (Start)', '1', '0'], ['B (Zielscheibe)', '3', '2'], ['C (Mülleimer)', '5', '−4']] }, hint: 'II − I: 8a + 2b = 2.  III − II: 16a + 2b = −6.  Subtrahieren.', solution: '8a = −8  →  a = −1' },
      { prompt: 'b =', key: true, answer: 5, why: 'Mit a kennst du eine Unbekannte. Setzt du sie in eine Gleichung ein, in der c schon eliminiert ist, bleibt nur noch b.', formula: 'II − I:  8a + 2b = 2  ⇒  b = (2 − 8a) / 2', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', '−1', 'aus Schritt 1']] }, hint: 'a in 8a + 2b = 2 einsetzen.', solution: '−8 + 2b = 2  →  b = 5' },
      { prompt: 'c =', key: true, answer: -4, visual: { kind: 'parabola', a: -1, b: 5, c: -4, from: 1, to: 5, label: 'f(x) = −x² + 5x − 4' }, why: 'Zum Schluss fehlt noch c. Jede der drei Ausgangsgleichungen eignet sich; Gleichung I aus Punkt A ist die einfachste.', formula: 'I: a + b + c = 0  ⇒  c = −a − b', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', '−1', 'aus Schritt 1'], ['b', '5', 'aus Schritt 2']] }, hint: 'a und b in I: a + b + c = 0 einsetzen.', solution: 'c = −(−1 + 5) = −4' },
      { prompt: 'x-Koordinate des Scheitels =', answer: 2.5, visual: { kind: 'point', x: 2.5, y: 2.25, label: 'S(2.5 | 2.25)' }, why: 'Der Scheitel ist der höchste Punkt der Flugbahn – dort muss die Kugel über alle Hindernisse kommen. Weil die Tangente dort waagrecht ist, liefert f′(x) = 0 die Scheitelstelle.', formula: 'f′(x) = 2ax + b = 0  ⇒  x_S = −b / (2a)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', '−1', 'aus Schritt 1'], ['b', '5', 'aus Schritt 2']] }, hint: 'xs = −b / (2a), oder die Mitte der Nullstellen 1 und 4.', solution: 'xs = −5 / −2 = 2.5,  S(2.5 | 2.25)' },
      { prompt: 'f′(1) =', visual: { kind: 'line', m: 3, b: -3, from: 1, to: 2, label: 't: y = 3x − 3' }, why: 'Die Kugel startet in A. Ihre Startrichtung ist die Steigung der Flugbahn dort, also die Ableitung an der Stelle x_A.', formula: 'f(x) = ax² + bx + c  ⇒  f′(x) = 2ax + b', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', '−1', 'aus Schritt 1'], ['b', '5', 'aus Schritt 2'], ['x_A', '1', 'Startpunkt A']] }, answer: 3, hint: 'f′(x) = 2ax + b = −2x + 5.', solution: 'f′(1) = −2 + 5 = 3' },
      { prompt: 'α = arctan f′(1) in Grad =', kind: 'physics', visual: { kind: 'angle', x: 1, y: 0, degrees: deg(3), label: 'α ≈ 71.57°' }, why: 'Der Winkel fehlt noch für den Wurf. Die Startsteigung ist der Tangens des Abwurfwinkels, also holst du α mit arctan zurück.', formula: 'tan α = f′(x_A)  ⇒  α = arctan f′(x_A)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['f′(1)', '3', 'aus Schritt 5']] }, answer: deg(3), tolerance: 0.06, hint: 'Startsteigung = tan α.', solution: 'α ≈ 71.57°' },
      { prompt: 'v₀ = √(g / 2) · √(1 + 3²) =', kind: 'physics', why: 'Jetzt fehlt die Wurfstärke. Die Öffnung a verrät über a = −g / (2·vx²) die waagrechte Geschwindigkeit; v₀ ist dann die Hypotenuse aus vx und vy = vx·f′(x_A).', formula: 'vx = √(g / (−2a)),   v₀ = vx·√(1 + f′(x_A)²)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['g', '9.81', 'Erdbeschleunigung'], ['a', '−1', 'aus Schritt 1'], ['f′(1)', '3', 'aus Schritt 5']] }, answer: SQRT_G2 * Math.sqrt(10), tolerance: 0.03, hint: 'vx = √(g / (−2a)) mit a = −1.', solution: 'v₀ ≈ 2.215 · 3.162 ≈ 7.00' },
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
      { prompt: 'b =', key: true, answer: 8, why: 'Die Kugel soll ihren höchsten Punkt genau über dem Bücherstapel in S haben. Mit a und S schreibst du sofort die Scheitelpunktform hin; ausmultipliziert und mit −x² + bx + c verglichen, liefert sie b.', formula: 'a·(x − x_S)² + y_S = ax² − 2a·x_S·x + (a·x_S² + y_S)  ⇒  b = −2a·x_S', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', '−1', 'gegeben'], ['x_S', '4', 'Scheitelpunkt S'], ['y_S', '3', 'Scheitelpunkt S']] }, hint: '−(x − 4)² = −x² + 8x − 16.', solution: 'b = 8' },
      { prompt: 'c =', key: true, answer: -13, visual: { kind: 'parabola', a: -1, b: 8, c: -13, from: 2, to: 6, label: 'f(x) = −x² + 8x − 13' }, why: 'Beim Koeffizientenvergleich bleibt noch das konstante Glied übrig – das ist c.', formula: 'c = a·x_S² + y_S', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', '−1', 'gegeben'], ['x_S', '4', 'Scheitelpunkt S'], ['y_S', '3', 'Scheitelpunkt S']] }, hint: '−16 + 3.', solution: 'c = −13  →  f(x) = −x² + 8x − 13' },
      { prompt: 'f′(2) =', visual: { kind: 'line', m: 4, b: -9, from: 2, to: 3, label: 't: y = 4x − 9' }, why: 'Die Kugel startet in A. In welche Richtung sie losfliegt, sagt die Steigung der Flugbahn dort – also die Ableitung an der Stelle x_A.', formula: 'f(x) = ax² + bx + c  ⇒  f′(x) = 2ax + b', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', '−1', 'gegeben'], ['b', '8', 'aus Schritt 1'], ['x_A', '2', 'Startpunkt A']] }, answer: 4, hint: 'f′(x) = −2x + 8.', solution: 'f′(2) = 4' },
      { prompt: 'α in Grad =', kind: 'physics', answer: deg(4), visual: { kind: 'angle', x: 2, y: -1, degrees: deg(4), label: 'α ≈ 75.96°' }, why: 'Der Winkel fehlt noch für den Wurf. Die Startsteigung ist der Tangens des Abwurfwinkels, also holst du α mit arctan zurück.', formula: 'tan α = f′(x_A)  ⇒  α = arctan f′(x_A)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['f′(2)', '4', 'aus Schritt 3']] }, tolerance: 0.06, hint: 'α = arctan f′(2).', solution: 'α ≈ 75.96°' },
      { prompt: 'v₀ = √(g / 2) · √(1 + 4²) =', kind: 'physics', why: 'Jetzt fehlt die Wurfstärke. Die Öffnung a liefert über a = −g / (2·vx²) die waagrechte Geschwindigkeit; v₀ ist die Hypotenuse aus vx und vy = vx·f′(x_A).', formula: 'vx = √(g / (−2a)),   v₀ = vx·√(1 + f′(x_A)²)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['g', '9.81', 'Erdbeschleunigung'], ['a', '−1', 'gegeben'], ['f′(2)', '4', 'aus Schritt 3']] }, answer: SQRT_G2 * Math.sqrt(17), tolerance: 0.04, hint: 'vx = √(g / 2) ≈ 2.215.', solution: 'v₀ ≈ 2.215 · 4.123 ≈ 9.13' },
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
      { prompt: 'Linke Nullstelle x =', visual: { kind: 'point', x: 1, y: 0, label: 'N₁(1 | 0)' }, why: 'Die Kugel startet in der linken Nullstelle, also dort, wo die Bahn die Höhe 0 hat. Du setzt f(x) = 0; für diese quadratische Gleichung hilft Faktorisieren oder die Mitternachtsformel.', formula: 'ax² + bx + c = 0  ⇒  x₁,₂ = (−b ± √(b² − 4ac)) / (2a)', values: { head: ['Koeffizient', 'Wert'], rows: [['a', '−1'], ['b', '4'], ['c', '−3']] }, answer: 1, hint: 'x² − 4x + 3 = (x − 1)(x − 3).', solution: 'x₁ = 1, x₂ = 3' },
      { prompt: 'x-Koordinate des Scheitels =', key: true, answer: 2, visual: { kind: 'point', x: 2, y: 1, label: 'S(2 | 1)' }, why: 'Die Zielscheibe hängt im Scheitelpunkt. Dort steigt die Bahn nicht mehr und fällt noch nicht – die Tangente ist waagrecht, also suchst du die Stelle mit f′(x) = 0.', formula: 'f′(x) = 2ax + b = 0  ⇒  x_S = −b / (2a)', values: { head: ['Koeffizient', 'Wert'], rows: [['a', '−1'], ['b', '4']] }, hint: 'f′(x) = −2x + 4 = 0.', solution: 'x = 2,  S(2 | 1),  f″ = −2 < 0 → Maximum' },
      { prompt: 'Steigung der Tangente in P: f′(3) =', key: true, why: 'In P muss die Kugel genau in Richtung der Röhre fliegen. Die Röhre liegt auf der Tangente, und deren Steigung ist die Ableitung an der Berührstelle.', formula: 'm_t = f′(x_P)  mit  f′(x) = 2ax + b', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', '−1', 'aus f(x)'], ['b', '4', 'aus f(x)'], ['x_P', '3', 'Berührpunkt P']] }, answer: -2, hint: 'x = 3 in f′(x) = −2x + 4 einsetzen.', solution: 'f′(3) = −2' },
      { prompt: 'Achsenabschnitt b der Tangente =', key: true, visual: { kind: 'line', m: -2, b: 6, from: 2.5, to: 4, label: 't: y = −2x + 6' }, why: 'Die Steigung allein legt die Tangente nicht fest – sie muss auch durch P gehen. P ist die rechte Nullstelle aus Schritt 1, seine Höhe ist also 0.', formula: 'y_P = m_t·x_P + b  ⇒  b = y_P − m_t·x_P', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m_t', '−2', 'aus Schritt 3'], ['x_P', '3', 'Berührpunkt P'], ['y_P', '0', 'f(3), rechte Nullstelle aus Schritt 1']] }, answer: 6, hint: 'P(3 | 0) in y = −2x + b einsetzen.', solution: '0 = −6 + b  →  t: y = −2x + 6' },
      { prompt: 'Startwinkel α = arctan f′(1) in Grad =', kind: 'physics', visual: { kind: 'angle', x: 1, y: 0, degrees: deg(2), label: 'α ≈ 63.43°' }, why: 'Der Winkel fehlt noch für den Wurf. Die Kugel startet in der linken Nullstelle; die Steigung der Bahn dort ist der Tangens des Abwurfwinkels.', formula: 'tan α = f′(x₁)  ⇒  α = arctan f′(x₁),   f′(x) = −2x + 4', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['x₁', '1', 'aus Schritt 1']] }, answer: deg(2), tolerance: 0.06, hint: 'f′(1) = 2.', solution: 'α ≈ 63.43°' },
      { prompt: 'v₀ = √(g / 2) · √(1 + 2²) =', kind: 'physics', why: 'Jetzt fehlt die Wurfstärke. Die Öffnung a liefert über a = −g / (2·vx²) die waagrechte Geschwindigkeit; v₀ ist die Hypotenuse aus vx und vy = vx·f′(x₁).', formula: 'vx = √(g / (−2a)),   v₀ = vx·√(1 + f′(x₁)²)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['g', '9.81', 'Erdbeschleunigung'], ['a', '−1', 'aus f(x)'], ['f′(1)', '2', 'aus Schritt 5']] }, answer: SQRT_G2 * Math.sqrt(5), tolerance: 0.03, hint: 'vx = √(g / 2) ≈ 2.215.', solution: 'v₀ ≈ 2.215 · 2.236 ≈ 4.95' },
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
      { prompt: 'Kleinere Nullstelle x =', visual: { kind: 'point', x: -3, y: 0, label: 'N₁(−3 | 0)' }, why: 'Der Flieger startet in N₁, wo die Parabel die x-Achse schneidet. Dort ist die Höhe 0, also löst du die quadratische Gleichung f(x) = 0 – durch Faktorisieren oder mit der Mitternachtsformel.', formula: 'ax² + bx + c = 0  ⇒  x₁,₂ = (−b ± √(b² − 4ac)) / (2a)', values: { head: ['Koeffizient', 'Wert'], rows: [['a', '1'], ['b', '4'], ['c', '3']] }, answer: -3, hint: 'x² + 4x + 3 = (x + 1)(x + 3).', solution: 'x₁ = −3, x₂ = −1' },
      { prompt: 'Steigung von t₁: f′(−3) =', key: true, why: 'Der Flieger gleitet entlang der Tangente t₁, also brauchst du ihre Steigung. Die Steigung einer Tangente ist die Ableitung an der Berührstelle N₁.', formula: 'm₁ = f′(x_N₁)  mit  f′(x) = 2ax + b', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', '1', 'aus f(x)'], ['b', '4', 'aus f(x)'], ['x_N₁', '−3', 'aus Schritt 1']] }, answer: -2, hint: 'f′(x) = 2x + 4.', solution: 'f′(−3) = −6 + 4 = −2' },
      { prompt: 'Achsenabschnitt von t₁ =', key: true, visual: { kind: 'line', m: -2, b: -6, from: -3, to: -1, label: 't₁: y = −2x − 6' }, why: 'Für die vollständige Gleichung von t₁ fehlt noch der Achsenabschnitt. Die Tangente geht durch den Berührpunkt N₁, also setzt du ihn in y = m₁·x + b₁ ein.', formula: 'y_N₁ = m₁·x_N₁ + b₁  ⇒  b₁ = y_N₁ − m₁·x_N₁', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m₁', '−2', 'aus Schritt 2'], ['x_N₁', '−3', 'aus Schritt 1'], ['y_N₁', '0', 'Nullstelle']] }, answer: -6, hint: 'N₁(−3 | 0) in y = −2x + b einsetzen.', solution: '0 = 6 + b  →  t₁: y = −2x − 6' },
      { prompt: 'Steigung von t₂: f′(0) =', visual: { kind: 'line', m: 4, b: 3, from: -2, to: 0.5, label: 't₂: y = 4x + 3' }, why: 'Die Zielscheibe hängt dort, wo t₁ die zweite Tangente t₂ schneidet. t₂ berührt f im y-Achsenabschnitt, und auch hier liefert die Ableitung die Steigung.', formula: 'm₂ = f′(0)  mit  f′(x) = 2ax + b;   t₂: y = m₂·x + f(0)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['a', '1', 'aus f(x)'], ['b', '4', 'aus f(x)'], ['Berührpunkt', '(0 | 3)', 'f(0) = c']] }, answer: 4, hint: 't₂ berührt f im y-Achsenabschnitt (0 | 3).', solution: 'f′(0) = 4  →  t₂: y = 4x + 3' },
      { prompt: 'x-Koordinate von T =', key: true, visual: { kind: 'point', x: -1.5, y: -3, label: 'T(−1.5 | −3)' }, why: 'Die Zielscheibe sitzt im Schnittpunkt T der beiden Tangenten. Dort haben beide dieselbe Höhe, also setzt du die Geradengleichungen gleich und löst nach x auf.', formula: 't₁(x) = t₂(x)  ⇒  m₁·x + b₁ = m₂·x + b₂  ⇒  x = (b₂ − b₁) / (m₁ − m₂)', values: { head: ['Gerade', 'Steigung m', 'Achsenabschnitt b'], rows: [['t₁ (Schritt 2, 3)', '−2', '−6'], ['t₂ (Schritt 4)', '4', '3']] }, answer: -1.5, hint: '−2x − 6 = 4x + 3.', solution: '−6x = 9  →  x = −1.5,  T(−1.5 | −3)' },
      { prompt: 'α = arctan(−2) in Grad =', kind: 'physics', visual: { kind: 'angle', x: -3, y: 0, degrees: deg(-2), label: 'α ≈ −63.43°' }, why: 'Der Winkel fehlt noch für den Wurf. Der Flieger gleitet geradlinig auf t₁, also ist der Abwurfwinkel der Steigungswinkel von t₁ – ein negatives Ergebnis heisst: schräg nach unten.', formula: 'tan α = m₁  ⇒  α = arctan(m₁)', values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['m₁', '−2', 'aus Schritt 2']] }, answer: deg(-2), tolerance: 0.06, hint: 'Der Flieger folgt t₁, Steigung −2.', solution: 'α ≈ −63.43°' },
    ],
    expected: { angle: deg(-2), f: [0, -2, -6] },
  },
};
