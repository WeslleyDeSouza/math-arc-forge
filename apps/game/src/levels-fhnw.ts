import { add, scale, vec, type Vec2 } from '@arcforge/math';
import type { LevelDef } from './levels';

/**
 * Levels modelled on the exercise sheets of the BAI mathematics module at
 * FHNW. The wording is our own and the setting is the classroom game, but
 * the functions and points match the original exercises, so solving the
 * sheet by hand gives you the numbers you need in the game.
 */

/**
 * A short tube around point P whose axis has the given slope: two parallel
 * walls plus a closed back end. Only a throw that arrives exactly along the
 * tangent slides in.
 */
function tube(p: Vec2, slope: number, halfWidth: number, behind: number, ahead: number): { from: Vec2; to: Vec2 }[] {
  const len = Math.hypot(1, slope);
  const d = vec(1 / len, slope / len); // along the tube, in flight direction (x increasing)
  const n = vec(-d.y, d.x); // perpendicular
  const at = (s: number, side: number) => add(add(p, scale(d, s)), scale(n, side * halfWidth));
  return [
    { from: at(-behind, 1), to: at(ahead, 1) },
    { from: at(-behind, -1), to: at(ahead, -1) },
    { from: at(ahead, 1), to: at(ahead, -1) },
  ];
}

const SHEET_LQ = 'Angelehnt an: Übung Lineare und Quadratische Funktion';
const SHEET_D = 'Angelehnt an: Übung Ableitungen, Differentialrechnung';
const MOCK_EXAM = 'Angelehnt an: Probeprüfung, Aufgabe 1';

/** P(3 | 0) on f(x) = −x² + 4x − 3, where the tangent is t(x) = −2x + 6. */
const TANGENT_POINT = vec(3, 0);

export const FHNW_LEVELS: LevelDef[] = [
  {
    topic: 'Lineare Funktionen',
    title: 'Steigung aus zwei Punkten',
    source: `${SHEET_LQ}, Aufgabe 1`,
    task:
      'Der Papierflieger gleitet geradlinig (ohne Schwerkraft) von P(−3 | 3) zur Zielscheibe in Q(3 | 1) – und weiter bis zur zweiten Zielscheibe in der Nullstelle von f.\n\n' +
      'Berechne m = Δy / Δx, die Gleichung von f und die Nullstelle. Spielt es eine Rolle, in welcher Reihenfolge P und Q eingesetzt werden?',
    solution:
      'm = (1 − 3) / (3 − (−3)) = −2/6 = −1/3\nb: 3 = −1/3 · (−3) + b  →  b = 2  →  f(x) = −x/3 + 2\n' +
      'Nullstelle: −x/3 + 2 = 0  →  x = 6\nα = arctan(−1/3) ≈ −18.43°\n' +
      'Reihenfolge egal: (y₁ − y₂)/(x₁ − x₂) = (y₂ − y₁)/(x₂ − x₁)',
    gravity: 0,
    view: { xMin: -6, xMax: 9, yMin: -2, yMax: 6 },
    launcher: vec(-3, 3),
    ammo: ['plane'],
    aim: { angle: 10, speed: 6 },
    blocks: [
      { x: 0, y: -0.3, w: 0.5, h: 3.4 },
      { x: 0, y: 4.4, w: 0.5, h: 3.2 },
    ],
    ramps: [],
    bullseyes: [
      { x: 3, y: 1 },
      { x: 6, y: 0 },
    ],
    bins: [],
  },
  {
    topic: 'Lineare Funktionen',
    title: 'Senkrechte Geraden',
    source: `${SHEET_LQ}, Aufgabe 3`,
    task:
      'An der Tafel sind f₁: y = 2x + 1, f₂: y = −x/2 + 6 und f₃: y = 2 gespannt. Die Zielscheibe klebt im Schnittpunkt S = f₁ ∩ f₂.\n' +
      'Der Papierflieger startet auf f₃ in A(−2 | 2) und gleitet geradlinig.\n\n' +
      'Berechne S, die Gerade durch A und S und den Abwurfwinkel α. Begründe, warum f₁ ⊥ f₂.',
    solution:
      '2x + 1 = −x/2 + 6  →  2.5x = 5  →  x = 2,  S(2 | 5)\n' +
      'm = (5 − 2) / (2 − (−2)) = 0.75,  b = 2 − 0.75·(−2) = 3.5  →  y = 0.75x + 3.5\n' +
      'α = arctan(0.75) ≈ 36.87°\nm₁·m₂ = 2·(−½) = −1  →  f₁ ⊥ f₂',
    gravity: 0,
    view: { xMin: -5, xMax: 9, yMin: -1, yMax: 8 },
    launcher: vec(-2, 2),
    ammo: ['plane'],
    aim: { angle: 60, speed: 6 },
    blocks: [],
    ramps: [],
    bullseyes: [{ x: 2, y: 5, sought: true }],
    bins: [],
    guides: [
      { label: 'f₁: y = 2x + 1', m: 2, b: 1, from: -1, to: 3.5 },
      { label: 'f₂: y = −x/2 + 6', m: -0.5, b: 6, from: -1, to: 9 },
      { label: 'f₃: y = 2', m: 0, b: 2, from: -5, to: 9 },
    ],
  },
  {
    topic: 'Quadratische Funktionen',
    title: 'Parabel durch drei Punkte',
    source: `${SHEET_LQ}, Aufgabe 4`,
    task:
      'Die Papierkugel startet in A(1 | 0), fliegt durch die Zielscheibe in B(3 | 2) und fällt in den Mülleimer bei C(5 | −4).\n\n' +
      'Stelle das Gleichungssystem für f(x) = ax² + bx + c auf und löse es. Bestimme Nullstellen und Scheitelpunkt.\n' +
      'Daraus: Abwurfwinkel α = arctan f′(1) und v₀ aus a = −g / (2·vx²)  (g = 9.81).',
    solution:
      'I: a + b + c = 0   II: 9a + 3b + c = 2   III: 25a + 5b + c = −4\n' +
      'II − I: 8a + 2b = 2   III − II: 16a + 2b = −6  →  a = −1, b = 5, c = −4\n' +
      'f(x) = −x² + 5x − 4,  Nullstellen x = 1 und x = 4,  S(2.5 | 2.25)\n' +
      "f′(x) = −2x + 5  →  f′(1) = 3  →  α = arctan 3 ≈ 71.57°\n" +
      'vx = √(g / 2) ≈ 2.215  →  v₀ = vx·√(1 + 3²) ≈ 7.00',
    gravity: 9.81,
    view: { xMin: -1, xMax: 7.5, yMin: -5, yMax: 4 },
    launcher: vec(1, 0),
    ammo: ['paper', 'eraser'],
    aim: { angle: 45, speed: 5 },
    blocks: [{ x: 5, y: -4.68, w: 0.5, h: 0.64 }],
    ramps: [],
    bullseyes: [{ x: 3, y: 2 }],
    bins: [{ x: 5, rim: -4 }],
  },
  {
    topic: 'Quadratische Funktionen',
    title: 'Scheitelpunkt gegeben',
    source: `${SHEET_LQ}, Aufgabe 5 (dort nach oben geöffnet)`,
    task:
      'Die Flugbahn hat die Form f(x) = −x² + bx + c und den Scheitelpunkt S(4 | 3). Der Bücherstapel bei x = 4 ist 2.6 hoch.\n' +
      'Die Papierkugel startet in A(2 | −1), der Mülleimer steht symmetrisch dazu bei x = 6.\n\n' +
      'Bestimme b und c, prüfe f(2) = −1 und berechne α und v₀  (g = 9.81).',
    solution:
      'Scheitelpunktform: f(x) = −(x − 4)² + 3 = −x² + 8x − 13  →  b = 8, c = −13\n' +
      'f(2) = −4 + 16 − 13 = −1 ✓   f(6) = −1 (Symmetrie zu x = 4)\n' +
      "f′(x) = −2x + 8  →  f′(2) = 4  →  α = arctan 4 ≈ 75.96°\n" +
      'vx = √(g / 2) ≈ 2.215  →  v₀ = vx·√(1 + 4²) ≈ 9.13',
    gravity: 9.81,
    view: { xMin: 0, xMax: 8.5, yMin: -3, yMax: 5 },
    launcher: vec(2, -1),
    ammo: ['paper', 'eraser'],
    aim: { angle: 50, speed: 6 },
    blocks: [
      { x: 4, y: -0.2, w: 0.35, h: 5.6 },
      { x: 6, y: -2.18, w: 0.5, h: 1.64 },
    ],
    ramps: [],
    bullseyes: [],
    bins: [{ x: 6, rim: -1 }],
  },
  {
    topic: 'Differentialrechnung',
    title: 'Scheitel und Tangente',
    source: `${SHEET_D}, Aufgabe 2`,
    task:
      'Gegeben ist f(x) = −x² + 4x − 3. Die Papierkugel startet in der linken Nullstelle, muss die Zielscheibe im Scheitelpunkt treffen ' +
      'und in P(3 | ?) genau entlang der Tangente t in die Röhre fliegen.\n\n' +
      "Bestimme die Nullstellen, den Scheitelpunkt mit f′(x) = 0 (Maximum oder Minimum?), die Tangente t in P sowie α und v₀  (g = 9.81).",
    solution:
      'Nullstellen: x² − 4x + 3 = (x − 1)(x − 3) = 0  →  x = 1, x = 3\n' +
      "f′(x) = −2x + 4 = 0  →  x = 2,  S(2 | 1);  f″ = −2 < 0  →  Maximum\n" +
      "P(3 | 0):  f′(3) = −2  →  t: y = −2x + 6\n" +
      "f′(1) = 2  →  α = arctan 2 ≈ 63.43°;  vx = √(g / 2) ≈ 2.215  →  v₀ = vx·√5 ≈ 4.95",
    gravity: 9.81,
    view: { xMin: -1, xMax: 6, yMin: -2, yMax: 3.5 },
    launcher: vec(1, 0),
    ammo: ['paper', 'eraser'],
    aim: { angle: 40, speed: 4 },
    blocks: [],
    ramps: tube(TANGENT_POINT, -2, 0.15, 0.25, 0.6),
    bullseyes: [
      { x: 2, y: 1, sought: true },
      { x: 3 + 0.35 / Math.sqrt(5), y: (-2 * 0.35) / Math.sqrt(5), sought: true },
    ],
    bins: [],
  },
  {
    topic: 'Differentialrechnung',
    title: 'Zwei Tangenten, ein Schnittpunkt',
    source: MOCK_EXAM,
    task:
      'An der Tafel steht f(x) = x² + 4x + 3. Der Papierflieger gleitet geradlinig von der kleineren Nullstelle N₁ los, entlang der Tangente t₁ an f in N₁.\n' +
      'Die Zielscheibe klebt im Schnittpunkt T von t₁ mit der Tangente t₂ im y-Achsenabschnitt.\n\n' +
      'Bestimme die Nullstellen, f′(x), t₁, t₂, den Punkt T und den Abwurfwinkel α.',
    solution:
      'f(x) = (x + 1)(x + 3)  →  N₁(−3 | 0), N₂(−1 | 0);  f′(x) = 2x + 4\n' +
      't₁: m = f′(−3) = −2  →  y = −2x − 6\nt₂: m = f′(0) = 4, durch (0 | 3)  →  y = 4x + 3\n' +
      '−2x − 6 = 4x + 3  →  x = −1.5  →  T(−1.5 | −3)\nα = arctan(−2) ≈ −63.43°',
    gravity: 0,
    view: { xMin: -6, xMax: 2, yMin: -4, yMax: 4.5 },
    launcher: vec(-3, 0),
    ammo: ['plane'],
    aim: { angle: 20, speed: 5 },
    blocks: [],
    ramps: [],
    bullseyes: [{ x: -1.5, y: -3, sought: true }],
    bins: [],
    guides: [{ label: 'f(x) = x² + 4x + 3', a: 1, m: 4, b: 3, from: -5.2, to: 0.2 }],
  },
];
