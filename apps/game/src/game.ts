import {
  LinearFunction,
  QuadraticFunction,
  add,
  clamp,
  distance,
  fmt,
  intersectLineQuadratic,
  length,
  scale,
  sub,
  toDegrees,
  toRadians,
  vec,
  type Vec2,
} from '@arcforge/math';
import { PhysicsWorld, RigidBody, Trajectory, gravityVector, type CollisionEvent } from '@arcforge/physics';
import { Camera, ParticleSystem, drawFunction, drawMarker, drawSegment, type ViewWindow } from '@arcforge/renderer';
import { mulberry32, normalPdf, type Random } from '@arcforge/probability';
import { Application, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import type { Visual } from '@arcforge/learning';
import { landingDistribution, sampleWind, simulateLandings, touchdownX, zoneAt, zoneProbability } from './chance';
import { ALL_LESSONS as LESSONS } from './lesson-index';
import { AMMO, DEFAULT_VIEW, LEVELS, type AmmoKind, type LevelDef } from './levels';
import { isShown, type Classified } from './visibility';

// Sizes in grid units for the standard 36-unit-wide view. Levels with a
// smaller view window scale them by k = view width / 36 (see `k`).
const AMMO_RADIUS = 0.3;
const BULLSEYE_RADIUS = 0.4;
const BIN = { height: 1.6, topHalf: 0.75, bottomHalf: 0.5 };
const MAX_PULL = 2.4;
export const MAX_SPEED = 22;
const FIXED_DT = 1 / 240;

// Screen (pixels)
const GROUND_BAND = 96;

const COLOR = {
  path: 0xffffff,
  vertex: 0xfde047,
  root: 0xfda4af,
  hit: 0x67e8f9,
  tangent: 0xbef264,
  guide: 0xf5d0fe,
  sought: 0xfb923c,
  grid: 0xffffff,
  panel: 0x10201e,
  accent: 0xfde047,
};

const SANS = 'Segoe UI, system-ui, -apple-system, sans-serif';
const MONO = 'Consolas, "Cascadia Mono", Menlo, monospace';

/** With an explicit sign: +0.83, −1.2 (for the wind). */
const signed = (n: number): string => `${n < 0 ? '−' : '+'}${fmt(Math.abs(n))}`;

/** Short number for coordinates: 3, −1.5, 0.33 — no trailing zeros. */
export function num(n: number): string {
  const r = Math.round(n * 100) / 100;
  return (r < 0 ? '−' : '') + String(Math.abs(r));
}

/**
 * How the player aims:
 *  free     – drag / arrow keys with a live preview of the curve
 *  solution – type α and v₀, no preview: you have to calculate
 *  formula  – type the function f(x); the launch is derived from it
 */
export type Mode = 'free' | 'solution' | 'formula';

export function starsFor(attempts: number): number {
  return attempts <= 1 ? 3 : attempts <= 3 ? 2 : 1;
}

export type GameTextures = Record<
  'classroom' | 'floor' | 'paper' | 'plane' | 'eraser' | 'bullseye' | 'bin' | 'launcher',
  Texture
>;

interface Target {
  sprite: Sprite;
  isBin: boolean;
  /** Where the sprite is anchored in the world. */
  position: Vec2;
  /** Its position is a calculated result: hidden unless sought objects may be shown. */
  sought: boolean;
  /** Already hit: a hit reveals even a hidden target. */
  hit: boolean;
}

type Phase = 'aiming' | 'flying' | 'solved';

export class Game {
  private readonly world = new PhysicsWorld();
  private readonly camera = new Camera();
  private readonly particles = new ParticleSystem();

  // ── level state ──
  levelIndex = 0;
  level: LevelDef = LEVELS[0];
  phase: Phase = 'aiming';
  attempts = 0;
  mode: Mode = 'free';
  ammo: AmmoKind = 'paper';
  /** True while the menu is open: input is ignored. */
  paused = true;
  /** Called whenever the level, ammunition or phase changes. */
  onChange: () => void = () => {};
  onSolved: (level: LevelDef, attempts: number) => void = () => {};
  /** Called when a throw ended without solving the exercise. */
  onMiss: () => void = () => {};
  /** Set during an exam: replaces topic and title (which would give the method away) and disables help. */
  exam: string | null = null;
  /** XP factor of the current support level. */
  xpMultiplier = 1;
  /** Results of the solved lesson steps, drawn into the scene. */
  lessonVisuals: Visual[] = [];
  private previewOnly = false;
  private check: { trajectory: Trajectory; started: number } | null = null;
  /** Highlights in the scene what the exercise asks for. Toggled with [G]. */
  showSought = false;
  /**
   * May objects marked as sought (a target on the vertex, a marker at x̄ …) be
   * drawn? Set by the interface from the support level (see visibility.ts).
   * Hidden objects stay physical; once the exercise is solved all are drawn.
   */
  revealSought = true;
  /** True once the worked solution was opened with [H]. */
  helpUsed = false;
  /** Called when the player continues after the last level. */
  onFinished: () => void = () => {};

  private readonly blocks: RigidBody[] = [];
  private view: ViewWindow = DEFAULT_VIEW;
  /** Size factor: sprites, radii and distances shrink with the view window. */
  private k = 1;
  /** Height of the launcher itself; anything below it is a stack of books. */
  private poleHeight = 3;
  private readonly targets = new Map<RigidBody, Target>();
  /** All bins of the level, including the ones that were already hit. */
  private bins: Target[] = [];
  /** Every solid line segment: cardboard ramps and the walls of the bins. */
  private segments: { from: Vec2; to: Vec2 }[] = [];

  // ── aiming & flight ──
  private aimAngle = 0;
  private aimSpeed = 0;
  private dragging = false;
  private projectile: RigidBody | null = null;
  /** Analytic path of the current shot; only valid until the first collision. */
  private flight: Trajectory | null = null;
  private flightValid = false;
  private flightTime = 0;
  private restTime = 0;
  private spin = 0;
  private trail: Vec2[] = [];
  private previousTrail: Vec2[] = [];

  // ── chance (levels with wind and landing zones) ──
  /** Seeded per level: restarting the level replays the same gusts. */
  private windRandom: Random = mulberry32(1);
  /** Separate stream for the simulation, so simulating does not change the next real gust. */
  private simulationRandom: Random = mulberry32(2);
  /** Wind of the current (or last) throw. */
  private windNow: number | null = null;
  /** Projectile state before the current physics step, to reconstruct the exact landing point. */
  private preStep: { position: Vec2; velocity: Vec2; acceleration: Vec2 } | null = null;
  private landed = false;
  /** Where the last throw first touched the floor. */
  private landingX: number | null = null;
  private zoneHit = false;
  /** "100 Würfe simulieren": landing points of simulated throws with one fixed launch. */
  private simulation: { angle: number; speed: number; landings: number[]; hits: number } | null = null;

  // ── presentation ──
  private showMath = true;
  private showSolution = false;
  private accumulator = 0;
  private clock = 0;
  private shakeTime = 0;

  private readonly backdrop: Sprite;
  private readonly floor: Sprite;
  private readonly launcher: Sprite;
  private readonly ammoSprite: Sprite;
  private readonly sceneG = new Graphics();
  private readonly bandG = new Graphics();
  private readonly mathG = new Graphics();
  private readonly panelG = new Graphics();
  private readonly bullseyeLayer = new Container();
  private readonly binLayer = new Container();
  private readonly labelLayer = new Container();
  private readonly labelPool: Text[] = [];
  private labelsUsed = 0;

  private readonly titleText = this.makeText(SANS, 20, 0xffffff, 'bold');
  private readonly topicText = this.makeText(SANS, 12, COLOR.accent, 'bold');
  private readonly taskText = this.makeText(SANS, 14, 0xe7f0ee);
  private readonly inspectorText = this.makeText(MONO, 14, 0xf1f5f9);
  private readonly helpText = this.makeText(SANS, 13, 0xfef3c7);
  private readonly bannerText = this.makeText(SANS, 30, 0xffffff, 'bold');

  constructor(
    private readonly app: Application,
    private readonly textures: GameTextures,
  ) {
    this.backdrop = new Sprite(textures.classroom);
    this.backdrop.anchor.set(0.5, 1);
    this.floor = new Sprite(textures.floor);
    this.launcher = new Sprite(textures.launcher);
    this.launcher.anchor.set(0.5, 44 / 320);
    this.ammoSprite = new Sprite(textures.paper);
    this.ammoSprite.anchor.set(0.5, 0.5);
    this.bannerText.anchor.set(0.5, 0.5);
    this.bannerText.style.align = 'center';
    this.helpText.anchor.set(0.5, 1);

    app.stage.addChild(
      this.backdrop,
      this.floor,
      this.sceneG,
      this.bullseyeLayer,
      this.launcher,
      this.bandG,
      this.ammoSprite,
      this.binLayer,
      this.particles.view,
      this.mathG,
      this.labelLayer,
      this.panelG,
      this.topicText,
      this.titleText,
      this.taskText,
      this.inspectorText,
      this.helpText,
      this.bannerText,
    );

    this.bindInput();
    this.loadLevel(0);
    app.ticker.add((ticker) => this.frame(Math.min(ticker.deltaMS / 1000, 0.05)));
  }

  // ───────────────────────── level setup ─────────────────────────

  loadLevel(index: number): void {
    const i = (index + LEVELS.length) % LEVELS.length;
    this.start(LEVELS[i], i);
  }

  /** Loads a level that is not part of the list, e.g. a randomly generated one. */
  loadCustom(level: LevelDef): void {
    this.start(level, -1);
  }

  private start(level: LevelDef, index: number): void {
    this.levelIndex = index;
    this.level = level;
    this.helpUsed = false;
    this.check = null;
    this.lessonVisuals = [];

    this.view = level.view ?? DEFAULT_VIEW;
    this.k = (this.view.xMax - this.view.xMin) / 36;
    const k = this.k;
    this.world.clear();
    this.world.gravity = gravityVector(level.gravity);
    this.blocks.length = 0;
    this.bullseyeLayer.removeChildren();
    this.binLayer.removeChildren();
    this.targets.clear();
    this.bins = [];
    this.particles.clear();
    this.projectile = null;
    this.flight = null;
    this.trail = [];
    this.previousTrail = [];
    const seed = level.wind?.seed ?? 1;
    this.windRandom = mulberry32(seed);
    this.simulationRandom = mulberry32(seed + 0x9e3779b9);
    this.windNow = null;
    this.preStep = null;
    this.landed = false;
    this.landingX = null;
    this.zoneHit = false;
    this.simulation = null;
    this.attempts = 0;
    this.phase = 'aiming';
    this.showSolution = false;
    this.dragging = false;
    this.ammo = level.ammo[0];
    this.resetAim();

    const solid = (position: Vec2, shape: RigidBody['shape'], tag: string, friction = 0.5) =>
      this.world.add(new RigidBody({ position, shape, isStatic: true, restitution: 0.2, friction, tag }));

    // The floor is just a very large box whose top face is the bottom of the view.
    const floorY = this.view.yMin;
    solid(vec((this.view.xMin + this.view.xMax) / 2, floorY - 5), { kind: 'box', width: 400, height: 10 }, 'floor', 0.7);

    for (const b of level.blocks) {
      this.blocks.push(solid(vec(b.x, b.y), { kind: 'box', width: b.w, height: b.h }, 'books'));
    }
    // The launcher has a fixed size; if the launch point is higher, it stands on books.
    const origin = level.launcher;
    this.poleHeight = Math.min(origin.y - floorY, 3.47 * k);
    const gap = origin.y - floorY - this.poleHeight;
    if (gap > 0.05 * k) {
      this.blocks.push(solid(vec(origin.x, floorY + gap / 2), { kind: 'box', width: 1.2 * k, height: gap }, 'books'));
    }

    this.segments = [...level.ramps];
    const sensor = (position: Vec2, radius: number) =>
      this.world.add(new RigidBody({ position, shape: { kind: 'circle', radius }, isStatic: true, isSensor: true }));

    for (const bin of level.bins) {
      const base = bin.rim - BIN.height * k;
      const top = BIN.topHalf * k;
      const bottom = BIN.bottomHalf * k;
      // A bin is three line segments; the paper can only get in from above.
      this.segments.push(
        { from: vec(bin.x - top, bin.rim), to: vec(bin.x - bottom, base) },
        { from: vec(bin.x + top, bin.rim), to: vec(bin.x + bottom, base) },
        { from: vec(bin.x - bottom, base), to: vec(bin.x + bottom, base) },
      );
      const sprite = new Sprite(this.textures.bin);
      sprite.anchor.set(0.5, 10 / 180);
      this.binLayer.addChild(sprite);
      const target: Target = { sprite, isBin: true, position: vec(bin.x, bin.rim), sought: bin.sought ?? false, hit: false };
      this.bins.push(target);
      this.targets.set(sensor(vec(bin.x, base + 0.42 * k), 0.3 * k), target);
    }
    for (const s of this.segments) solid(s.from, { kind: 'segment', end: s.to }, 'segment');

    for (const b of level.bullseyes) {
      const sprite = new Sprite(this.textures.bullseye);
      sprite.anchor.set(0.5, 0.5);
      this.bullseyeLayer.addChild(sprite);
      this.targets.set(sensor(vec(b.x, b.y), BULLSEYE_RADIUS * k), { sprite, isBin: false, position: vec(b.x, b.y), sought: b.sought ?? false, hit: false });
    }
    this.onChange();
  }

  setMode(mode: Mode): void {
    this.mode = mode;
    this.check = null;
    this.resetAim();
    this.onChange();
  }

  /**
   * Live aiming from typed values (free aiming only, where the preview is
   * visible anyway). Values that cannot be thrown are ignored.
   */
  setAim(angleDegrees: number, speed?: number): void {
    if (this.phase !== 'aiming' || this.mode !== 'free') return;
    if (this.level.lockAngle === undefined && Number.isFinite(angleDegrees) && Math.abs(angleDegrees) < 90) {
      this.aimAngle = toRadians(angleDegrees);
    }
    if (this.level.lockSpeed === undefined && speed !== undefined && Number.isFinite(speed) && speed > 0) {
      this.aimSpeed = Math.min(speed, this.maxSpeed);
    }
  }

  toggleSought(): void {
    this.showSought = !this.showSought;
    this.onChange();
  }

  setAmmo(kind: AmmoKind): void {
    if (this.phase !== 'aiming' || !this.level.ammo.includes(kind)) return;
    this.ammo = kind;
    this.onChange();
  }

  /** Strongest possible throw in the current level. */
  get maxSpeed(): number {
    return Math.min(this.level.maxSpeed ?? MAX_SPEED, MAX_SPEED);
  }

  private resetAim(): void {
    const level = this.level;
    if (this.mode === 'free') {
      this.aimAngle = toRadians(level.lockAngle ?? level.aim.angle);
      this.aimSpeed = level.lockSpeed ?? level.aim.speed;
    } else {
      // Nothing is given away: the ammunition just rests in the fork.
      this.aimAngle = toRadians(level.lockAngle ?? 0);
      this.aimSpeed = 0;
    }
  }

  /** Gravity that actually acts on the selected ammunition. */
  get effectiveGravity(): number {
    return this.level.gravity * AMMO[this.ammo].gravityScale;
  }

  // ───────────────────────── input ─────────────────────────

  private bindInput(): void {
    const stage = this.app.stage;
    stage.eventMode = 'static';
    stage.hitArea = this.app.screen;

    stage.on('pointerdown', (e) => {
      if (this.paused) return;
      if (this.phase === 'solved') return this.continue();
      if (this.phase !== 'aiming' || this.mode !== 'free') return;
      const p = this.camera.toWorld(vec(e.global.x, e.global.y));
      const reach = 1.6 * this.k;
      if (distance(p, this.restPosition()) < reach || distance(p, this.level.launcher) < reach) this.dragging = true;
    });
    stage.on('pointermove', (e) => {
      if (!this.dragging) return;
      const pull = sub(this.camera.toWorld(vec(e.global.x, e.global.y)), this.level.launcher);
      const len = length(pull);
      if (len < 0.15 * this.k) return;
      if (this.level.lockAngle === undefined) this.aimAngle = Math.atan2(-pull.y, -pull.x);
      const maxPull = MAX_PULL * this.k;
      this.aimSpeed = this.level.lockSpeed ?? (clamp(len, 0, maxPull) / maxPull) * this.maxSpeed;
    });
    const release = () => {
      if (!this.dragging) return;
      this.dragging = false;
      this.fire();
    };
    stage.on('pointerup', release);
    stage.on('pointerupoutside', release);

    window.addEventListener('keydown', (e) => {
      if (this.paused || e.target instanceof HTMLInputElement) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      const free = this.mode === 'free';
      switch (e.key) {
        case 'ArrowUp':
          return free && this.nudgeAim(0.1 * step, 0);
        case 'ArrowDown':
          return free && this.nudgeAim(-0.1 * step, 0);
        case 'ArrowRight':
          return free && this.nudgeAim(0, 0.05 * step);
        case 'ArrowLeft':
          return free && this.nudgeAim(0, -0.05 * step);
        case ' ':
          return free && this.fire();
        case 'Enter':
          if (this.phase === 'solved') this.continue();
          return;
      }
      if (this.exam) return; // no restart, no solution
      switch (e.key) {
        case '1':
        case '2':
        case '3':
          return this.setAmmo(this.level.ammo[Number(e.key) - 1]);
      }
      switch (e.key.toLowerCase()) {
        case 'r':
          return this.start(this.level, this.levelIndex);
        case 'm':
          this.showMath = !this.showMath;
          return;
        case 'g':
          this.toggleSought();
          return;
        case 'h':
          this.showSolution = !this.showSolution;
          this.helpUsed = true;
          return;
      }
    });
  }

  private continue(): void {
    if (this.exam) return; // the exam decides what comes next
    if (this.level.next) this.loadCustom(this.level.next());
    else if (this.levelIndex < 0 || this.levelIndex === LEVELS.length - 1) this.onFinished();
    else this.loadLevel(this.levelIndex + 1);
  }

  private nudgeAim(degrees: number, speed: number): void {
    if (this.phase !== 'aiming') return;
    if (this.level.lockAngle === undefined) {
      // Work in rounded tenths of a degree so the display never shows 26.5999°.
      const next = Math.round((toDegrees(this.aimAngle) + degrees) * 10) / 10;
      this.aimAngle = toRadians(clamp(next, -89, 89));
    }
    this.aimSpeed = this.level.lockSpeed ?? clamp(Math.round((this.aimSpeed + speed) * 100) / 100, 1, this.maxSpeed);
  }

  /** "Lösung eingeben": launch with a typed angle (degrees) and speed. Returns an error text or null. */
  launchFromSolution(angleDegrees: number, speed: number): string | null {
    if (this.phase !== 'aiming') return 'Warte, bis der Wurf zu Ende ist.';
    const angle = this.level.lockAngle ?? angleDegrees;
    speed = this.level.lockSpeed ?? speed;
    const error = this.launchError(angle, speed);
    if (error) return error;
    this.aimAngle = toRadians(angle);
    this.aimSpeed = speed;
    this.commit();
    return null;
  }

  /** Can this launch be thrown at all? An error text or null. */
  private launchError(angle: number, speed: number): string | null {
    if (!Number.isFinite(angle) || Math.abs(angle) >= 90) return 'α muss zwischen −90° und 90° liegen.';
    if (!Number.isFinite(speed) || speed <= 0) return 'v₀ muss eine positive Zahl sein.';
    if (speed > this.maxSpeed + 1e-9) {
      return this.level.maxSpeed === undefined
        ? `So fest kann niemand werfen: v₀ ≤ ${MAX_SPEED}.`
        : `In dieser Aufgabe geht höchstens v₀ = ${num(this.maxSpeed)} – suche den sparsameren Wurf.`;
    }
    return null;
  }

  /** The current aim: angle in degrees and v₀. */
  get aim(): { angle: number; speed: number } {
    return { angle: toDegrees(this.aimAngle), speed: this.aimSpeed };
  }

  /** True if the level has something random to simulate: wind and a landing zone. */
  get canSimulate(): boolean {
    return this.level.wind !== undefined && (this.level.zones?.length ?? 0) > 0;
  }

  /**
   * "100 Würfe simulieren": n throws with the given launch, each with its own
   * gust. They are computed with the landing formula (see chance.ts), not
   * animated, and drawn as a histogram on the floor. Further calls with the
   * same launch add up, so the hit rate can be watched settling towards the
   * computed probability – the law of large numbers.
   */
  simulateThrows(angleDegrees: number, speed: number, n: number): string | null {
    const { wind, zones } = this.level;
    if (!wind || !zones?.length) return 'In dieser Aufgabe gibt es keinen Zufall zu simulieren.';
    if (this.phase !== 'aiming') return 'Warte, bis der Wurf zu Ende ist.';
    const angle = this.level.lockAngle ?? angleDegrees;
    speed = this.level.lockSpeed ?? speed;
    const error = this.launchError(angle, speed);
    if (error) return error;
    const previous = this.simulation;
    const sim = previous && previous.angle === angle && previous.speed === speed ? previous : { angle, speed, landings: [], hits: 0 };
    const velocity = new Trajectory({ origin: this.level.launcher, speed, angle: toRadians(angle), gravity: 0 }).velocity;
    const landings = simulateLandings(this.level.launcher, velocity, this.effectiveGravity, wind, this.view.yMin, n, this.simulationRandom);
    sim.landings.push(...landings);
    sim.hits += landings.filter((x) => zoneAt(x, zones)).length;
    this.simulation = sim;
    return null;
  }

  /** The simulation so far next to the theory: n, hits, empirical rate and the computed probability. */
  get simulationResult(): { n: number; hits: number; rate: number; probability: number; mean: number; sd: number } | null {
    const sim = this.simulation;
    const theory = this.simulationTheory();
    if (!sim || sim.landings.length === 0 || !theory) return null;
    const n = sim.landings.length;
    return { n, hits: sim.hits, rate: sim.hits / n, probability: zoneProbability(theory, this.level.zones ?? []), ...theory };
  }

  /** Landing point of the simulated launch as a random variable X ~ N(mean, sd²). */
  private simulationTheory(): { mean: number; sd: number } | null {
    const sim = this.simulation;
    const wind = this.level.wind;
    if (!sim || !wind) return null;
    const velocity = new Trajectory({ origin: this.level.launcher, speed: sim.speed, angle: toRadians(sim.angle), gravity: 0 }).velocity;
    return landingDistribution(this.level.launcher, velocity, this.effectiveGravity, wind, this.view.yMin);
  }

  /**
   * "Formel eingeben": the player types f(x) = a·x² + b·x + c and the launch
   * is derived from the function alone:
   *
   *   the curve must pass through the launch point:   f(x0) = y0
   *   launch slope  = f'(x0) = 2a·x0 + b              →  α = arctan f'(x0)
   *   a = −g / (2·vx²)                                →  vx = √(g / −2a)
   *   v0 = vx / cos α = vx · √(1 + f'(x0)²)
   */
  launchFromFunction(a: number, b: number, c: number): string | null {
    if (this.phase !== 'aiming') return 'Warte, bis der Wurf zu Ende ist.';
    if (![a, b, c].every(Number.isFinite)) return 'Bitte alle Koeffizienten als Zahl eingeben.';
    const { x: x0, y: y0 } = this.level.launcher;
    const g = this.effectiveGravity;
    const f = new QuadraticFunction(a, b, c);

    const atStart = f.evaluate(x0);
    if (Math.abs(atStart - y0) > Math.max(0.01, 0.05 * this.k)) {
      return `Die Kurve geht nicht durch den Startpunkt: f(${num(x0)}) = ${num(atStart)}, nötig ist ${num(y0)}.`;
    }
    const slope = f.derivative().evaluate(x0);
    const lock = this.level.lockAngle;
    if (lock !== undefined && Math.abs(toDegrees(Math.atan(slope)) - lock) > 0.5) {
      return `Der Winkel ist auf ${lock}° fixiert, deine Kurve startet aber mit ${fmt(toDegrees(Math.atan(slope)))}°.`;
    }

    let speed: number;
    if (g === 0) {
      if (a !== 0) return 'Ohne Schwerkraft ist die Bahn eine Gerade: a muss 0 sein.';
      speed = this.level.aim.speed;
    } else {
      if (a >= 0) return 'Die Parabel muss nach unten geöffnet sein: a < 0.';
      speed = Math.sqrt(g / (-2 * a)) * Math.hypot(1, slope);
      if (speed > this.maxSpeed + 1e-9) return `Diese Kurve bräuchte v₀ = ${fmt(speed)} – erlaubt ist höchstens ${num(this.maxSpeed)}.`;
      const fixed = this.level.lockSpeed;
      if (fixed !== undefined && Math.abs(speed - fixed) > 0.005 * fixed) {
        return `v₀ ist auf ${num(fixed)} fixiert, deine Kurve bräuchte aber v₀ = ${fmt(speed)}.`;
      }
    }
    this.aimAngle = Math.atan(slope);
    this.aimSpeed = speed;
    this.commit();
    return null;
  }

  /** Same checks as a throw, but only draws where the entered values would lead. */
  previewFromSolution(angleDegrees: number, speed: number): string | null {
    this.previewOnly = true;
    try {
      return this.launchFromSolution(angleDegrees, speed);
    } finally {
      this.previewOnly = false;
    }
  }

  previewFromFunction(a: number, b: number, c: number): string | null {
    this.previewOnly = true;
    try {
      return this.launchFromFunction(a, b, c);
    } finally {
      this.previewOnly = false;
    }
  }

  private commit(): void {
    if (!this.previewOnly) return this.fire();
    this.check = { trajectory: this.aimTrajectory(), started: performance.now() };
    if (this.mode !== 'free') this.aimSpeed = 0;
  }

  /**
   * Animated check of entered values: the curve grows from the launch point
   * to where it would end. At the end it shows the landing point and, for
   * every target, the height of the curve there compared with the target.
   */
  private drawCheck(): void {
    const check = this.check;
    if (!check || this.phase !== 'aiming' || !check.trajectory.isFunctionOfX) return;
    const g = this.mathG;
    const cam = this.camera;
    const f = check.trajectory.asFunction();
    const x0 = check.trajectory.origin.x;
    const direction = Math.sign(check.trajectory.velocity.x);
    const edge = direction > 0 ? this.view.xMax : this.view.xMin;
    const landing = check.trajectory.landingX(this.view.yMin) ?? edge;
    const hit = this.predictFirstHit(f, x0, direction);
    const end = hit && (hit.x - x0) * direction < (landing - x0) * direction ? hit.x : landing;

    const progress = Math.min(1, (performance.now() - check.started) / 1100);
    const eased = 1 - (1 - progress) ** 2;
    const tip = x0 + (end - x0) * eased;
    drawFunction(g, cam, (x) => f.evaluate(x), x0, tip, { color: COLOR.sought, width: 3.5, alpha: 0.95 });
    drawMarker(g, cam, vec(tip, f.evaluate(tip)), COLOR.sought, 6);
    if (progress < 1) return;

    this.label(`Landung (${fmt(end)} | ${fmt(f.evaluate(end))})`, vec(end, f.evaluate(end)), COLOR.sought, 14, 4);
    for (const target of this.targets.values()) {
      if (!this.targetShown(target)) continue;
      const { x, y } = target.position;
      if ((x - x0) * direction <= 0) continue;
      const reached = (x - x0) * direction <= (end - x0) * direction;
      const text = reached ? `f(${num(x)}) = ${fmt(f.evaluate(x))}   Ziel: ${num(y)}` : `Kurve endet vor x = ${num(x)}`;
      this.label(text, target.position, COLOR.sought, 30, 34);
      if (reached) drawSegment(g, cam, vec(x, f.evaluate(x)), target.position, { color: COLOR.sought, width: 2, alpha: 0.7 });
    }
  }

  private aimTrajectory(): Trajectory {
    return new Trajectory({
      origin: this.level.launcher,
      speed: this.aimSpeed,
      angle: this.aimAngle,
      gravity: this.effectiveGravity,
    });
  }

  /** Where the ammunition sits in the stretched band while aiming. */
  private restPosition(): Vec2 {
    const pull = (this.aimSpeed / this.maxSpeed) * MAX_PULL * this.k;
    return sub(this.level.launcher, vec(Math.cos(this.aimAngle) * pull, Math.sin(this.aimAngle) * pull));
  }

  private fire(): void {
    this.check = null;
    if (this.phase !== 'aiming' || this.aimSpeed <= 0) return;
    const trajectory = this.aimTrajectory();
    const ammo = AMMO[this.ammo];
    // A fresh gust for every throw (LevelDef.wind); it acts until the first impact.
    this.windNow = this.level.wind ? sampleWind(this.windRandom, this.level.wind) : null;
    this.landed = false;
    this.landingX = null;
    this.zoneHit = false;
    this.preStep = null;
    this.projectile = this.world.add(
      new RigidBody({
        position: this.level.launcher,
        velocity: trajectory.velocity,
        shape: { kind: 'circle', radius: AMMO_RADIUS * this.k },
        mass: ammo.mass,
        restitution: ammo.restitution,
        friction: ammo.friction,
        gravityScale: ammo.gravityScale,
        acceleration: vec(this.windNow ?? 0, 0),
        tag: 'ammo',
      }),
    );
    this.flight = trajectory;
    this.flightValid = true;
    this.flightTime = 0;
    this.restTime = 0;
    this.attempts++;
    this.previousTrail = this.trail;
    this.trail = [];
    this.phase = 'flying';
    this.onChange();
  }

  // ───────────────────────── simulation ─────────────────────────

  private frame(dt: number): void {
    this.clock += dt;
    this.accumulator += dt;
    // Fixed time step: physics always advances in identical slices, so a
    // shot behaves the same on a 60 Hz and a 144 Hz display.
    while (this.accumulator >= FIXED_DT) {
      this.step();
      this.accumulator -= FIXED_DT;
    }
    this.particles.update(dt);
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.render();
  }

  private step(): void {
    const flying = this.projectile;
    // Remember the state before the step: if the ball hits the floor in it, the
    // exact landing point is reconstructed from here (see land()).
    this.preStep =
      flying && !this.landed
        ? {
            position: flying.position,
            velocity: flying.velocity,
            acceleration: add(scale(this.world.gravity, flying.gravityScale), flying.acceleration),
          }
        : null;
    for (const event of this.world.step(FIXED_DT)) this.onCollision(event);

    const ammo = this.projectile;
    if (!ammo) return;
    this.flightTime += FIXED_DT;
    const k = this.k;
    const v = this.view;
    this.restTime = length(ammo.velocity) < 0.25 * k ? this.restTime + FIXED_DT : 0;
    this.spin += (ammo.velocity.x * FIXED_DT * 1.6) / k;
    const p = ammo.position;
    const outside = p.x < v.xMin - 6 * k || p.x > v.xMax + 6 * k || p.y < v.yMin - 2 * k || p.y > v.yMax + 30 * k;
    if (outside || this.restTime > 0.6 || this.flightTime > 9) this.endFlight();
  }

  private onCollision(event: CollisionEvent): void {
    const ammo = this.projectile;
    if (ammo === null || (event.a !== ammo && event.b !== ammo)) return;
    const other = event.a === ammo ? event.b : event.a;

    if (this.targets.has(other)) return this.hitTarget(other);

    if (event.impactSpeed > 0) {
      this.flightValid = false;
      // The wind only acts during the free flight.
      ammo.acceleration = vec(0, 0);
      if (event.impactSpeed > 2.5) {
        this.shakeTime = Math.min(0.25, event.impactSpeed * 0.012);
        this.particles.burst(event.point, [0xffffff, 0xe2e8f0, 0xbfdbfe], {
          count: 8,
          speed: event.impactSpeed * 0.35,
          lifetime: 0.35,
          size: 0.07 * this.k,
          gravity: 9.81 * this.k,
        });
      }
    }
    if (other.tag === 'floor' && !this.landed) this.land();
  }

  /**
   * First contact with the floor. The ball touches it with its radius a
   * moment before its centre would reach the floor line, and somewhere inside
   * a 1/240 s step; so the landing point is the end of the free flight,
   * extrapolated from the state before this step – exactly the X of the
   * theory (chance.ts). Then: was it inside a landing zone?
   */
  private land(): void {
    this.landed = true;
    const pre = this.preStep;
    const exact = pre ? touchdownX(pre.position, pre.velocity, pre.acceleration, this.view.yMin) : null;
    const x = exact ?? this.projectile?.position.x ?? null;
    this.landingX = x;
    const zones = this.level.zones ?? [];
    if (x === null || !zoneAt(x, zones)) return;
    this.zoneHit = true;
    this.confetti(vec(x, this.view.yMin));
    this.checkSolved();
  }

  private hitTarget(body: RigidBody): void {
    const target = this.targets.get(body);
    if (!target) return;
    this.targets.delete(body);
    this.world.remove(body);
    target.hit = true;
    if (!target.isBin) target.sprite.destroy();
    this.confetti(target.position);
    this.checkSolved();
  }

  private confetti(position: Vec2): void {
    this.shakeTime = 0.25;
    this.particles.burst(position, [0xfde047, 0xf472b6, 0x60a5fa, 0x4ade80, 0xffffff], {
      count: 46,
      speed: 8 * this.k,
      lifetime: 1.1,
      size: 0.13 * this.k,
      gravity: 7 * this.k,
    });
  }

  /** Solved when every bullseye and bin is hit and – if the level has landing zones – the throw landed in one. */
  private checkSolved(): void {
    if (this.phase !== 'flying' || this.targets.size > 0) return;
    if ((this.level.zones?.length ?? 0) > 0 && !this.zoneHit) return;
    this.phase = 'solved';
    this.onSolved(this.level, this.attempts);
    this.onChange();
  }

  private endFlight(): void {
    if (this.projectile) this.world.remove(this.projectile);
    this.projectile = null;
    if (this.phase === 'flying') {
      this.phase = 'aiming';
      if (this.mode !== 'free') this.aimSpeed = 0;
      this.onMiss();
      this.onChange();
    }
  }

  // ───────────────────────── math overlay ─────────────────────────

  /**
   * Where does the flight path first meet an obstacle? Pure function analysis:
   * every candidate is an intersection of the parabola with a line.
   * (The radius of the ammunition is ignored, so real impacts happen slightly earlier.)
   */
  private predictFirstHit(f: QuadraticFunction, x0: number, direction: number): Vec2 | null {
    const candidates: Vec2[] = [];
    const within = (v: number, lo: number, hi: number) => v >= Math.min(lo, hi) && v <= Math.max(lo, hi);

    for (const body of this.blocks) {
      if (body.shape.kind !== 'box') continue;
      const left = body.position.x - body.shape.width / 2;
      const right = body.position.x + body.shape.width / 2;
      const bottom = body.position.y - body.shape.height / 2;
      const top = body.position.y + body.shape.height / 2;
      // Top and bottom faces are horizontal lines y = const.
      for (const y of [top, bottom]) {
        candidates.push(...intersectLineQuadratic(new LinearFunction(0, y), f).filter((p) => within(p.x, left, right)));
      }
      // Side faces are vertical: just evaluate f there.
      for (const x of [left, right]) {
        const y = f.evaluate(x);
        if (within(y, bottom, top)) candidates.push(vec(x, y));
      }
    }

    for (const s of this.segments) {
      if (Math.abs(s.to.x - s.from.x) < 1e-9) {
        const y = f.evaluate(s.from.x);
        if (within(y, s.from.y, s.to.y)) candidates.push(vec(s.from.x, y));
      } else {
        const line = LinearFunction.fromPoints(s.from, s.to);
        candidates.push(...intersectLineQuadratic(line, f).filter((p) => within(p.x, s.from.x, s.to.x)));
      }
    }

    const ahead = candidates.filter((p) => (p.x - x0) * direction > 0.05 * this.k);
    if (ahead.length === 0) return null;
    return ahead.reduce((best, p) => ((p.x - x0) * direction < (best.x - x0) * direction ? p : best));
  }

  private drawMathOverlay(): string[] {
    const g = this.mathG;
    const cam = this.camera;
    const level = this.level;
    const lines: string[] = [];

    this.drawGrid();
    for (const guide of (level.guides ?? []).filter((item) => this.shown(item))) {
      const quadratic = new QuadraticFunction(guide.a ?? 0, guide.m, guide.b);
      const fn = guide.fn ?? ((x: number) => quadratic.evaluate(x));
      drawFunction(g, cam, fn, guide.from, guide.to, { color: COLOR.guide, width: 2.5, alpha: 0.9 });
      const lx = guide.from + (guide.to - guide.from) * 0.12;
      if (guide.label) this.label(guide.label, vec(lx, fn(lx)), COLOR.guide, 6, -24);
    }
    const origin = level.launcher;
    drawMarker(g, cam, origin, 0xffffff, 4);
    this.label(`A(${num(origin.x)} | ${num(origin.y)})`, origin, 0xffffff, -92, -8);

    // The previous attempt stays visible, so each throw can be compared.
    for (let i = 0; i < this.previousTrail.length; i += 2) {
      const s = cam.toScreen(this.previousTrail[i]);
      g.circle(s.x, s.y, 1.8).fill({ color: 0xffffff, alpha: 0.28 });
    }
    for (let i = 0; i < this.trail.length; i += 2) {
      const s = cam.toScreen(this.trail[i]);
      g.circle(s.x, s.y, 2.2).fill({ color: COLOR.vertex, alpha: 0.85 });
    }

    const aiming = this.phase === 'aiming';
    if (aiming && this.mode !== 'free') {
      lines.push(this.mode === 'solution' ? 'Modus: Lösung eingeben' : 'Modus: Formel eingeben');
      lines.push('Rechne auf Papier – die Kurve');
      lines.push('siehst du erst nach dem Wurf.');
      return lines;
    }

    const trajectory = aiming ? this.aimTrajectory() : this.flight;
    if (!trajectory || !trajectory.isFunctionOfX) return lines;

    const f = trajectory.asFunction();
    const df = f.derivative();
    const x0 = trajectory.origin.x;
    const direction = Math.sign(trajectory.velocity.x);
    const floorY = this.view.yMin;
    const landing = trajectory.landingX(floorY);
    const edge = direction > 0 ? this.view.xMax + 2 * this.k : this.view.xMin - 2 * this.k;
    const pathEnd = landing ?? edge;

    lines.push(`f(x)  = ${f.toString()}`);
    lines.push(`f'(x) = ${f.a === 0 ? fmt(df.b) : df.toString()}`);
    lines.push(`α = ${fmt(toDegrees(Math.atan2(trajectory.velocity.y, trajectory.velocity.x)))}°    v₀ = ${fmt(length(trajectory.velocity))}`);
    lines.push(`Steigung im Start  f'(${num(x0)}) = ${fmt(df.evaluate(x0))}`);

    if (aiming) {
      const hit = this.predictFirstHit(f, x0, direction);
      const solidEnd = hit && (hit.x - x0) * direction < (pathEnd - x0) * direction ? hit.x : pathEnd;
      drawFunction(g, cam, (x) => f.evaluate(x), x0, solidEnd, { color: COLOR.path, width: 3, alpha: 0.95, dashed: true });
      if (hit && solidEnd !== pathEnd) {
        drawFunction(g, cam, (x) => f.evaluate(x), solidEnd, pathEnd, { color: COLOR.path, width: 1.5, alpha: 0.3, dashed: true });
        drawMarker(g, cam, hit, COLOR.hit);
        this.label(`P(${fmt(hit.x)} | ${fmt(hit.y)})`, hit, COLOR.hit);
        lines.push(`Schnittpunkt   P(${fmt(hit.x)} | ${fmt(hit.y)})`);
      }
      // Tangent at the launch point = launch direction.
      const slope = df.evaluate(x0);
      const unit = scale(vec(1, slope), direction / Math.hypot(1, slope));
      drawSegment(g, cam, origin, add(origin, scale(unit, 2.6 * this.k)), { color: COLOR.tangent, width: 3 });
    } else if (this.flightValid) {
      drawFunction(g, cam, (x) => f.evaluate(x), x0, pathEnd, { color: COLOR.path, width: 1.5, alpha: 0.35, dashed: true });
    }

    const vertex = f.vertex();
    if (vertex && (vertex.x - x0) * direction > 0.01 && this.phase !== 'solved') {
      drawMarker(g, cam, vertex, COLOR.vertex);
      this.label(`S(${fmt(vertex.x)} | ${fmt(vertex.y)})`, vertex, COLOR.vertex, -40, -30);
      lines.push(`Scheitelpunkt  S(${fmt(vertex.x)} | ${fmt(vertex.y)})`);
    }
    if (landing !== null && this.phase !== 'solved') {
      drawMarker(g, cam, vec(landing, floorY), COLOR.root);
      this.label(`${floorY === 0 ? 'N' : 'L'}(${fmt(landing)} | ${num(floorY)})`, vec(landing, floorY), COLOR.root, -30, 10);
      lines.push(floorY === 0 ? `Nullstelle     x = ${fmt(landing)}` : `Landung am Boden  x = ${fmt(landing)}`);
    }

    // In flight: the tangent to the path IS the direction of the velocity.
    const ammo = this.projectile;
    if (ammo && length(ammo.velocity) > 0.5) {
      const v = ammo.velocity;
      const unit = scale(v, 1 / length(v));
      const half = 1.6 * this.k;
      drawSegment(g, cam, sub(ammo.position, scale(unit, half)), add(ammo.position, scale(unit, half)), {
        color: COLOR.tangent,
        width: 3,
      });
      lines.push('');
      lines.push(`Position (${fmt(ammo.position.x)} | ${fmt(ammo.position.y)})   |v| = ${fmt(length(v))}`);
      if (Math.abs(v.x) > 1e-3) {
        const slope = v.y / v.x;
        lines.push(`Tangente  f'(x) = vy/vx = ${fmt(slope)}   (${fmt(toDegrees(Math.atan(slope)))}°)`);
      }
    }
    return lines;
  }

  /** Squared-paper grid plus the coordinate axes x = 0 and y = 0 when they are in view. */
  private drawGrid(): void {
    const g = this.mathG;
    const cam = this.camera;
    const { xMin, xMax, yMin, yMax } = this.view;
    const step = this.k < 0.5 ? 1 : 2;
    const every = 2 * step;
    const labelY = Math.min(Math.max(0, yMin), yMax);
    const labelX = Math.min(Math.max(0, xMin), xMax);
    for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) {
      const major = x % every === 0;
      drawSegment(g, cam, vec(x, yMin), vec(x, yMax), { color: COLOR.grid, width: 1, alpha: major ? 0.2 : 0.09 });
      if (major && x !== 0) this.label(num(x), vec(x, labelY), 0xfef3c7, -5, 6);
    }
    for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) {
      const major = y % every === 0;
      drawSegment(g, cam, vec(xMin, y), vec(xMax, y), { color: COLOR.grid, width: 1, alpha: major ? 0.2 : 0.09 });
      if (major && y !== 0 && y !== yMin) this.label(num(y), vec(labelX, y), 0xfef3c7, 6, -8);
    }
    // Axes: only drawn where the origin is part of the picture.
    const axis = { color: 0xfef3c7, width: 2.5, alpha: 0.85 };
    if (yMin < 0 && yMax > 0) {
      drawSegment(g, cam, vec(xMin, 0), vec(xMax, 0), axis);
      this.label('x', vec(xMax, 0), 0xfef3c7, -16, -24);
    }
    if (xMin < 0 && xMax > 0) {
      drawSegment(g, cam, vec(0, yMin), vec(0, yMax), axis);
      this.label('y', vec(0, yMax), 0xfef3c7, 8, 2);
      if (yMin < 0) this.label('0', vec(0, 0), 0xfef3c7, -14, 4);
    }
  }

  /**
   * Marks what is asked for: the unknown launch angle and speed, the
   * unknown function and the targets it has to reach. Shows the question,
   * never the answer — the arc is schematic, not the real angle.
   */
  private drawSought(): void {
    const g = this.mathG;
    const cam = this.camera;
    const level = this.level;
    const k = this.k;
    const origin = level.launcher;
    const color = COLOR.sought;
    const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 300);
    const straight = this.effectiveGravity === 0;

    // horizontal reference and a schematic angle arc at the launch point
    for (let i = 0; i < 6; i++) {
      drawSegment(g, cam, add(origin, vec(i * 0.7 * k, 0)), add(origin, vec((i * 0.7 + 0.4) * k, 0)), { color, width: 2, alpha: 0.9 });
    }
    const radius = 2.4 * k;
    const sweep = level.lockAngle ?? 50;
    for (let i = 0; i < 12; i++) {
      const a0 = toRadians((sweep * i) / 12);
      const a1 = toRadians((sweep * (i + 1)) / 12);
      const p = (a: number) => add(origin, vec(Math.cos(a) * radius, Math.sin(a) * radius));
      drawSegment(g, cam, p(a0), p(a1), { color, width: 3, alpha: pulse });
    }
    const mid = toRadians(sweep / 2);
    const angleText = level.lockAngle === undefined ? 'α = ?' : `α = ${num(level.lockAngle)}° (gegeben)`;
    this.label(angleText, add(origin, vec(Math.cos(mid) * radius, Math.sin(mid) * radius)), color, 10, -10);
    if (!straight) this.label(level.lockSpeed === undefined ? 'v₀ = ?' : `v₀ = ${num(level.lockSpeed)} (gegeben)`, origin, color, -70, -46);

    // the points the curve has to pass through – only where their position is given
    for (const target of this.targets.values()) {
      if (!this.targetShown(target)) continue;
      const s = cam.toScreen(target.position);
      g.circle(s.x, s.y, 26 + 6 * pulse).stroke({ width: 3, color, alpha: pulse });
      this.label(`Ziel (${num(target.position.x)} | ${num(target.position.y)})`, target.position, color, 30, 14);
    }
    for (const zone of (level.zones ?? []).filter((item) => this.shown(item))) {
      const middle = vec((zone.from + zone.to) / 2, this.view.yMin);
      drawSegment(g, cam, vec(zone.from, this.view.yMin), vec(zone.to, this.view.yMin), { color, width: 6, alpha: pulse });
      this.label(`Landezone ${num(zone.from)} ≤ x ≤ ${num(zone.to)}`, middle, color, -70, -40);
    }

    // the list of what is asked for, top centre
    const { xMin, xMax, yMax } = this.view;
    const anchor = vec(xMin + (xMax - xMin) * 0.4, yMax);
    const lesson = level.lesson ?? LESSONS[level.title];
    const items = ['GESUCHT', straight ? 'f(x) = m·x + b = ?' : 'f(x) = a·x² + b·x + c = ?', ...(lesson?.sought ?? []).map((item) => `• ${item}`)];
    items.forEach((item, i) => this.label(item, anchor, color, 0, 12 + i * 19));
  }

  /** Shows what has been calculated so far: points, lines, the slope triangle, the angle. */
  private drawLessonVisuals(): void {
    const g = this.mathG;
    const cam = this.camera;
    const color = 0x86efac;
    const latest = this.lessonVisuals.length - 1;
    this.lessonVisuals.forEach((visual, i) => {
      const alpha = i === latest ? 1 : 0.75;
      switch (visual.kind) {
        case 'point':
          drawMarker(g, cam, vec(visual.x, visual.y), color, i === latest ? 7 : 5);
          this.label(visual.label, vec(visual.x, visual.y), color, 12, -30);
          break;
        case 'line':
        case 'parabola': {
          const a = visual.kind === 'parabola' ? visual.a : 0;
          const b = visual.kind === 'parabola' ? visual.b : visual.m;
          const c = visual.kind === 'parabola' ? visual.c : visual.b;
          const f = (x: number) => a * x * x + b * x + c;
          drawFunction(g, cam, f, visual.from, visual.to, { color, width: 3, alpha, dashed: true });
          const lx = visual.from + (visual.to - visual.from) * 0.55;
          this.label(visual.label, vec(lx, f(lx)), color, 8, 8);
          break;
        }
        case 'triangle': {
          const [x1, y1] = visual.from;
          const [x2, y2] = visual.to;
          const corner = vec(x2, y1);
          drawSegment(g, cam, vec(x1, y1), corner, { color, width: 2.5, alpha });
          drawSegment(g, cam, corner, vec(x2, y2), { color, width: 2.5, alpha });
          drawSegment(g, cam, vec(x1, y1), vec(x2, y2), { color, width: 1.5, alpha: 0.6 });
          this.label(`Δx = ${num(x2 - x1)}`, vec((x1 + x2) / 2, y1), color, -30, 6);
          this.label(`Δy = ${num(y2 - y1)}`, vec(x2, (y1 + y2) / 2), color, 10, -8);
          break;
        }
        case 'angle': {
          const origin = vec(visual.x, visual.y);
          const radius = 2.6 * this.k;
          const rad = toRadians(visual.degrees);
          const steps = 16;
          for (let s = 0; s < steps; s++) {
            const a0 = (rad * s) / steps;
            const a1 = (rad * (s + 1)) / steps;
            drawSegment(g, cam, add(origin, vec(Math.cos(a0) * radius, Math.sin(a0) * radius)), add(origin, vec(Math.cos(a1) * radius, Math.sin(a1) * radius)), { color, width: 3, alpha });
          }
          drawSegment(g, cam, origin, add(origin, vec(radius * 1.5, 0)), { color, width: 1.5, alpha: 0.6 });
          drawSegment(g, cam, origin, add(origin, vec(Math.cos(rad) * radius * 1.5, Math.sin(rad) * radius * 1.5)), { color, width: 2.5, alpha });
          this.label(visual.label, add(origin, vec(Math.cos(rad / 2) * radius, Math.sin(rad / 2) * radius)), color, 10, -12);
          break;
        }
      }
    });
  }

  // ───────────────────────── rendering ─────────────────────────

  private render(): void {
    const { width, height } = this.app.screen;
    const cam = this.camera;
    cam.fit(width, height, this.view, GROUND_BAND);
    const k = this.k;
    const shake = this.shakeTime * 26;
    cam.shake = vec((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const m = cam.scale;

    // Backdrop: the wall ends exactly on the floor line.
    this.backdrop.position.set(width / 2, cam.groundY + 2);
    this.backdrop.scale.set(Math.max(width / 1920, cam.groundY / 1080));
    const floorScaleY = (GROUND_BAND + 40) / 216;
    this.floor.position.set(0, cam.groundY - 24 * floorScaleY + cam.shake.y);
    this.floor.width = width;
    this.floor.height = 240 * floorScaleY;

    this.sceneG.clear();
    this.bandG.clear();
    this.mathG.clear();
    this.labelsUsed = 0;

    for (const ramp of this.level.ramps) {
      drawSegment(this.sceneG, cam, ramp.from, ramp.to, { color: 0x3b2413, width: 12 });
      drawSegment(this.sceneG, cam, ramp.from, ramp.to, { color: 0xc89b6a, width: 8 });
      drawSegment(this.sceneG, cam, ramp.from, ramp.to, { color: 0xf3dcbd, width: 2, alpha: 0.8 });
    }
    for (const body of this.blocks) this.drawBooks(body);
    this.drawDataPoints();
    this.drawMarkers();
    this.drawZones();

    // Launcher, rubber band and ammunition
    const origin = this.level.launcher;
    const launcherHeight = (this.poleHeight / (276 / 320)) * m;
    this.launcher.height = launcherHeight;
    this.launcher.width = launcherHeight / 2;
    const fork = cam.toScreen(origin);
    this.launcher.position.set(fork.x, fork.y);

    const ammo = this.projectile;
    const position = ammo ? ammo.position : this.restPosition();
    const screen = cam.toScreen(position);
    this.ammoSprite.texture = this.textures[this.ammo];
    this.ammoSprite.visible = ammo !== null || this.phase === 'aiming';
    this.ammoSprite.position.set(screen.x, screen.y);
    // The plane is drawn larger than its collision circle so it reads as a plane.
    this.ammoSprite.width = this.ammoSprite.height = ((AMMO_RADIUS * k * 2) / 88) * 160 * m * (this.ammo === 'plane' ? 1.7 : 1.15);
    if (this.ammo === 'plane') {
      const v = ammo?.velocity;
      if (v && length(v) > 0.4) this.ammoSprite.rotation = -Math.atan2(v.y, v.x);
      else if (!ammo) this.ammoSprite.rotation = -this.aimAngle;
    } else {
      this.ammoSprite.rotation = ammo ? this.spin : 0;
    }

    const reach = (44 / 320) * (launcherHeight / m);
    const bandTo = ammo ? origin : position;
    for (const side of [-1, 1]) {
      const tip = add(origin, vec(side * reach, 0.1 * k));
      drawSegment(this.bandG, cam, tip, bandTo, { color: 0x422006, width: 7 });
      drawSegment(this.bandG, cam, tip, bandTo, { color: 0xd97706, width: 4 });
    }

    if (ammo) {
      this.trail.push(ammo.position);
      this.particles.emit(ammo.position, scale(ammo.velocity, -0.04), 0xffffff, 0.09 * k, 0.28);
    }

    for (const target of this.targets.values()) this.placeTarget(target);
    for (const bin of this.bins) this.placeTarget(bin);

    this.particles.draw(cam);
    const inspector = this.showMath ? this.drawMathOverlay() : [];
    if (this.showSought && this.phase !== 'solved') this.drawSought();
    this.drawCheck();
    this.drawSimulation();
    if (this.phase === 'aiming') this.drawLessonVisuals();
    for (let i = this.labelsUsed; i < this.labelPool.length; i++) this.labelPool[i].visible = false;

    this.renderInterface(width, height, inspector);
  }

  /** May sought objects be drawn right now? Always once the exercise is solved. */
  private get soughtShown(): boolean {
    return this.revealSought || this.phase === 'solved';
  }

  /** Is a level object (guide, marker, point, zone) drawn? */
  private shown(object: Classified): boolean {
    return isShown(object, this.soughtShown);
  }

  /** A hidden target becomes visible once it is hit. */
  private targetShown(target: Target): boolean {
    return target.hit || isShown(target, this.soughtShown);
  }

  private placeTarget(target: Target): void {
    target.sprite.visible = this.targetShown(target);
    const m = this.camera.scale;
    const s = this.camera.toScreen(target.position);
    if (target.isBin) {
      target.sprite.position.set(s.x, s.y);
      target.sprite.width = 1.7 * this.k * m;
      target.sprite.height = 1.8 * this.k * m;
    } else {
      const pulse = 1 + 0.05 * Math.sin(this.clock * 4);
      target.sprite.position.set(s.x, s.y);
      target.sprite.width = target.sprite.height = ((BULLSEYE_RADIUS * this.k * 2) / 108) * 160 * m * pulse;
    }
  }

  /** Landing zones: a green strip on the floor; plus where the last throw came down. */
  private drawZones(): void {
    const g = this.sceneG;
    const cam = this.camera;
    const floor = this.view.yMin;
    const zones = this.level.zones ?? [];
    for (const zone of zones.filter((item) => this.shown(item))) {
      const top = cam.toScreen(vec(zone.from, floor + 0.3 * this.k));
      const bottom = cam.toScreen(vec(zone.to, floor));
      g.rect(top.x, top.y, bottom.x - top.x, bottom.y - top.y).fill({ color: 0x4ade80, alpha: 0.35 }).stroke({ width: 2, color: 0x86efac });
      this.label(zone.label ?? `${num(zone.from)} ≤ x ≤ ${num(zone.to)}`, vec(zone.from, floor), 0x86efac, 0, 8);
    }
    if (this.landingX !== null && (zones.length > 0 || this.level.wind)) {
      const inside = zoneAt(this.landingX, zones) !== null;
      const color = inside ? 0x86efac : COLOR.root;
      drawMarker(g, cam, vec(this.landingX, floor), color, 6);
      this.label(`x = ${fmt(this.landingX)}`, vec(this.landingX, floor), color, -26, -34);
    }
  }

  /**
   * The simulated landing points as a histogram on the floor, with the
   * theory on top: n·Δx·φ(x) is the expected number of throws per bar of
   * width Δx when X ~ N(μ, σ²).
   */
  private drawSimulation(): void {
    const sim = this.simulation;
    const theory = this.simulationTheory();
    if (!sim || sim.landings.length === 0 || this.phase === 'solved') return;
    const g = this.mathG;
    const cam = this.camera;
    const floor = this.view.yMin;
    const zones = this.level.zones ?? [];
    const width = 0.25 * this.k;
    const n = sim.landings.length;
    const counts = new Map<number, number>();
    for (const x of sim.landings) {
      const bar = Math.floor(x / width);
      counts.set(bar, (counts.get(bar) ?? 0) + 1);
    }
    const curve = (x: number) => (theory && theory.sd > 0 ? n * width * normalPdf(x, theory.mean, theory.sd) : 0);
    const peak = Math.max(...counts.values(), theory ? curve(theory.mean) : 0);
    // Height of one throw: the tallest bar takes at most 40 % of the wall.
    const unit = Math.min(0.3 * this.k, (0.4 * (this.view.yMax - floor)) / peak);
    for (const [bar, count] of counts) {
      const inside = zoneAt((bar + 0.5) * width, zones) !== null;
      const top = cam.toScreen(vec(bar * width, floor + count * unit));
      const bottom = cam.toScreen(vec((bar + 1) * width, floor));
      g.rect(top.x, top.y, bottom.x - top.x, bottom.y - top.y)
        .fill({ color: inside ? 0x4ade80 : 0xfda4af, alpha: 0.75 })
        .stroke({ width: 1, color: 0x10201e, alpha: 0.6 });
    }
    if (theory && theory.sd > 0) {
      const { mean, sd } = theory;
      drawFunction(g, cam, (x) => floor + curve(x) * unit, mean - 4 * sd, mean + 4 * sd, { color: COLOR.vertex, width: 2.5, alpha: 0.95 });
      this.label(`N(μ = ${fmt(mean)}, σ = ${fmt(sd)})`, vec(mean, floor + curve(mean) * unit), COLOR.vertex, 10, -26);
    }
  }

  /** Inspector lines about chance: the wind model, the gust of this throw, the simulation. */
  private chanceLines(): string[] {
    const wind = this.level.wind;
    const zones = this.level.zones ?? [];
    if (!wind && zones.length === 0) return [];
    const lines = [''];
    if (wind) {
      lines.push(`Wind W ~ N(μ = ${num(wind.mean)}, σ = ${num(wind.sd)}), neu bei jedem Wurf`);
      lines.push(this.windNow === null ? 'Wind dieses Wurfs: –' : `Wind dieses Wurfs: ${signed(this.windNow)}`);
      lines.push('Kurve und Vorschau zeigen den Wurf OHNE Wind');
    }
    if (this.landingX !== null) {
      const where = zones.length === 0 ? '' : zoneAt(this.landingX, zones) ? '   ✓ in der Zone' : '   ✗ ausserhalb';
      lines.push(`Landung bei x = ${fmt(this.landingX)}${where}`);
    }
    const sim = this.simulationResult;
    if (sim) {
      // Standard error of a share: √(p·(1 − p) / n) – how much the rate still wobbles.
      const se = Math.sqrt((sim.probability * (1 - sim.probability)) / sim.n);
      lines.push(`Simulation: ${sim.hits} von ${sim.n} in der Zone = ${fmt(100 * sim.rate, 1)} %`);
      lines.push(`Berechnet: P = ${fmt(100 * sim.probability, 1)} %   (Schwankung ±${fmt(100 * se, 1)} %)`);
    }
    return lines;
  }

  /**
   * Vertical marker lines x = const (median, quartiles, fences), dashed.
   * Markers that name a result are sought and follow `revealSought`.
   */
  private drawMarkers(): void {
    const { yMin, yMax } = this.view;
    for (const marker of (this.level.markers ?? []).filter((item) => this.shown(item))) {
      const dash = 0.35 * this.k;
      for (let y = yMin; y < yMax; y += 2 * dash) {
        drawSegment(this.sceneG, this.camera, vec(marker.x, y), vec(marker.x, Math.min(y + dash, yMax)), { color: 0xf5d0fe, width: 2, alpha: 0.8 });
      }
      this.label(marker.label, vec(marker.x, yMax), 0xf5d0fe, 6, 4);
    }
  }

  /** Data points as pins on the wall: a coloured head with a small shadow. */
  private drawDataPoints(): void {
    const g = this.sceneG;
    for (const point of (this.level.points ?? []).filter((item) => this.shown(item))) {
      const s = this.camera.toScreen(vec(point.x, point.y));
      g.circle(s.x + 2, s.y + 3, 6).fill({ color: 0x000000, alpha: 0.25 });
      g.circle(s.x, s.y, 6).fill({ color: 0x38bdf8 }).stroke({ width: 2, color: 0x0c4a6e });
      g.circle(s.x - 2, s.y - 2, 2).fill({ color: 0xffffff, alpha: 0.8 });
      if (point.label) this.label(point.label, vec(point.x, point.y), 0xbae6fd, 8, -22);
    }
  }

  /** A box is drawn as a stack of books; colours are derived from the body id so they stay put. */
  private drawBooks(body: RigidBody): void {
    if (body.shape.kind !== 'box') return;
    const g = this.sceneG;
    const cam = this.camera;
    const w = body.shape.width * cam.scale;
    const h = body.shape.height * cam.scale;
    const { x, y } = cam.toScreen(vec(body.position.x - body.shape.width / 2, body.position.y + body.shape.height / 2));
    const palette = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706, 0x7c3aed, 0x0891b2, 0xbe185d, 0x65a30d];

    g.rect(x + 5, y + 6, w, h).fill({ color: 0x000000, alpha: 0.28 });
    const count = Math.max(1, Math.round(body.shape.height / (0.55 * this.k)));
    const bookHeight = h / count;
    for (let i = 0; i < count; i++) {
      const seed = (body.id * 7 + i * 13) % 97;
      const color = palette[seed % palette.length];
      const inset = ((seed % 5) - 2) * 0.012 * w;
      const by = y + i * bookHeight;
      const bw = w - Math.abs(inset) * 2;
      const bx = x + Math.abs(inset) + inset;
      g.roundRect(bx, by, bw, bookHeight, 3).fill({ color });
      // pages on the right, spine highlight on the left
      g.rect(bx + bw * 0.86, by + bookHeight * 0.16, bw * 0.14 - 2, bookHeight * 0.68).fill({ color: 0xfef9c3 });
      g.rect(bx + bw * 0.1, by + 2, Math.max(2, bw * 0.05), bookHeight - 4).fill({ color: 0xffffff, alpha: 0.35 });
      g.rect(bx, by + bookHeight * 0.72, bw, bookHeight * 0.28).fill({ color: 0x000000, alpha: 0.16 });
      g.roundRect(bx, by, bw, bookHeight, 3).stroke({ width: 2, color: 0x1f2937 });
    }
  }

  private renderInterface(width: number, height: number, inspector: string[]): void {
    const level = this.level;
    const pad = 16;
    this.panelG.clear();

    // Exercise panel (top left) — the "exam sheet"
    const taskWidth = Math.min(500, width * 0.4);
    this.topicText.text = this.exam ?? `${this.levelIndex < 0 ? '🎲 ZUFALLSAUFGABE' : `AUFGABE ${this.levelIndex + 1} / ${LEVELS.length}`}  ·  ${level.topic.toUpperCase()}`;
    this.titleText.text = this.exam ? 'Prüfungsaufgabe' : level.title;
    this.taskText.style.wordWrap = true;
    this.taskText.style.wordWrapWidth = taskWidth;
    this.taskText.text = this.showSolution && !this.exam ? `${level.task}\n\nLÖSUNG\n${level.solution}` : level.task;
    this.topicText.position.set(pad * 2, pad * 1.7);
    this.titleText.position.set(pad * 2, pad * 1.7 + 18);
    this.taskText.position.set(pad * 2, pad * 1.7 + 50);
    this.panel(pad, pad, taskWidth + pad * 2, this.taskText.y + this.taskText.height);

    // Inspector (top right)
    const ammoLine =
      level.ammo.length > 1
        ? level.ammo.map((kind, i) => `${kind === this.ammo ? '▶' : ' '}[${i + 1}] ${AMMO[kind].name}`).join('  ')
        : `Munition: ${AMMO[this.ammo].name}`;
    const text = ['MATHEMATICAL INSPECTOR', '', ...inspector, ...this.chanceLines(), '', ammoLine, `g = ${fmt(this.effectiveGravity, 4)}    Versuche: ${this.attempts}`];
    this.inspectorText.text = text.join('\n');
    const w = this.inspectorText.width;
    this.inspectorText.position.set(width - w - pad * 2, pad * 1.7);
    this.panel(width - w - pad * 3, pad, w + pad * 2, this.inspectorText.height + pad * 1.4);

    const common = this.exam ? 'G Gesucht   ·   M Mathe-Overlay   ·   Esc Menü' : 'H Lösung   ·   G Gesucht   ·   M Mathe-Overlay   ·   R Neustart   ·   Esc Menü';
    this.helpText.text =
      this.mode === 'free'
        ? `Munition ziehen: zielen   ·   ↑ ↓ Winkel   ·   ← → Geschwindigkeit   ·   Shift: grob   ·   Leertaste: Wurf   ·   ${common}`
        : common;
    this.helpText.position.set(width / 2, height - 10);

    this.bannerText.visible = this.phase === 'solved';
    if (this.phase === 'solved' && this.exam) {
      this.bannerText.text = '✓ Getroffen';
      this.bannerText.position.set(width / 2, height * 0.45);
      this.panel(width / 2 - 130, height * 0.45 - 40, 260, 80);
    } else if (this.phase === 'solved') {
      const stars = starsFor(this.attempts);
      const xp = stars * 10 * this.xpMultiplier;
      const last = this.levelIndex < 0 || this.levelIndex === LEVELS.length - 1;
      this.bannerText.text =
        `${'★ '.repeat(stars)}${'☆ '.repeat(3 - stars)}\n` +
        `Aufgabe gelöst in ${this.attempts} ${this.attempts === 1 ? 'Versuch' : 'Versuchen'}   +${xp} XP\n` +
        (level.next ? 'Enter: neue Zufallsaufgabe' : last ? 'Enter: zurück zum Menü' : 'Enter: nächste Aufgabe');
      this.bannerText.position.set(width / 2, height * 0.45);
      const bw = this.bannerText.width + 80;
      const bh = this.bannerText.height + 50;
      this.panel(width / 2 - bw / 2, height * 0.45 - bh / 2, bw, bh);
    }
  }

  private panel(x: number, y: number, w: number, h: number): void {
    this.panelG.roundRect(x, y, w, h, 14).fill({ color: COLOR.panel, alpha: 0.86 });
    this.panelG.roundRect(x, y, w, h, 14).stroke({ width: 1.5, color: COLOR.accent, alpha: 0.5 });
  }

  private makeText(fontFamily: string, fontSize: number, fill: number, fontWeight: 'normal' | 'bold' = 'normal'): Text {
    return new Text({ text: '', style: { fontFamily, fontSize, fill, fontWeight, lineHeight: Math.round(fontSize * 1.45) } });
  }

  /** A text label anchored to a world position, taken from a reusable pool. */
  private label(text: string, world: Vec2, color: number, dx = 10, dy = -26): void {
    let t = this.labelPool[this.labelsUsed];
    if (!t) {
      t = new Text({
        text: '',
        style: { fontFamily: MONO, fontSize: 13, fill: 0xffffff, fontWeight: 'bold', stroke: { color: 0x10201e, width: 4 } },
      });
      this.labelPool.push(t);
      this.labelLayer.addChild(t);
    }
    this.labelsUsed++;
    t.visible = true;
    if (t.text !== text) t.text = text;
    t.tint = color;
    const s = this.camera.toScreen(world);
    t.position.set(Math.round(s.x + dx), Math.round(s.y + dy));
  }
}
