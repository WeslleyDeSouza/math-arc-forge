import { add, scale, type Vec2 } from '@arcforge/math';
import { detectCollision, resolveCollision } from './collision';
import { gravityVector } from './gravity';
import type { RigidBody } from './rigid-body';

export interface CollisionEvent {
  a: RigidBody;
  b: RigidBody;
  /** Approach speed along the contact normal in units per second. */
  impactSpeed: number;
  point: Vec2;
}

export class PhysicsWorld {
  readonly bodies: RigidBody[] = [];
  gravity: Vec2 = gravityVector();

  add<T extends RigidBody>(body: T): T {
    this.bodies.push(body);
    return body;
  }

  remove(body: RigidBody): void {
    const i = this.bodies.indexOf(body);
    if (i >= 0) this.bodies.splice(i, 1);
  }

  clear(): void {
    this.bodies.length = 0;
  }

  /** One fixed time step: move everything, then find and resolve overlaps. */
  step(dt: number): CollisionEvent[] {
    // Each body feels its share of gravity plus its own extra acceleration (wind).
    for (const body of this.bodies) body.integrate(dt, add(scale(this.gravity, body.gravityScale), body.acceleration));

    const events: CollisionEvent[] = [];
    for (let i = 0; i < this.bodies.length; i++) {
      for (let j = i + 1; j < this.bodies.length; j++) {
        const a = this.bodies[i];
        const b = this.bodies[j];
        if (a.isStatic && b.isStatic) continue;
        const contact = detectCollision(a, b);
        if (!contact) continue;
        // Sensors only report the overlap; nothing bounces off them.
        const impactSpeed = a.isSensor || b.isSensor ? 0 : resolveCollision(contact);
        events.push({ a, b, impactSpeed, point: contact.point });
      }
    }
    return events;
  }
}
