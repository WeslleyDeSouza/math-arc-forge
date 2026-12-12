import { toRadians, vec } from '@arcforge/math';
import { describe, expect, it } from 'vitest';
import { PhysicsWorld, RigidBody, Trajectory, detectCollision, resolveCollision } from './index';

const launch = { origin: vec(4, 3), speed: 14.4, angle: toRadians(54.46) };

describe('Trajectory', () => {
  it('y(x) agrees with the parametric form x(t), y(t)', () => {
    const t = new Trajectory(launch);
    const f = t.asFunction();
    for (const time of [0, 0.5, 1.3, 2.2]) {
      const p = t.positionAt(time);
      expect(f.evaluate(p.x)).toBeCloseTo(p.y, 9);
    }
  });

  it('has its apex at the vertex of the parabola', () => {
    const t = new Trajectory(launch);
    const vertex = t.asFunction().vertex()!;
    const apex = t.apex()!;
    expect(apex.x).toBeCloseTo(vertex.x, 9);
    expect(apex.y).toBeCloseTo(vertex.y, 9);
    expect(t.velocityAt(t.timeAtX(apex.x)).y).toBeCloseTo(0, 9);
  });

  it('lands at the root ahead of the launch point', () => {
    const t = new Trajectory(launch);
    const x = t.landingX(0)!;
    expect(x).toBeGreaterThan(4);
    expect(t.positionAt(t.timeAtX(x)).y).toBeCloseTo(0, 9);
  });

  it('flies in a straight line without gravity', () => {
    const f = new Trajectory({ origin: vec(4, 3), speed: 10, angle: Math.atan(0.5), gravity: 0 }).asFunction();
    expect(f.a).toBeCloseTo(0, 12);
    expect(f.evaluate(24)).toBeCloseTo(13, 9);
  });
});

describe('simulation', () => {
  it('reproduces the analytic parabola in free flight', () => {
    const t = new Trajectory(launch);
    const world = new PhysicsWorld();
    const ball = world.add(
      new RigidBody({ position: launch.origin, velocity: t.velocity, shape: { kind: 'circle', radius: 0.3 } }),
    );
    const dt = 1 / 60;
    for (let i = 0; i < 120; i++) world.step(dt);
    const expected = t.positionAt(2);
    expect(ball.position.x).toBeCloseTo(expected.x, 6);
    expect(ball.position.y).toBeCloseTo(expected.y, 6);
  });

  it('bounces off the floor with the restitution factor', () => {
    const floor = new RigidBody({
      position: vec(0, -1),
      shape: { kind: 'box', width: 20, height: 2 },
      isStatic: true,
      restitution: 0.5,
    });
    const ball = new RigidBody({
      position: vec(0, 0.25),
      velocity: vec(0, -10),
      shape: { kind: 'circle', radius: 0.3 },
      restitution: 0.5,
    });
    const contact = detectCollision(ball, floor)!;
    expect(contact.normal).toEqual(vec(0, 1));
    expect(contact.depth).toBeCloseTo(0.05);
    expect(resolveCollision(contact)).toBeCloseTo(10);
    expect(ball.velocity.y).toBeCloseTo(5);
    expect(ball.position.y).toBeCloseTo(0.3);
  });

  it('conserves momentum between two moving circles', () => {
    const shape = { kind: 'circle', radius: 0.5 } as const;
    const a = new RigidBody({ position: vec(0, 0), velocity: vec(4, 0), shape, mass: 2, restitution: 1 });
    const b = new RigidBody({ position: vec(0.9, 0), velocity: vec(-1, 0), shape, mass: 1, restitution: 1 });
    resolveCollision(detectCollision(a, b)!);
    expect(2 * a.velocity.x + b.velocity.x).toBeCloseTo(7);
    expect(b.velocity.x).toBeGreaterThan(a.velocity.x);
  });

  it('collides a circle with a sloped segment', () => {
    const ramp = new RigidBody({ position: vec(0, 0), shape: { kind: 'segment', end: vec(4, 4) }, isStatic: true });
    const ball = new RigidBody({ position: vec(2, 2.3), shape: { kind: 'circle', radius: 0.3 } });
    const contact = detectCollision(ball, ramp)!;
    expect(contact.normal.x).toBeCloseTo(-Math.SQRT1_2);
    expect(contact.normal.y).toBeCloseTo(Math.SQRT1_2);
  });
});
