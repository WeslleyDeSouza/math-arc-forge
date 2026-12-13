import { vec } from '@arcforge/math';
import { binomialCdf, binomialCoefficient, binomialPmf, normalCdf, normalQuantile } from '@arcforge/probability';
import type { LevelDef } from './levels';

/**
 * Category 6 "Wahrscheinlichkeitsrechnung". The answer of these exercises
 * is a probability (or E, σ): the lesson steps ask for it, and the level is
 * built so that the probability decides where the target sits – on a
 * probability ruler, at (E | σ), at the top of a histogram bar, as the
 * slope of a straight flight. The last level brings chance into the game
 * itself: a random wind per throw, and the probability to land in the zone
 * can be compared with a simulation of many throws.
 *
 * All numbers are made up for this game (in the style of the exam exercises).
 */

/** Earth gravity used by all thrown levels. */
const G = 9.81;

// ── Lose ziehen: 10 Lose, 4 Gewinne, 3 ziehen ohne Zurücklegen, P(genau 2 Gewinne) ──
export const LOTTERY = { tickets: 10, winners: 4, drawn: 3, wanted: 2 } as const;
export const LOTTERY_POSSIBLE = binomialCoefficient(LOTTERY.tickets, LOTTERY.drawn); // 120
export const LOTTERY_FAVOURABLE =
  binomialCoefficient(LOTTERY.winners, LOTTERY.wanted) * binomialCoefficient(LOTTERY.tickets - LOTTERY.winners, LOTTERY.drawn - LOTTERY.wanted); // 36
export const LOTTERY_P = LOTTERY_FAVOURABLE / LOTTERY_POSSIBLE; // 0.3
/** Probability ruler: P is plotted at x = 2 + 20·P. */
export const rulerX = (p: number): number => 2 + 20 * p;
const LOTTERY_VIEW = { xMin: 0, xMax: 24, yMin: 0, yMax: 12 };
const LOTTERY_K = (LOTTERY_VIEW.xMax - LOTTERY_VIEW.xMin) / 36;
const LOTTERY_RIM = 2;
/** The bin stands on a small table: from the floor up to the bottom of the bin. */
const LOTTERY_BIN_BASE = LOTTERY_RIM - 1.6 * LOTTERY_K;

// ── Glücksrad: 5 gleich grosse Felder, 3× 2 CHF, 1× 7 CHF, 1× 12 CHF; Einsatz 6 CHF ──
export const WHEEL = { values: [2, 7, 12], probabilities: [0.6, 0.2, 0.2], stake: 6 } as const;
export const WHEEL_E = 5;
export const WHEEL_SD = 4;

// ── Bayes: 10 % der Teile defekt, Alarm bei 90 % der defekten und 15 % der guten ──
export const SCANNER = { defect: 0.1, sensitivity: 0.9, falseAlarm: 0.15 } as const;
export const SCANNER_BOTH = SCANNER.defect * SCANNER.sensitivity; // P(D ∩ A) = 0.09
export const SCANNER_ALARM = SCANNER_BOTH + (1 - SCANNER.defect) * SCANNER.falseAlarm; // P(A) = 0.225
export const SCANNER_POSTERIOR = SCANNER_BOTH / SCANNER_ALARM; // P(D | A) = 0.4
/** Scale of the Bayes picture: a probability p is drawn as 20·p units. */
export const SCANNER_SCALE = 20;

// ── Binomial: 10 Freiwürfe mit Trefferquote 0.7, P(genau 8) ──
export const FREE_THROWS = { n: 10, p: 0.7, k: 8 } as const;
export const FREE_THROWS_P = binomialPmf(FREE_THROWS.n, FREE_THROWS.p, FREE_THROWS.k); // ≈ 0.2335
export const FREE_THROWS_AT_LEAST = 1 - binomialCdf(FREE_THROWS.n, FREE_THROWS.p, FREE_THROWS.k - 1); // ≈ 0.3828
/** Histogram on the wall: bar k ends at (k | 20·P(X = k)). */
export const BAR_SCALE = 20;
export const FREE_THROWS_Y = BAR_SCALE * FREE_THROWS_P;
/** 45° from O through (8 | y): y = 8 − (g / v₀²)·64. */
export const FREE_THROWS_V0 = Math.sqrt((G * FREE_THROWS.k ** 2) / (FREE_THROWS.k - FREE_THROWS_Y));

// ── Windböe: waagrechter Wurf aus h = g/2 (Fallzeit 1 s), Wind W ~ N(0.6, 3) ──
export const GUST = {
  x0: 2,
  /** h = ½·g·T² with T = 1 s. */
  h: G / 2,
  /** Landing point without wind (the middle of the zone). */
  aim: 14,
  wind: { mean: 0.6, sd: 3, seed: 2026 },
  zone: { from: 12.2, to: 15.8 },
} as const;
export const GUST_T = Math.sqrt((2 * GUST.h) / G); // 1
export const GUST_V0 = (GUST.aim - GUST.x0) / GUST_T; // 12
/** X = aim + ½·W·T²  →  μ_X and σ_X. */
export const GUST_MEAN = GUST.aim + 0.5 * GUST.wind.mean * GUST_T ** 2; // 14.3
export const GUST_SD = 0.5 * GUST.wind.sd * GUST_T ** 2; // 1.5
export const GUST_Z1 = (GUST.zone.from - GUST_MEAN) / GUST_SD; // −1.4
export const GUST_Z2 = (GUST.zone.to - GUST_MEAN) / GUST_SD; // 1
export const GUST_P = normalCdf(GUST_Z2) - normalCdf(GUST_Z1); // ≈ 0.7606
/** The furthest 2.5 % of the throws land beyond this point. */
export const GUST_Q975 = normalQuantile(0.975, GUST_MEAN, GUST_SD); // ≈ 17.24

const pct = (p: number, digits = 1): string => `${(100 * p).toFixed(digits)} %`;

/** A straight branch of the probability tree, drawn as a guide from (x1 | y1) to (x2 | y2). */
function branch(label: string, x1: number, y1: number, x2: number, y2: number) {
  const m = (y2 - y1) / (x2 - x1);
  return { label, m, b: y1 - m * x1, from: x1, to: x2 };
}

// Tree of the Bayes level, top left of the wall (the flight path stays below it).
const ROOT = { x: 0.5, y: 3.7 };
const NODE_D = { x: 2.2, y: 4.7 };
const NODE_OK = { x: 2.2, y: 2.7 };
const LEAVES = { DA: { x: 3.9, y: 5.05 }, DN: { x: 3.9, y: 4.35 }, OA: { x: 3.9, y: 3.05 }, ON: { x: 3.9, y: 2.35 } };

export const WAHRSCHEINLICHKEIT_LEVELS: LevelDef[] = [
  {
    topic: 'Wahrscheinlichkeitsrechnung',
    title: 'Lose ziehen',
    task:
      `In einer Losbox liegen ${LOTTERY.tickets} Lose, davon ${LOTTERY.winners} Gewinne. Du ziehst ${LOTTERY.drawn} Lose auf einmal (ohne Zurücklegen).\n` +
      `Wie gross ist die Wahrscheinlichkeit, genau ${LOTTERY.wanted} Gewinne zu ziehen?\n\n` +
      'Oben an der Wand hängt eine Wahrscheinlichkeits-Leiste: P gehört zu x = 2 + 20·P. Der Mülleimer steht genau bei deiner Wahrscheinlichkeit, ' +
      'seine Öffnung ist gleich hoch wie der Abwurfpunkt A(2 | 2).\n' +
      'Der Wurfarm ist auf α = 45° eingestellt. Berechne P, die Position des Mülleimers und v₀  (g = 9.81).',
    solution:
      `mögliche Fälle: C(10, 3) = ${LOTTERY_POSSIBLE}  (Reihenfolge egal, ohne Zurücklegen)\n` +
      `günstige Fälle: C(4, 2)·C(6, 1) = 6·6 = ${LOTTERY_FAVOURABLE}  (2 der 4 Gewinne und 1 der 6 Nieten)\n` +
      `P = ${LOTTERY_FAVOURABLE} / ${LOTTERY_POSSIBLE} = ${LOTTERY_P}  →  Mülleimer bei x = 2 + 20·0.3 = ${rulerX(LOTTERY_P)}\n` +
      'Weite auf gleicher Höhe: R = v₀²·sin(2α) / g = v₀² / g = 6  →  v₀ = √(6·9.81) ≈ ' +
      `${Math.sqrt(6 * G).toFixed(2)}\n` +
      'f(x) = 2 + (x − 2) − (x − 2)² / 6',
    gravity: G,
    view: LOTTERY_VIEW,
    launcher: vec(2, LOTTERY_RIM),
    ammo: ['paper', 'eraser'],
    lockAngle: 45,
    aim: { angle: 45, speed: 9 },
    blocks: [{ x: rulerX(LOTTERY_P), y: LOTTERY_BIN_BASE / 2, w: 0.5, h: LOTTERY_BIN_BASE }],
    ramps: [],
    bullseyes: [],
    bins: [{ x: rulerX(LOTTERY_P), rim: LOTTERY_RIM, sought: true }],
    guides: [{ label: 'Wahrscheinlichkeits-Leiste  x = 2 + 20·P', m: 0, b: 11, from: rulerX(0), to: rulerX(1) }],
    points: [0, 0.25, 0.5, 0.75, 1].map((p) => ({ x: rulerX(p), y: 11, label: `P = ${p}` })),
  },
  {
    topic: 'Wahrscheinlichkeitsrechnung',
    title: 'Glücksrad',
    task:
      'Ein Glücksrad hat 5 gleich grosse Felder: auf 3 Feldern gewinnst du 2 CHF, auf einem 7 CHF und auf einem 12 CHF. Eine Drehung kostet 6 CHF Einsatz.\n' +
      'X ist die Auszahlung einer Drehung.\n\n' +
      'Berechne den Erwartungswert E(X) und die Standardabweichung σ. Ist das Spiel fair?\n' +
      'Die Zielscheibe klebt im Punkt Z(E(X) | σ). Die Papierkugel startet im Ursprung O(0 | 0), ihre Flugbahn hat den Scheitel genau in Z. Berechne α und v₀  (g = 9.81).',
    solution:
      'P(X = 2) = 3/5 = 0.6,  P(X = 7) = P(X = 12) = 1/5 = 0.2\n' +
      'E(X) = 2·0.6 + 7·0.2 + 12·0.2 = 1.2 + 1.4 + 2.4 = 5\n' +
      'E(X²) = 4·0.6 + 49·0.2 + 144·0.2 = 41  →  Var(X) = 41 − 5² = 16  →  σ = 4\n' +
      'Gewinn pro Spiel: E(X) − 6 = −1 CHF  →  nicht fair (zugunsten der Bank)\n' +
      'Bahn: f(x) = a·(x − 5)² + 4,  f(0) = 0  →  a = −4/25 = −0.16\n' +
      "f′(0) = −10a = 1.6  →  α = arctan(1.6) ≈ 57.99°\n" +
      `vx = √(g / 0.32) ≈ ${Math.sqrt(G / 0.32).toFixed(2)}  →  v₀ = vx·√(1 + 1.6²) ≈ ${(Math.sqrt(G / 0.32) * Math.hypot(1, 1.6)).toFixed(2)}`,
    gravity: G,
    view: { xMin: -1, xMax: 13, yMin: -1, yMax: 6 },
    launcher: vec(0, 0),
    ammo: ['paper', 'eraser'],
    aim: { angle: 40, speed: 9 },
    blocks: [],
    ramps: [],
    bullseyes: [{ x: WHEEL_E, y: WHEEL_SD, sought: true }],
    bins: [],
    points: [
      { x: 2, y: 0, label: '2 CHF: p = 3/5' },
      { x: 7, y: 0, label: '7 CHF: p = 1/5' },
      { x: 12, y: 0, label: '12 CHF: p = 1/5' },
    ],
  },
  {
    topic: 'Wahrscheinlichkeitsrechnung',
    title: 'Bayes: Alarm im Prüfgerät',
    task:
      `In einer Fabrik sind ${pct(SCANNER.defect, 0)} der Teile defekt. Ein Prüfgerät schlägt bei ${pct(SCANNER.sensitivity, 0)} der defekten Teile Alarm, ` +
      `aber auch bei ${pct(SCANNER.falseAlarm, 0)} der einwandfreien Teile (Fehlalarm). Der Baum ist an der Wand skizziert.\n` +
      'Das Gerät schlägt Alarm. Wie wahrscheinlich ist das Teil wirklich defekt?\n\n' +
      `Der Papierflieger gleitet geradlinig (ohne Schwerkraft) vom Ursprung los. Die Zielscheibe klebt im Punkt B(${SCANNER_SCALE}·P(A) | ${SCANNER_SCALE}·P(D ∩ A)).\n` +
      'Berechne P(D ∩ A), P(A) und P(D | A) und daraus den Abwurfwinkel α. Warum ist die Steigung der Flugbahn gleich P(D | A)?',
    solution:
      `Pfadregel: P(D ∩ A) = 0.1·0.9 = ${SCANNER_BOTH.toFixed(2)},  P(D̄ ∩ A) = 0.9·0.15 = 0.135\n` +
      `totale Wahrscheinlichkeit: P(A) = 0.09 + 0.135 = ${SCANNER_ALARM.toFixed(3)}\n` +
      `Bayes: P(D | A) = P(D ∩ A) / P(A) = 0.09 / 0.225 = ${SCANNER_POSTERIOR.toFixed(1)}  (nur 40 %, nicht 90 %!)\n` +
      `B(${SCANNER_SCALE * SCANNER_ALARM} | ${SCANNER_SCALE * SCANNER_BOTH}): Steigung = P(D ∩ A) / P(A) = P(D | A) = 0.4\n` +
      'α = arctan(0.4) ≈ 21.80°',
    gravity: 0,
    view: { xMin: -1, xMax: 12, yMin: -1, yMax: 5.5 },
    launcher: vec(0, 0),
    ammo: ['plane'],
    aim: { angle: 40, speed: 6 },
    blocks: [],
    ramps: [],
    bullseyes: [{ x: SCANNER_SCALE * SCANNER_ALARM, y: SCANNER_SCALE * SCANNER_BOTH, sought: true }],
    bins: [],
    guides: [
      branch('0.1', ROOT.x, ROOT.y, NODE_D.x, NODE_D.y),
      branch('0.9', ROOT.x, ROOT.y, NODE_OK.x, NODE_OK.y),
      branch('0.9', NODE_D.x, NODE_D.y, LEAVES.DA.x, LEAVES.DA.y),
      branch('0.1', NODE_D.x, NODE_D.y, LEAVES.DN.x, LEAVES.DN.y),
      branch('0.15', NODE_OK.x, NODE_OK.y, LEAVES.OA.x, LEAVES.OA.y),
      branch('0.85', NODE_OK.x, NODE_OK.y, LEAVES.ON.x, LEAVES.ON.y),
    ],
    points: [
      { ...NODE_D, label: 'D' },
      { ...NODE_OK, label: 'D̄' },
      { ...LEAVES.DA, label: 'A' },
      { ...LEAVES.DN, label: 'Ā' },
      { ...LEAVES.OA, label: 'A' },
      { ...LEAVES.ON, label: 'Ā' },
    ],
  },
  {
    topic: 'Wahrscheinlichkeitsrechnung',
    title: 'Zehn Freiwürfe',
    task:
      `Du triffst beim Freiwurf mit der Wahrscheinlichkeit p = ${FREE_THROWS.p}, die Würfe sind unabhängig. Du wirfst ${FREE_THROWS.n}-mal; X ist die Anzahl Treffer.\n` +
      `An der Wand ist das Histogramm von X gepinnt: die Nadel bei x = k steckt auf der Höhe ${BAR_SCALE}·P(X = k). Die Nadel bei k = ${FREE_THROWS.k} fehlt – dort klebt die Zielscheibe.\n\n` +
      `Berechne P(X = ${FREE_THROWS.k}) und P(X ≥ ${FREE_THROWS.k}) sowie E(X). Die Papierkugel startet im Ursprung, der Wurfarm ist auf α = 45° eingestellt. Berechne v₀  (g = 9.81).`,
    solution:
      `X ~ B(10, 0.7):  P(X = 8) = C(10, 8)·0.7⁸·0.3² = 45·0.05765·0.09 ≈ ${FREE_THROWS_P.toFixed(4)}\n` +
      `Zielscheibe bei (8 | 20·P) ≈ (8 | ${FREE_THROWS_Y.toFixed(3)})\n` +
      `P(X ≥ 8) = P(8) + P(9) + P(10) ≈ 0.2335 + 0.1211 + 0.0282 ≈ ${FREE_THROWS_AT_LEAST.toFixed(4)}\n` +
      'E(X) = n·p = 7,  σ = √(n·p·(1 − p)) = √2.1 ≈ 1.45\n' +
      `45°: f(x) = x − (g / v₀²)·x²,  f(8) = ${FREE_THROWS_Y.toFixed(3)}  →  g / v₀² = (8 − ${FREE_THROWS_Y.toFixed(3)}) / 64  →  v₀ ≈ ${FREE_THROWS_V0.toFixed(2)}`,
    gravity: G,
    view: { xMin: -1, xMax: 13, yMin: -1, yMax: 6.5 },
    launcher: vec(0, 0),
    ammo: ['paper', 'eraser'],
    lockAngle: 45,
    aim: { angle: 45, speed: 10 },
    blocks: [],
    ramps: [],
    bullseyes: [{ x: FREE_THROWS.k, y: FREE_THROWS_Y, sought: true }],
    bins: [],
    points: Array.from({ length: FREE_THROWS.n + 1 }, (_, k) => k)
      .filter((k) => k !== FREE_THROWS.k)
      .map((k) => ({ x: k, y: BAR_SCALE * binomialPmf(FREE_THROWS.n, FREE_THROWS.p, k) })),
  },
  {
    topic: 'Wahrscheinlichkeitsrechnung',
    title: 'Windböe: Landezone',
    task:
      `Die Papierkugel wird waagrecht (α = 0°) in A(${GUST.x0} | ${GUST.h}) abgeworfen – aus dieser Höhe dauert der Fall genau T = 1 s  (g = 9.81).\n` +
      `Ohne Wind soll sie in der Mitte der grünen Landezone bei x = ${GUST.aim} aufkommen; die Zone reicht von x = ${GUST.zone.from} bis x = ${GUST.zone.to}.\n` +
      `Bei jedem Wurf bläst ein anderer Wind: eine waagrechte Beschleunigung W ~ N(μ = ${GUST.wind.mean}, σ = ${GUST.wind.sd}). Damit landet die Kugel bei X = ${GUST.aim} + ½·W·T².\n\n` +
      'Berechne v₀, dann μ und σ des Landepunkts X und die Wahrscheinlichkeit, in der Zone zu landen. Ab welcher Weite liegen nur noch die weitesten 2.5 % der Würfe?',
    solution:
      'T = √(2h / g) = 1 s  →  v₀ = (14 − 2) / T = 12\n' +
      `X = 14 + ½·W  →  μ_X = 14 + ½·0.6 = ${GUST_MEAN},  σ_X = ½·3 = ${GUST_SD}\n` +
      `z₁ = (12.2 − 14.3) / 1.5 = ${GUST_Z1.toFixed(1)},  z₂ = (15.8 − 14.3) / 1.5 = ${GUST_Z2.toFixed(1)}\n` +
      `P(12.2 ≤ X ≤ 15.8) = Φ(1) − Φ(−1.4) = 0.8413 − 0.0808 ≈ ${GUST_P.toFixed(4)}  (≈ ${pct(GUST_P)})\n` +
      `97.5 %-Quantil: x = μ + 1.96·σ = 14.3 + 2.94 ≈ ${GUST_Q975.toFixed(2)}\n` +
      'f(x) = 4.905 − (9.81 / 288)·(x − 2)²  (Bahn ohne Wind)',
    gravity: G,
    view: { xMin: 0, xMax: 20, yMin: 0, yMax: 10 },
    launcher: vec(GUST.x0, GUST.h),
    ammo: ['paper'],
    lockAngle: 0,
    aim: { angle: 0, speed: 10 },
    blocks: [],
    ramps: [],
    bullseyes: [],
    bins: [],
    wind: { ...GUST.wind },
    zones: [{ ...GUST.zone, label: `Landezone ${GUST.zone.from} – ${GUST.zone.to}` }],
  },
];
