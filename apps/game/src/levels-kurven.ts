import { add, scale, vec, type Vec2 } from '@arcforge/math';
import type { ViewWindow } from '@arcforge/renderer';
import type { LevelDef } from './levels';

/**
 * Kurvendiskussion: every level shows a polynomial of degree 3 as a drawn
 * guide (a hill, a roller-coaster track …). The flight itself is still a
 * parabola or a straight line, but the special points of the cubic –
 * roots, Hoch-/Tiefpunkt, Wendepunkt – tell you where the targets are.
 */

/** Grid units per standard unit for a view window (see game.ts). */
const unit = (view: ViewWindow): number => (view.xMax - view.xMin) / 36;

/** A stack of books that lifts a bin so that its rim sits at height `rim`. */
function binStand(x: number, rim: number, view: ViewWindow): { x: number; y: number; w: number; h: number } {
  const k = unit(view);
  const base = rim - 1.6 * k;
  return { x, y: (view.yMin + base) / 2, w: 1.1 * k, h: base - view.yMin };
}

/** A short tube around P whose axis has the given slope (two walls and a closed end). */
function tube(p: Vec2, slope: number, halfWidth: number, behind: number, ahead: number): { from: Vec2; to: Vec2 }[] {
  const len = Math.hypot(1, slope);
  const d = vec(1 / len, slope / len);
  const n = vec(-d.y, d.x);
  const at = (s: number, side: number) => add(add(p, scale(d, s)), scale(n, side * halfWidth));
  return [
    { from: at(-behind, 1), to: at(ahead, 1) },
    { from: at(-behind, -1), to: at(ahead, -1) },
    { from: at(ahead, 1), to: at(ahead, -1) },
  ];
}

/** The cubics of the levels, by level title (also used by the tests). */
export const KURVEN_CUBICS = {
  nullstellen: (x: number) => 0.25 * x ** 3 - 0.75 * x ** 2 - x + 3,
  extrema: (x: number) => -0.125 * x ** 3 + 1.5 * x + 2,
  wendepunkt: (x: number) => -0.125 * x ** 3 + 0.75 * x ** 2 + 1,
  steilste: (x: number) => 0.5 * x ** 3 - 3 * x ** 2 + 4.5 * x + 1,
  steckbrief: (x: number) => 0.125 * x ** 3 - 0.75 * x ** 2 + 4,
};

const VIEW_N: ViewWindow = { xMin: -4, xMax: 5, yMin: -1.5, yMax: 4.5 };
const VIEW_E: ViewWindow = { xMin: -4, xMax: 6, yMin: -1.5, yMax: 5.5 };
const VIEW_W: ViewWindow = { xMin: -1.5, xMax: 7, yMin: -1, yMax: 7.5 };
const VIEW_S: ViewWindow = { xMin: -3, xMax: 5, yMin: -0.5, yMax: 4.5 };
const VIEW_B: ViewWindow = { xMin: -2, xMax: 6, yMin: -1, yMax: 5 };

/** Wendepunkt of the roller coaster in "Steilste Stelle der Achterbahn" and the tube there. */
const W_STEEP = vec(2, 2);
const W_SLOPE = -1.5;
/** Distance of the bullseye behind the tube entrance W, along the tube axis. */
const TUBE_TARGET = 0.35;

export const KURVEN_LEVELS: LevelDef[] = [
  {
    topic: 'Kurvendiskussion',
    title: 'Nullstellen eines Polynoms 3. Grades',
    task:
      'An der Tafel steht p(x) = 0.25x³ − 0.75x² − x + 3.\n' +
      'Die Papierkugel startet in der kleinsten Nullstelle von p, trifft die Zielscheibe im Schnittpunkt von p mit der y-Achse ' +
      'und fällt in den Mülleimer in der grössten Nullstelle.\n\n' +
      'Gib den Definitionsbereich an und bestimme alle Nullstellen (eine raten, dann Polynomdivision). ' +
      'Stelle die Flugbahn f(x) = a·(x − x₁)(x − x₂) auf und berechne α und v₀  (g = 9.81).',
    solution:
      'D = ℝ (Polynom: für jedes x definiert)\n' +
      'p(x) = 0.25·(x³ − 3x² − 4x + 12);  Raten (Teiler von 12): p(2) = 0.25·(8 − 12 − 8 + 12) = 0 ✓\n' +
      '(x³ − 3x² − 4x + 12) : (x − 2) = x² − x − 6 = (x + 2)(x − 3)\n' +
      'Nullstellen: x = −2, x = 2, x = 3;  y-Achse: p(0) = 3\n' +
      'f(x) = a·(x + 2)(x − 3),  f(0) = −6a = 3  →  a = −0.5  →  f(x) = −0.5x² + 0.5x + 3\n' +
      "f′(x) = −x + 0.5  →  f′(−2) = 2.5  →  α = arctan 2.5 ≈ 68.20°\n" +
      'vx = √(g / (−2a)) = √9.81 ≈ 3.132  →  v₀ = vx·√(1 + 2.5²) ≈ 8.43',
    gravity: 9.81,
    view: VIEW_N,
    launcher: vec(-2, 0),
    ammo: ['paper', 'eraser'],
    aim: { angle: 45, speed: 6 },
    blocks: [binStand(3, 0, VIEW_N)],
    ramps: [],
    bullseyes: [{ x: 0, y: 3, sought: true }],
    bins: [{ x: 3, rim: 0, sought: true }],
    guides: [{ label: 'p(x) = 0.25x³ − 0.75x² − x + 3', m: 0, b: 0, fn: KURVEN_CUBICS.nullstellen, from: -2.15, to: 3.6 }],
  },
  {
    topic: 'Kurvendiskussion',
    title: 'Hoch- und Tiefpunkt',
    task:
      'Das Kartonprofil p(x) = −0.125x³ + 1.5x + 2 ist ein Hügel mit Tal. Die Papierkugel liegt im Tiefpunkt T, ' +
      'die Zielscheibe klebt auf dem Gipfel H, der Mülleimer steht in der Nullstelle rechts davon.\n\n' +
      'Bestimme p′ und p″, die Extremstellen, und entscheide mit p″, welche ein Hoch- und welche ein Tiefpunkt ist. ' +
      'Warum ist T zugleich eine doppelte Nullstelle? Lege die Wurfparabel durch T, H und die Nullstelle und berechne α und v₀  (g = 9.81).',
    solution:
      "p′(x) = −0.375x² + 1.5 = 0  →  x² = 4  →  x = −2, x = 2\n" +
      'p″(x) = −0.75x:  p″(2) = −1.5 < 0 → Hochpunkt H(2 | 4);  p″(−2) = 1.5 > 0 → Tiefpunkt T(−2 | 0)\n' +
      "p(−2) = 0 und p′(−2) = 0 → doppelte Nullstelle:  p(x) = −0.125·(x + 2)²·(x − 4)  →  N(4 | 0)\n" +
      'f(x) = a·(x + 2)(x − 4),  f(2) = −8a = 4  →  a = −0.5  →  f(x) = −0.5x² + x + 4\n' +
      "f′(−2) = 2 + 1 = 3  →  α = arctan 3 ≈ 71.57°\n" +
      'vx = √(g / 1) ≈ 3.132  →  v₀ = vx·√(1 + 3²) ≈ 9.90',
    gravity: 9.81,
    view: VIEW_E,
    launcher: vec(-2, 0),
    ammo: ['paper', 'eraser'],
    aim: { angle: 45, speed: 7 },
    blocks: [binStand(4, 0, VIEW_E)],
    ramps: [],
    bullseyes: [{ x: 2, y: 4, sought: true }],
    bins: [{ x: 4, rim: 0, sought: true }],
    guides: [{ label: 'p(x) = −0.125x³ + 1.5x + 2', m: 0, b: 0, fn: KURVEN_CUBICS.extrema, from: -3.3, to: 4.4 }],
  },
  {
    topic: 'Kurvendiskussion',
    title: 'Wendepunkt und Wendetangente',
    task:
      'An der Tafel steht p(x) = −0.125x³ + 0.75x² + 1. Der Papierflieger gleitet geradlinig (ohne Schwerkraft) entlang der Wendetangente t.\n' +
      'Die erste Zielscheibe klebt im Wendepunkt W, die zweite auf t senkrecht über dem Hochpunkt H.\n\n' +
      'Bestimme Hoch- und Tiefpunkt, den Wendepunkt (p″ = 0) und die Krümmung links und rechts davon. ' +
      'Stelle t auf und zeige, dass t durch den Ursprung geht – dort steht der Werfer. Berechne α.',
    solution:
      "p′(x) = −0.375x² + 1.5x = −0.375x·(x − 4)  →  T(0 | 1) (p″(0) = 1.5 > 0),  H(4 | 5) (p″(4) = −1.5 < 0)\n" +
      'p″(x) = −0.75x + 1.5 = 0  →  x = 2,  p(2) = 3  →  W(2 | 3);  p‴ = −0.75 ≠ 0\n' +
      'x < 2: p″ > 0 → linksgekrümmt;  x > 2: p″ < 0 → rechtsgekrümmt\n' +
      "Wendetangente: m = p′(2) = 1.5,  3 = 1.5·2 + b  →  b = 0  →  t(x) = 1.5x (durch den Ursprung)\n" +
      'zweite Zielscheibe: t(4) = 6  →  (4 | 6)\n' +
      'α = arctan 1.5 ≈ 56.31°',
    gravity: 0,
    view: VIEW_W,
    launcher: vec(0, 0),
    ammo: ['plane'],
    aim: { angle: 20, speed: 6 },
    blocks: [],
    ramps: [],
    bullseyes: [
      { x: 2, y: 3, sought: true },
      { x: 4, y: 6, sought: true },
    ],
    bins: [],
    guides: [{ label: 'p(x) = −0.125x³ + 0.75x² + 1', m: 0, b: 0, fn: KURVEN_CUBICS.wendepunkt, from: -1.2, to: 6.2 }],
  },
  {
    topic: 'Kurvendiskussion',
    title: 'Steilste Stelle der Achterbahn',
    task:
      'Die Achterbahn folgt p(x) = 0.5x³ − 3x² + 4.5x + 1. Dort, wo sie am steilsten bergab fährt, ist eine Röhre in Fahrtrichtung montiert.\n' +
      'Die Papierkugel startet in A(−2 | 1) und muss genau in Richtung der Röhre hineinfliegen.\n\n' +
      'Bestimme, wo p steigt und fällt (Monotonie) und wo p rechts- bzw. linksgekrümmt ist. Wo ist das Gefälle am grössten? ' +
      "Ansatz: f(x) = 1 + m·(x + 2) − k·(x + 2)²  mit  f(x_W) = p(x_W)  und  f′(x_W) = p′(x_W).  Berechne m, k, α und v₀  (g = 9.81).",
    solution:
      "p′(x) = 1.5x² − 6x + 4.5 = 1.5·(x − 1)(x − 3):  steigend für x < 1 und x > 3,  fallend auf [1, 3]\n" +
      'H(1 | 3), T(3 | 1);  p″(x) = 3x − 6:  x < 2 rechtsgekrümmt, x > 2 linksgekrümmt\n' +
      "Steilste Stelle = Wendepunkt (p″ = 0): W(2 | 2),  p′(2) = −1.5\n" +
      "f′(2) = m − 8k = −1.5  →  m = 8k − 1.5\nf(2) = 1 + 4m − 16k = 2  →  32k − 6 − 16k = 1  →  k = 7/16 = 0.4375,  m = 2\n" +
      'f(x) = −0.4375x² + 0.25x + 3.25\n' +
      'α = arctan 2 ≈ 63.43°;  vx = √(g / 2k) ≈ 3.348  →  v₀ = vx·√5 ≈ 7.49',
    gravity: 9.81,
    view: VIEW_S,
    launcher: vec(-2, 1),
    ammo: ['paper', 'eraser'],
    aim: { angle: 40, speed: 5 },
    blocks: [],
    ramps: tube(W_STEEP, W_SLOPE, 0.16, 0.3, 0.6),
    bullseyes: [
      {
        x: W_STEEP.x + TUBE_TARGET / Math.hypot(1, W_SLOPE),
        y: W_STEEP.y + (W_SLOPE * TUBE_TARGET) / Math.hypot(1, W_SLOPE),
        sought: true,
      },
    ],
    bins: [],
    guides: [{ label: 'p(x) = 0.5x³ − 3x² + 4.5x + 1', m: 0, b: 0, fn: KURVEN_CUBICS.steilste, from: -0.1, to: 3.7 }],
  },
  {
    topic: 'Kurvendiskussion',
    title: 'Steckbriefaufgabe: Achterbahn',
    task:
      'Eine Achterbahnschiene ist ein Polynom 3. Grades p(x) = ax³ + bx² + cx + d. Gezeichnet ist erst das Stück bis zum Wendepunkt.\n' +
      'Bekannt: p hat in H(0 | 4) einen Hochpunkt und in W(2 | 2) einen Wendepunkt.\n' +
      'Die Papierkugel verlässt die Schiene in H in Fahrtrichtung und soll im Tiefpunkt T in den Mülleimer fallen.\n\n' +
      'Stelle die vier Bedingungen auf, bestimme a, b, c, d und den Tiefpunkt T. Berechne α und v₀  (g = 9.81).',
    solution:
      "p′(x) = 3ax² + 2bx + c,  p″(x) = 6ax + 2b\n" +
      "p(0) = 4 → d = 4;   p′(0) = 0 → c = 0;   p″(2) = 0 → 12a + 2b = 0 → b = −6a\n" +
      'p(2) = 2 → 8a + 4b + 4 = 2 → 8a − 24a = −2 → a = 0.125,  b = −0.75\n' +
      "p(x) = 0.125x³ − 0.75x² + 4;  p′(x) = 0.375x·(x − 4) = 0 → x = 4,  p(4) = 0,  p″(4) = 1.5 > 0 → T(4 | 0)\n" +
      "In H ist p′(0) = 0 → waagrechter Abwurf: α = 0°\n" +
      'f(x) = 4 − k·x²,  f(4) = 0 → k = 0.25 → f(x) = −0.25x² + 4\n' +
      'v₀ = vx = √(g / 2k) = √19.62 ≈ 4.43',
    gravity: 9.81,
    view: VIEW_B,
    launcher: vec(0, 4),
    ammo: ['paper', 'eraser'],
    aim: { angle: 20, speed: 3 },
    blocks: [binStand(4, 0, VIEW_B)],
    ramps: [],
    bullseyes: [],
    bins: [{ x: 4, rim: 0, sought: true }],
    guides: [{ label: 'p(x) = ?  (bis W gezeichnet)', m: 0, b: 0, fn: KURVEN_CUBICS.steckbrief, from: -1.6, to: 2.1 }],
  },
];
