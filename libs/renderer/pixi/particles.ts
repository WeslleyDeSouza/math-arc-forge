import { add, scale, vec, type Vec2 } from '@arcforge/math';
import { Graphics } from 'pixi.js';
import type { Camera } from './camera';

interface Particle {
  position: Vec2;
  velocity: Vec2;
  age: number;
  lifetime: number;
  size: number;
  color: number;
  gravity: number;
}

export interface BurstOptions {
  count?: number;
  speed?: number;
  lifetime?: number;
  size?: number;
  gravity?: number;
}

/** Tiny CPU particle system: confetti, paper scraps and the ammunition's trail. */
export class ParticleSystem {
  /** Drawn with additive blending so overlapping particles glow. */
  readonly view = new Graphics();
  private particles: Particle[] = [];

  constructor() {
    this.view.blendMode = 'add';
  }

  burst(position: Vec2, colors: number[], options: BurstOptions = {}): void {
    const { count = 16, speed = 6, lifetime = 0.7, size = 0.12, gravity = 9.81 } = options;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.25 + 0.75 * Math.random());
      this.particles.push({
        position,
        velocity: vec(Math.cos(angle) * v, Math.sin(angle) * v),
        age: 0,
        lifetime: lifetime * (0.5 + Math.random()),
        size: size * (0.5 + Math.random()),
        color: colors[Math.floor(Math.random() * colors.length)],
        gravity,
      });
    }
  }

  emit(position: Vec2, velocity: Vec2, color: number, size: number, lifetime: number): void {
    this.particles.push({ position, velocity, age: 0, lifetime, size, color, gravity: 0 });
  }

  clear(): void {
    this.particles = [];
  }

  update(dt: number): void {
    for (const p of this.particles) {
      p.age += dt;
      p.velocity = vec(p.velocity.x, p.velocity.y - p.gravity * dt);
      p.position = add(p.position, scale(p.velocity, dt));
    }
    this.particles = this.particles.filter((p) => p.age < p.lifetime);
  }

  draw(camera: Camera): void {
    const g = this.view;
    g.clear();
    for (const p of this.particles) {
      const life = 1 - p.age / p.lifetime;
      const s = camera.toScreen(p.position);
      g.circle(s.x, s.y, Math.max(0.5, p.size * camera.scale * (0.4 + 0.6 * life))).fill({
        color: p.color,
        alpha: life * 0.9,
      });
    }
  }
}
