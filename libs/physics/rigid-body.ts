import { add, scale, vec, type Vec2 } from '@arcforge/math';

export type Shape =
  | { kind: 'circle'; radius: number }
  /** Axis-aligned box; the body position is its centre. */
  | { kind: 'box'; width: number; height: number }
  /** Line segment from the body position to `end` (world coordinates). */
  | { kind: 'segment'; end: Vec2 };

export interface BodyOptions {
  position: Vec2;
  shape: Shape;
  velocity?: Vec2;
  mass?: number;
  /** Static bodies never move: infinite mass. */
  isStatic?: boolean;
  /** Bounciness 0…1 (Stosszahl). */
  restitution?: number;
  /** Coulomb friction coefficient μ. */
  friction?: number;
  /** Multiplies the world's gravity for this body (a paper plane glides: < 1). */
  gravityScale?: number;
  /** Sensors report overlaps but are not solid. */
  isSensor?: boolean;
  /**
   * Extra constant acceleration on top of gravity, e.g. a horizontal wind.
   * The kinematic update below stays exact, because a sum of constant
   * accelerations is still constant.
   */
  acceleration?: Vec2;
  tag?: string;
}

let nextId = 1;

export class RigidBody {
  readonly id = nextId++;
  readonly shape: Shape;
  readonly mass: number;
  /** 1/m. Zero for static bodies, which makes every impulse formula "just work". */
  readonly invMass: number;
  readonly restitution: number;
  readonly friction: number;
  readonly gravityScale: number;
  readonly isSensor: boolean;
  readonly tag: string;
  position: Vec2;
  velocity: Vec2;
  /** Extra acceleration (see BodyOptions); may be changed during the flight, e.g. set to 0 on landing. */
  acceleration: Vec2;

  constructor(options: BodyOptions) {
    this.position = options.position;
    this.velocity = options.velocity ?? vec(0, 0);
    this.acceleration = options.acceleration ?? vec(0, 0);
    this.shape = options.shape;
    this.mass = options.mass ?? 1;
    this.invMass = options.isStatic ? 0 : 1 / this.mass;
    this.restitution = options.restitution ?? 0.3;
    this.friction = options.friction ?? 0.4;
    this.gravityScale = options.gravityScale ?? 1;
    this.isSensor = options.isSensor ?? false;
    this.tag = options.tag ?? '';
  }

  get isStatic(): boolean {
    return this.invMass === 0;
  }

  /**
   * Advance by one time step under constant acceleration a:
   *
   *   x ← x + v·dt + ½·a·dt²
   *   v ← v + a·dt
   *
   * These are the exact kinematic equations, so free flight matches the
   * analytic parabola to rounding error for ANY step size. (Plain Euler,
   * x ← x + v·dt, would drift away from it — try it and run the tests.)
   */
  integrate(dt: number, acceleration: Vec2): void {
    if (this.isStatic) return;
    this.position = add(this.position, add(scale(this.velocity, dt), scale(acceleration, 0.5 * dt * dt)));
    this.velocity = add(this.velocity, scale(acceleration, dt));
  }
}
