import { vec } from '@arcforge/math';
import type { LevelDef } from './levels';

/**
 * Category 5 "Optimierung": Extremwertaufgaben with one variable, as they
 * appear in the Business-AI maths exam. Each exercise has a Zielfunktion
 * whose optimum (f′ = 0, checked with f″ or a sign change) decides where the
 * target sits – or, for the throws themselves, which launch is the best one.
 * The last steps always turn the result into α (and v₀).
 */

/** Earth gravity used by all thrown levels. */
const G = 9.81;

// ── Gewinnmaximum: G(x) = E(x) − K(x) with E(x) = 1.6x, K(x) = 0.01x³ − 0.12x² + x + 2 ──
export const profit = (x: number): number => -0.01 * x ** 3 + 0.12 * x ** 2 + 0.6 * x - 2;

// ── Betriebsoptimum: K(x) = 0.1x³ − 0.6x² + 1.5x + 3.2, Stückkosten k(x) = K(x) / x ──
export const totalCost = (x: number): number => 0.1 * x ** 3 - 0.6 * x ** 2 + 1.5 * x + 3.2;

// ── Plakat: arch p(x) = 12 − (x − 20)² / 9 ──
export const arch = (x: number): number => 12 - (x - 20) ** 2 / 9;

// ── Maximale Wurfweite: v₀ is locked, the launch is at rim height ──
/** Locked launch speed. */
export const RANGE_V0 = 14;
/** Rim of a bin standing on the floor (bin height 1.6 in the default view). */
const RANGE_RIM = 1.6;
const RANGE_X0 = 4;
export const RANGE_MAX = (RANGE_V0 * RANGE_V0) / G; // ≈ 19.98

// ── Sparsamster Wurf: the cheapest throw needs v₀ = √(24g); the cap leaves only a little room ──
export const THRIFTY_V0 = Math.sqrt(24 * G); // ≈ 15.34
export const THRIFTY_MAX_SPEED = Math.round((THRIFTY_V0 + 0.15) * 100) / 100; // 15.49

export const OPTIMIERUNG_LEVELS: LevelDef[] = [
  {
    topic: 'Optimierung',
    title: 'Gewinnmaximum',
    task:
      'Eine Firma verkauft x Hundert Stück eines Produkts für 1.6 (in 1000 CHF pro 100 Stück).\n' +
      'Kosten: K(x) = 0.01x³ − 0.12x² + x + 2,  Erlös: E(x) = 1.6x  (Beträge in 1000 CHF).\n' +
      'An der Tafel ist die Gewinnfunktion G(x) = E(x) − K(x) gezeichnet; die Zielscheibe klebt im Gewinnmaximum H.\n\n' +
      'Bestimme H mit G′(x) = 0 und prüfe mit G″. Die Papierkugel startet in A(4 | 2), ihre Flugbahn soll den Scheitel genau in H haben ' +
      'und danach in den Mülleimer bei K(16 | 2) fallen. Berechne α und v₀  (g = 9.81).',
    solution:
      'G(x) = 1.6x − K(x) = −0.01x³ + 0.12x² + 0.6x − 2\n' +
      "G′(x) = −0.03x² + 0.24x + 0.6 = 0  →  x² − 8x − 20 = 0  →  (x − 10)(x + 2) = 0  →  x = 10\n" +
      'G″(x) = −0.06x + 0.24  →  G″(10) = −0.36 < 0  →  Maximum,  G(10) = 6  →  H(10 | 6)\n' +
      '(1000 Stück, Gewinn 6000 CHF; Kontrolle: Grenzerlös E′ = 1.6 = K′(10))\n' +
      'Bahn: f(x) = a·(x − 10)² + 6,  f(4) = 2  →  36a = −4  →  a = −1/9;  f(16) = 2 ✓\n' +
      "f′(4) = 2a·(4 − 10) = 4/3  →  α = arctan(4/3) ≈ 53.13°\n" +
      'vx = √(g / (−2a)) = √(4.5·9.81) ≈ 6.64  →  v₀ = vx·√(1 + (4/3)²) = vx·5/3 ≈ 11.07',
    gravity: G,
    view: { xMin: -2, xMax: 22, yMin: -3, yMax: 9 },
    launcher: vec(4, 2),
    ammo: ['paper', 'eraser'],
    aim: { angle: 30, speed: 9 },
    blocks: [{ x: 16, y: (-3 + (2 - 1.6 * (24 / 36))) / 2, w: 0.5, h: 2 - 1.6 * (24 / 36) + 3 }],
    ramps: [],
    bullseyes: [{ x: 10, y: 6, sought: true }],
    bins: [{ x: 16, rim: 2 }],
    guides: [{ label: 'G(x) = −0.01x³ + 0.12x² + 0.6x − 2', m: 0, b: 0, fn: profit, from: 0, to: 16 }],
  },
  {
    topic: 'Optimierung',
    title: 'Betriebsoptimum',
    task:
      'Die Gesamtkosten einer Produktion sind K(x) = 0.1x³ − 0.6x² + 1.5x + 3.2 (x in 1000 Stück, K in 1000 CHF); die Kurve ist an der Tafel gezeichnet.\n' +
      'Das Betriebsoptimum ist die Menge mit den tiefsten Stückkosten k(x) = K(x) / x.\n\n' +
      'Der Papierflieger gleitet geradlinig (ohne Schwerkraft) vom Ursprung los; die Zielscheibe klebt im Punkt B(x* | K(x*)) des Betriebsoptimums.\n' +
      'Bestimme x* mit k′(x) = 0, prüfe mit k″, und berechne den Abwurfwinkel α. Warum ist die Steigung der Flugbahn gleich k(x*)?',
    solution:
      'k(x) = 0.1x² − 0.6x + 1.5 + 3.2/x\n' +
      "k′(x) = 0.2x − 0.6 − 3.2/x² = 0  | ·5x²  →  x³ − 3x² − 16 = 0  →  x = 4  (Probe: 64 − 48 − 16 = 0)\n" +
      'k″(x) = 0.2 + 6.4/x³  →  k″(4) = 0.3 > 0  →  Minimum\n' +
      'k(4) = 1.6 − 2.4 + 1.5 + 0.8 = 1.5,  K(4) = 6  →  B(4 | 6)\n' +
      'Gerade durch den Ursprung und B: Steigung K(4)/4 = k(4) = 1.5 (zugleich K′(4) = 1.5: die Gerade ist Tangente)\n' +
      'α = arctan(1.5) ≈ 56.31°',
    gravity: 0,
    view: { xMin: -1, xMax: 9, yMin: -1, yMax: 10 },
    launcher: vec(0, 0),
    ammo: ['plane'],
    aim: { angle: 20, speed: 6 },
    blocks: [],
    ramps: [],
    bullseyes: [{ x: 4, y: 6, sought: true }],
    bins: [],
    guides: [{ label: 'K(x) = 0.1x³ − 0.6x² + 1.5x + 3.2', m: 0, b: 0, fn: totalCost, from: 0, to: 5.5 }],
  },
  {
    topic: 'Optimierung',
    title: 'Grösstes Plakat unter dem Bogen',
    task:
      'Unter einem Torbogen p(x) = 12 − (x − 20)² / 9 soll ein rechteckiges Plakat hängen: die Unterkante liegt auf dem Boden (y = 0), ' +
      'die beiden oberen Ecken berühren den Bogen, symmetrisch zu x = 20.\n' +
      'An den beiden oberen Ecken des Plakats mit der grössten Fläche kleben Zielscheiben.\n\n' +
      'Stelle die Zielfunktion A(u) für die halbe Breite u auf (Nebenbedingung: Ecke auf dem Bogen), maximiere sie und bestimme die Ecken.\n' +
      'Die Papierkugel startet in P(2 | 2) und soll durch beide Ecken fliegen. Berechne α und v₀  (g = 9.81).',
    solution:
      'Breite 2u, Höhe p(20 + u) = 12 − u²/9  →  A(u) = 2u·(12 − u²/9) = 24u − 2u³/9\n' +
      "A′(u) = 24 − 2u²/3 = 0  →  u² = 36  →  u = 6\n" +
      'A″(u) = −4u/3  →  A″(6) = −8 < 0  →  Maximum;  Höhe 12 − 4 = 8,  A = 12·8 = 96\n' +
      'Ecken E₁(14 | 8), E₂(26 | 8)\n' +
      'Bahn symmetrisch zu x = 20: f(x) = a·(x − 20)² + s\n' +
      '36a + s = 8,  324a + s = 2  →  288a = −6  →  a = −1/48,  s = 8.75\n' +
      "f′(2) = 2a·(2 − 20) = 0.75  →  α = arctan(0.75) ≈ 36.87°\n" +
      'vx = √(g / (−2a)) = √(24·9.81) ≈ 15.34  →  v₀ = vx·√(1 + 0.75²) = vx·1.25 ≈ 19.18',
    gravity: G,
    launcher: vec(2, 2),
    ammo: ['paper', 'eraser'],
    aim: { angle: 50, speed: 14 },
    blocks: [],
    ramps: [],
    bullseyes: [
      { x: 14, y: 8, sought: true },
      { x: 26, y: 8, sought: true },
    ],
    bins: [],
    guides: [{ label: 'p(x) = 12 − (x − 20)² / 9', m: 0, b: 0, fn: arch, from: 20 - Math.sqrt(108), to: 20 + Math.sqrt(108) }],
  },
  {
    topic: 'Optimierung',
    title: 'Maximale Wurfweite',
    task:
      `Dein Wurfarm ist eingestellt: v₀ = ${RANGE_V0}, nur der Winkel α lässt sich ändern. Die Öffnung des Mülleimers ist gleich hoch wie der Abwurfpunkt A(${RANGE_X0} | ${RANGE_RIM}).\n` +
      'Auf gleicher Höhe fliegt die Papierkugel die Weite R(α) = v₀²·sin(2α) / g  (g = 9.81).\n\n' +
      'Bestimme den Winkel α mit der grössten Wurfweite über R′(α) = 0 und prüfe mit R″. Wie weit kommt man höchstens?\n' +
      `Der Mülleimer steht genau bei dieser maximalen Weite: x = ${RANGE_X0} + R_max. Begründe, warum ihn nur der optimale Winkel erreicht.`,
    solution:
      'R′(α) = 2v₀²·cos(2α) / g = 0  →  cos(2α) = 0  →  2α = 90°  →  α = 45°\n' +
      `R″(α) = −4v₀²·sin(2α) / g  →  R″(45°) = −4·${RANGE_V0 * RANGE_V0} / 9.81 ≈ ${((-4 * RANGE_V0 * RANGE_V0) / G).toFixed(2)} < 0  →  Maximum\n` +
      `R_max = v₀² / g = ${RANGE_V0 * RANGE_V0} / 9.81 ≈ ${RANGE_MAX.toFixed(2)}  →  Mülleimer bei x ≈ ${(RANGE_X0 + RANGE_MAX).toFixed(2)}\n` +
      `Jeder andere Winkel landet zu kurz, z. B. 35°: R = ${RANGE_MAX.toFixed(2)}·sin 70° ≈ ${(RANGE_MAX * Math.sin((70 * Math.PI) / 180)).toFixed(2)}\n` +
      `f(x) = ${RANGE_RIM} + (x − ${RANGE_X0}) − (g / v₀²)·(x − ${RANGE_X0})²  (bei 45° ist 1/cos²α = 2),  g / v₀² ≈ ${(G / (RANGE_V0 * RANGE_V0)).toFixed(4)}`,
    gravity: G,
    launcher: vec(RANGE_X0, RANGE_RIM),
    ammo: ['paper', 'eraser'],
    lockSpeed: RANGE_V0,
    aim: { angle: 30, speed: RANGE_V0 },
    blocks: [],
    ramps: [],
    bullseyes: [],
    bins: [{ x: RANGE_X0 + RANGE_MAX, rim: RANGE_RIM, sought: true }],
  },
  {
    topic: 'Optimierung',
    title: 'Sparsamster Wurf',
    task:
      'Die Zielscheibe klebt in Z(16 | 12), die Papierkugel startet in A(4 | 3): d = 12 nach rechts, h = 9 nach oben. Bei x = 10 hat das Regal nur eine schmale Lücke.\n' +
      'Mit der Startsteigung m = tan α geht die Bahn genau dann durch Z, wenn\n' +
      'v₀²(m) = g·d²·(1 + m²) / (2·(d·m − h)) = 72g·(1 + m²) / (12m − 9).\n\n' +
      'Welche Startsteigung braucht den kleinsten Schwung? Minimiere v₀²(m) mit der Quotientenregel, prüfe das Minimum und berechne α und v₀  (g = 9.81).\n' +
      `Mehr als v₀ = ${THRIFTY_MAX_SPEED} schaffst du hier nicht – nur die sparsamste Bahn kommt durch die Lücke im Regal.`,
    solution:
      'Bahn: y = 3 + m·u − g·(1 + m²)·u² / (2v₀²)  mit u = x − 4;  Z einsetzen: 9 = 12m − 72g·(1 + m²) / v₀²\n' +
      'Es genügt, h(m) = (1 + m²) / (12m − 9) zu minimieren:\n' +
      "h′(m) = [2m·(12m − 9) − 12·(1 + m²)] / (12m − 9)² = (12m² − 18m − 12) / (12m − 9)²\n" +
      'h′ = 0  →  2m² − 3m − 2 = 0  →  (2m + 1)(m − 2) = 0  →  m = 2  (m = −0.5 unmöglich, da 12m − 9 > 0 sein muss)\n' +
      'Vorzeichenwechsel des Zählers von − nach + bei m = 2  →  Minimum\n' +
      'v₀² = 72·9.81·5 / 15 = 24·9.81 = 235.44  →  v₀ ≈ 15.34;  α = arctan 2 ≈ 63.43°\n' +
      `Zum Vergleich: m = 1.5 braucht v₀ ≈ 15.97, m = 2.5 braucht v₀ ≈ 15.62 – beides über der Grenze ${THRIFTY_MAX_SPEED}\n` +
      'f(x) = 3 + 2(x − 4) − (15/144)·(x − 4)²',
    gravity: G,
    launcher: vec(4, 3),
    ammo: ['paper', 'eraser'],
    maxSpeed: THRIFTY_MAX_SPEED,
    aim: { angle: 40, speed: 14 },
    blocks: [
      { x: 10, y: 5, w: 1.2, h: 10 },
      { x: 10, y: 15.25, w: 1.2, h: 5.5 },
    ],
    ramps: [],
    bullseyes: [{ x: 16, y: 12 }],
    bins: [],
  },
];
