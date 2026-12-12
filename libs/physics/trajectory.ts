import { QuadraticFunction, vec, type Vec2 } from '@arcforge/math';
import { EARTH_GRAVITY } from './gravity';

export interface LaunchParams {
  origin: Vec2;
  /** Launch speed v0 in units per second. */
  speed: number;
  /** Launch angle α in radians, measured from the positive x-axis. */
  angle: number;
  /** Gravitational acceleration g in units/s² (0 = straight-line flight). */
  gravity?: number;
}

/**
 * The closed-form flight path of a projectile — no simulation involved.
 *
 * As functions of TIME:
 *   x(t) = x0 + v0·cos(α)·t
 *   y(t) = y0 + v0·sin(α)·t − ½·g·t²
 *
 * Solve x(t) for t and substitute into y(t) to eliminate time. With
 * vx = v0·cos(α),  m = tan(α)  and  k = g / (2·vx²):
 *
 *   y(x) = y0 + m·(x − x0) − k·(x − x0)²
 *
 * — a quadratic function of x. That is the bridge from physics to the
 * function analysis taught at school (roots, vertex, derivative, …).
 */
export class Trajectory {
  readonly origin: Vec2;
  readonly gravity: number;
  readonly velocity: Vec2;

  constructor(params: LaunchParams) {
    this.origin = params.origin;
    this.gravity = params.gravity ?? EARTH_GRAVITY;
    this.velocity = vec(params.speed * Math.cos(params.angle), params.speed * Math.sin(params.angle));
  }

  positionAt(t: number): Vec2 {
    return vec(
      this.origin.x + this.velocity.x * t,
      this.origin.y + this.velocity.y * t - 0.5 * this.gravity * t * t,
    );
  }

  /** Velocity is the time-derivative of position: only vy changes. */
  velocityAt(t: number): Vec2 {
    return vec(this.velocity.x, this.velocity.y - this.gravity * t);
  }

  /** True if the path can be written as y = f(x), i.e. it is not vertical. */
  get isFunctionOfX(): boolean {
    return Math.abs(this.velocity.x) > 1e-6;
  }

  /** The flight path as f(x) = a·x² + b·x + c (see class comment). */
  asFunction(): QuadraticFunction {
    if (!this.isFunctionOfX) throw new Error('A vertical shot is not a function of x.');
    const { x: x0, y: y0 } = this.origin;
    const m = this.velocity.y / this.velocity.x;
    const k = this.gravity / (2 * this.velocity.x * this.velocity.x);
    return new QuadraticFunction(-k, m + 2 * k * x0, y0 - m * x0 - k * x0 * x0);
  }

  /** When the projectile passes a given x. */
  timeAtX(x: number): number {
    return (x - this.origin.x) / this.velocity.x;
  }

  /** Highest point = vertex of the parabola. Null without gravity or when shooting downwards. */
  apex(): Vec2 | null {
    if (this.gravity <= 0 || this.velocity.y <= 0) return null;
    return this.positionAt(this.velocity.y / this.gravity);
  }

  /**
   * Where the path comes down to height `groundY`: a root of f(x) − groundY
   * that lies ahead of the launch point.
   */
  landingX(groundY = 0): number | null {
    if (!this.isFunctionOfX) return null;
    const f = this.asFunction();
    const direction = Math.sign(this.velocity.x);
    const ahead = new QuadraticFunction(f.a, f.b, f.c - groundY)
      .roots()
      .filter((x) => (x - this.origin.x) * direction > 1e-9);
    if (ahead.length === 0) return null;
    return direction > 0 ? Math.min(...ahead) : Math.max(...ahead);
  }
}
