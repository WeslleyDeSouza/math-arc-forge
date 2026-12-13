import { vec, type Vec2 } from '@arcforge/math';
import type { ViewWindow } from '@arcforge/renderer';
import type { Wind, Zone } from './chance';
import type { Lesson } from './lessons';
import { FHNW_LEVELS } from './levels-fhnw';
import { KURVEN_LEVELS } from './levels-kurven';
import { OPTIMIERUNG_LEVELS } from './levels-optimierung';
import { STATISTIK_LEVELS } from './levels-statistik';
import { WAHRSCHEINLICHKEIT_LEVELS } from './levels-wahrscheinlichkeit';

/** The classic 36 × 18 classroom wall. */
export const DEFAULT_VIEW: ViewWindow = { xMin: 0, xMax: 36, yMin: 0, yMax: 18 };

/** The three kinds of ammunition — each is just a different set of physics parameters. */
export type AmmoKind = 'paper' | 'plane' | 'eraser';

export interface AmmoDef {
  name: string;
  /** Fraction of the world's gravity that acts on it (a plane glides). */
  gravityScale: number;
  /** Stosszahl: 1 bounces back with full speed, 0 not at all. */
  restitution: number;
  friction: number;
  mass: number;
}

export const AMMO: Record<AmmoKind, AmmoDef> = {
  paper: { name: 'Papierkugel', gravityScale: 1, restitution: 0.3, friction: 0.6, mass: 1 },
  plane: { name: 'Papierflieger', gravityScale: 0.25, restitution: 0.15, friction: 0.7, mass: 0.5 },
  eraser: { name: 'Radiergummi', gravityScale: 1, restitution: 1, friction: 0, mass: 2 },
};

/**
 * Every level is an exam exercise ("Prüfungsaufgabe"): the numbers are chosen
 * so that solving the exercise on paper yields the launch parameters.
 * Coordinates are in grid units (Längeneinheiten).
 *
 * Given vs. sought: every world object is GIVEN by default – its position is
 * stated in the task (or it is data, a drawn diagram …) and it is always
 * visible. An object marked `sought: true` sits where a quantity the learner
 * has to calculate puts it (a vertex, an intersection, x̄ …). Drawing it would
 * give the answer away, so it is hidden depending on the support level (see
 * visibility.ts); it stays physical, so a hit still counts.
 */
export interface LevelDef {
  topic: string;
  title: string;
  /** Guided walkthrough; hand-made levels look theirs up in LESSONS by title. */
  lesson?: Lesson;
  /** Random exercises: creates the next one of the same kind. */
  next?: () => LevelDef;
  /** Where the exercise comes from, if it is based on course material. */
  source?: string;
  /**
   * The visible part of the coordinate system; its bottom edge is the floor.
   * Defaults to DEFAULT_VIEW. A smaller window makes room for small numbers
   * (and negative coordinates) as they appear in exercises.
   */
  view?: ViewWindow;
  /** The exercise, as it could appear in an exam. */
  task: string;
  /** Worked solution, shown with [H]. */
  solution: string;
  /** World gravity g. 0 turns the flight path into a straight line. */
  gravity: number;
  launcher: Vec2;
  /** Allowed ammunition; the first entry is the default. */
  ammo: AmmoKind[];
  /** If set, the launch angle (degrees) is fixed and only v0 can be changed. */
  lockAngle?: number;
  /** If set, v0 is fixed and only the angle can be changed (e.g. "which angle gives the largest range?"). */
  lockSpeed?: number;
  /** Strongest possible throw in this level; defaults to MAX_SPEED (e.g. "reach the target with the least speed"). */
  maxSpeed?: number;
  /** Initial aim in free mode: angle in degrees, speed in units/s. */
  aim: { angle: number; speed: number };
  /** Solid book stacks / furniture: axis-aligned boxes given by their centre. */
  blocks: { x: number; y: number; w: number; h: number }[];
  /** Solid sloped surfaces (cardboard). */
  ramps: { from: Vec2; to: Vec2 }[];
  /** Target stickers: hit them anywhere. */
  bullseyes: { x: number; y: number; sought?: boolean }[];
  /**
   * Data points pinned to the wall (e.g. a scatter plot for regression, the
   * values of a sample). Drawn always, not solid. Optional label per point.
   */
  points?: { x: number; y: number; label?: string; sought?: boolean }[];
  /** Dashed vertical lines x = const, e.g. median, quartiles, outlier fences. */
  markers?: { x: number; label: string; sought?: boolean }[];
  /** Waste-paper bins: `x` is the centre of the opening, `rim` its height. Only counts from above. */
  bins: { x: number; rim: number; sought?: boolean }[];
  /**
   * Given functions, drawn into the coordinate system: y = a·x² + m·x + b,
   * or any other function through `fn` (then a, m and b are ignored).
   */
  guides?: { label: string; a?: number; m: number; b: number; fn?: (x: number) => number; from: number; to: number; sought?: boolean }[];
  /**
   * Random horizontal wind: each throw draws its own constant acceleration
   * W ~ N(mean, sd²) from a seeded generator and feels it until its first
   * impact. The previewed curve is always the one WITHOUT wind.
   */
  wind?: Wind;
  /**
   * Landing zones on the floor: the throw has to touch the floor first
   * inside one of them (in addition to hitting all bullseyes and bins).
   * With `wind`, the player can simulate many throws and compare the hit
   * rate with the computed probability.
   */
  zones?: Zone[];
}

const A = vec(4, 3);

const BASE_LEVELS: LevelDef[] = [
  {
    topic: 'Lineare Funktionen',
    title: 'Gerade durch zwei Punkte',
    task:
      'Idealisiert gleitet der Papierflieger ohne zu sinken – entlang einer Geraden f(x) = m·x + b.\n' +
      'Er startet in A(4 | 3). Die Zielscheibe hängt in B(24 | 13), dazwischen ist nur eine Lücke im Bücherregal frei.\n\n' +
      'Bestimme die Steigung m, den Achsenabschnitt b und den Steigungswinkel α.',
    solution: 'm = (13 − 3) / (24 − 4) = 0.5\nb = 3 − 0.5·4 = 1  →  f(x) = 0.5x + 1\nα = arctan(0.5) ≈ 26.57°',
    gravity: 0,
    launcher: A,
    ammo: ['plane'],
    aim: { angle: 10, speed: 12 },
    blocks: [
      { x: 14, y: 3.5, w: 1.2, h: 7 },
      { x: 14, y: 13.5, w: 1.2, h: 9 },
    ],
    ramps: [],
    bullseyes: [{ x: 24, y: 13 }],
    bins: [],
  },
  {
    topic: 'Lineare Funktionen',
    title: 'Schnittpunkt zweier Geraden',
    task:
      'An der Wand sind zwei Schnüre gespannt: g(x) = 0.25x + 5 und h(x) = −0.5x + 20.\n' +
      'Die Zielscheibe klebt genau in ihrem Schnittpunkt S.\n\n' +
      'Berechne S und die Gerade durch A(4 | 3) und S.',
    solution:
      '0.25x + 5 = −0.5x + 20  →  0.75x = 15  →  x = 20\ng(20) = 10  →  S(20 | 10)\n' +
      'm = (10 − 3) / (20 − 4) = 0.4375,  b = 3 − 0.4375·4 = 1.25\nα = arctan(0.4375) ≈ 23.63°',
    gravity: 0,
    launcher: A,
    ammo: ['plane'],
    aim: { angle: 45, speed: 12 },
    blocks: [],
    ramps: [],
    bullseyes: [{ x: 20, y: 10, sought: true }],
    bins: [],
    guides: [
      { label: 'g(x) = 0.25x + 5', m: 0.25, b: 5, from: 0, to: 36 },
      { label: 'h(x) = −0.5x + 20', m: -0.5, b: 20, from: 4, to: 36 },
    ],
  },
  {
    topic: 'Lineare Funktionen',
    title: 'Spiegelung: Einfallswinkel = Ausfallswinkel',
    task:
      'Der Radiergummi prallt ideal elastisch ab; er fliegt hier geradlinig. Sein Mittelpunkt kehrt an der Wand bei x = 30 um.\n' +
      'Die Zielscheibe hängt in B(20 | 12), der direkte Weg ist versperrt.\n\n' +
      'Tipp: Spiegle B an der Geraden x = 30 zu B′ und ziele auf B′. Bestimme m und α.',
    solution:
      'B′(40 | 12)\nm = (12 − 3) / (40 − 4) = 0.25,  b = 3 − 0.25·4 = 2  →  f(x) = 0.25x + 2\n' +
      'α = arctan(0.25) ≈ 14.04°\nAufprall bei f(30) = 9.5, danach Steigung −0.25 → trifft B(20 | 12).',
    gravity: 0,
    launcher: A,
    ammo: ['eraser'],
    aim: { angle: 40, speed: 14 },
    blocks: [
      { x: 12, y: 9, w: 1.2, h: 6 },
      { x: 30.9, y: 9, w: 1.2, h: 18 },
    ],
    ramps: [],
    bullseyes: [{ x: 20, y: 12 }],
    bins: [],
  },
  {
    topic: 'Quadratische Funktionen',
    title: 'Scheitelpunktform',
    task:
      'Ein Bücherstapel der Höhe 9 steht bei x = 14. Der Mülleimer steht auf dem Pult, die Mitte seiner Öffnung liegt in K(24 | 3).\n' +
      'Die Papierkugel startet in A(4 | 3); ihre Flugbahn soll den Scheitelpunkt S(14 | 10) haben.\n\n' +
      'Stelle f(x) = a·(x − 14)² + 10 auf. Bestimme daraus α und v₀  (g = 9.81).',
    solution:
      'f(4) = 3  →  100a + 10 = 3  →  a = −0.07\nSymmetrie: f(24) = f(4) = 3 ✓\n' +
      'ausmultipliziert: f(x) = −0.07x² + 1.96x − 3.72\n' +
      "f'(x) = 2a·(x − 14)  →  f'(4) = 1.4  →  α = arctan(1.4) ≈ 54.46°\n" +
      'a = −g / (2·vx²)  →  vx ≈ 8.37  →  v₀ = vx / cos α ≈ 14.40',
    gravity: 9.81,
    launcher: A,
    ammo: ['paper', 'eraser'],
    aim: { angle: 30, speed: 12 },
    blocks: [
      { x: 14, y: 4.5, w: 1.2, h: 9 },
      { x: 24, y: 0.7, w: 3, h: 1.4 },
    ],
    ramps: [],
    bullseyes: [],
    bins: [{ x: 24, rim: 3 }],
  },
  {
    topic: 'Quadratische Funktionen',
    title: 'Nullstelle gesucht',
    task:
      'Der Abschusswinkel ist auf α = 45° fixiert. Der Mülleimer steht am Boden, die Mitte seiner Öffnung liegt in K(28 | 1.6).\n' +
      'Flugbahn der Papierkugel: f(x) = 3 + (x − 4) − k·(x − 4)²  mit  k = g / v₀²  (g = 9.81).\n\n' +
      'Bestimme k so, dass x = 28 eine Nullstelle von f(x) − 1.6 ist, und daraus v₀.',
    solution:
      '3 + 24 − 576k − 1.6 = 0  →  k = 25.4 / 576 ≈ 0.04410\nv₀ = √(g / k) = √(9.81 / 0.04410) ≈ 14.92\n' +
      'ausmultipliziert: f(x) ≈ −0.0441x² + 1.3528x − 1.7056',
    gravity: 9.81,
    launcher: A,
    ammo: ['paper', 'eraser'],
    lockAngle: 45,
    aim: { angle: 45, speed: 9 },
    blocks: [{ x: 17, y: 2, w: 1.2, h: 4 }],
    ramps: [],
    bullseyes: [],
    bins: [{ x: 28, rim: 1.6 }],
  },
  {
    topic: 'Quadratische Funktionen',
    title: 'Waagrechter Wurf',
    task:
      'Der Papierflieger sinkt nur mit einem Viertel der Erdbeschleunigung: g = 9.81 / 4 = 2.4525.\n' +
      'Er wird waagrecht (α = 0°) in A(4 | 3) abgeworfen. Die Zielscheibe hängt in B(20 | 1.6).\n\n' +
      'Flugbahn: f(x) = 3 − k·(x − 4)²  mit  k = g / (2·v₀²).  Bestimme k und v₀.',
    solution:
      'f(20) = 1.6  →  256k = 1.4  →  k ≈ 0.005469\nv₀ = √(g / 2k) = √(2.4525 / 0.010938) ≈ 14.97\n' +
      'ausmultipliziert: f(x) ≈ −0.0055x² + 0.0438x + 2.9125',
    gravity: 9.81,
    launcher: A,
    ammo: ['plane'],
    lockAngle: 0,
    aim: { angle: 0, speed: 8 },
    blocks: [{ x: 12, y: 0.9, w: 3, h: 1.8 }],
    ramps: [],
    bullseyes: [{ x: 20, y: 1.6 }],
    bins: [],
  },
  {
    topic: 'Differentialrechnung',
    title: 'Tangente an die Flugbahn',
    task:
      'Die Zielscheibe klebt in einer Posterrolle, die entlang der Geraden t(x) = −x + 28 liegt.\n' +
      'Die Papierkugel muss in P(22 | 6) genau in Rollenrichtung fliegen:\n' +
      "f(22) = 6  und  f'(22) = −1.\n\n" +
      'Ansatz: f(x) = 3 + m·(x − 4) − k·(x − 4)².  Bestimme m, k, α und v₀  (g = 9.81).',
    solution:
      "f'(22) = m − 36k = −1  →  m = 36k − 1\nf(22) = 3 + 18m − 324k = 6  →  324k = 21  →  k ≈ 0.0648\n" +
      'm = 4/3  →  α = arctan(4/3) ≈ 53.13°\nvx = √(g / 2k) ≈ 8.70  →  v₀ = vx / cos α ≈ 14.50\n' +
      'ausmultipliziert: f(x) ≈ −0.0648x² + 1.8519x − 3.3704',
    gravity: 9.81,
    launcher: A,
    ammo: ['paper', 'eraser'],
    aim: { angle: 35, speed: 12 },
    blocks: [],
    ramps: [
      { from: vec(21, 7.85), to: vec(24, 4.85) },
      { from: vec(21, 6.15), to: vec(24, 3.15) },
      { from: vec(24, 4.85), to: vec(24, 3.15) },
    ],
    bullseyes: [{ x: 23, y: 5 }],
    bins: [],
    guides: [{ label: 't(x) = −x + 28', m: -1, b: 28, from: 16, to: 21 }],
  },
];

/** The learning path. A level belongs to the category whose title equals its `topic`. */
export const CATEGORIES: { title: string; subtitle: string }[] = [
  { title: 'Lineare Funktionen', subtitle: 'Geraden, Steigungen, Hindernisse' },
  { title: 'Quadratische Funktionen', subtitle: 'Flugbahnen, Nullstellen, Scheitelpunkte' },
  { title: 'Differentialrechnung', subtitle: 'Tangenten, Flugrichtung, Änderungsraten' },
  { title: 'Kurvendiskussion', subtitle: 'Nullstellen, Extrema, Wendepunkte, Steckbrief' },
  { title: 'Optimierung', subtitle: 'Extremwertaufgaben: Gewinn, Fläche, Wurfweite' },
  { title: 'Wahrscheinlichkeitsrechnung', subtitle: 'Kombinatorik, Erwartungswert, Bayes, Binomial-, Normalverteilung' },
  { title: 'Statistik', subtitle: 'Mittelwert, Median, Boxplot, Streuung, Regression' },
  { title: 'Machine Learning', subtitle: 'Ein Modell trainieren, das selbstständig zielt' },
];

/**
 * All levels, grouped by category. Within a category the introductory
 * exercises come first, then the ones based on course material.
 */
export const LEVELS: LevelDef[] = CATEGORIES.flatMap((category) =>
  [...BASE_LEVELS, ...FHNW_LEVELS, ...KURVEN_LEVELS, ...OPTIMIERUNG_LEVELS, ...STATISTIK_LEVELS, ...WAHRSCHEINLICHKEIT_LEVELS].filter((level) => level.topic === category.title),
);
