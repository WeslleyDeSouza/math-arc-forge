import { add, clamp, dot, length, scale, sub, vec, type Vec2 } from '@arcforge/math';
import type { RigidBody } from './rigid-body';

export interface Contact {
  a: RigidBody;
  b: RigidBody;
  /** Unit vector pointing from b towards a: the direction that pushes a out of b. */
  normal: Vec2;
  /** How far the shapes overlap. */
  depth: number;
  /** Where they touch. */
  point: Vec2;
}

type Hit = Pick<Contact, 'normal' | 'depth' | 'point'>;

/** Two circles overlap when the distance of their centres is less than r1 + r2. */
function circleVsCircle(pa: Vec2, ra: number, pb: Vec2, rb: number): Hit | null {
  const d = sub(pa, pb);
  const dist = length(d);
  if (dist >= ra + rb) return null;
  const normal = dist > 1e-9 ? scale(d, 1 / dist) : vec(0, 1);
  return { normal, depth: ra + rb - dist, point: add(pb, scale(normal, rb)) };
}

/** Clamp the circle centre into the box: that is the closest point of the box. */
function circleVsBox(pc: Vec2, r: number, centre: Vec2, width: number, height: number): Hit | null {
  const hw = width / 2;
  const hh = height / 2;
  const local = sub(pc, centre);
  const closest = vec(clamp(local.x, -hw, hw), clamp(local.y, -hh, hh));
  const d = sub(local, closest);
  const dist = length(d);

  if (dist > 1e-9) {
    if (dist >= r) return null;
    return { normal: scale(d, 1 / dist), depth: r - dist, point: add(centre, closest) };
  }
  // Centre is inside the box: leave through the nearest face.
  const dx = hw - Math.abs(local.x);
  const dy = hh - Math.abs(local.y);
  return dx < dy
    ? { normal: vec(local.x < 0 ? -1 : 1, 0), depth: dx + r, point: pc }
    : { normal: vec(0, local.y < 0 ? -1 : 1), depth: dy + r, point: pc };
}

/** Project the centre onto the segment (dot product), clamped to its ends. */
function circleVsSegment(pc: Vec2, r: number, start: Vec2, end: Vec2): Hit | null {
  const ab = sub(end, start);
  const lengthSquared = dot(ab, ab);
  // A zero-length segment is just a point.
  const t = lengthSquared > 0 ? clamp(dot(sub(pc, start), ab) / lengthSquared, 0, 1) : 0;
  const closest = add(start, scale(ab, t));
  const d = sub(pc, closest);
  const dist = length(d);
  if (dist >= r) return null;
  const normal = dist > 1e-9 ? scale(d, 1 / dist) : lengthSquared > 0 ? scale(vec(-ab.y, ab.x), 1 / Math.sqrt(lengthSquared)) : vec(0, 1);
  return { normal, depth: r - dist, point: closest };
}

/** Narrow phase. One of the two bodies must be a circle (for now). */
export function detectCollision(a: RigidBody, b: RigidBody): Contact | null {
  if (a.shape.kind !== 'circle') {
    if (b.shape.kind !== 'circle') return null;
    const flipped = detectCollision(b, a);
    return flipped && { ...flipped, a, b, normal: scale(flipped.normal, -1) };
  }
  const r = a.shape.radius;
  let hit: Hit | null;
  switch (b.shape.kind) {
    case 'circle':
      hit = circleVsCircle(a.position, r, b.position, b.shape.radius);
      break;
    case 'box':
      hit = circleVsBox(a.position, r, b.position, b.shape.width, b.shape.height);
      break;
    case 'segment':
      hit = circleVsSegment(a.position, r, b.position, b.shape.end);
      break;
  }
  return hit && { a, b, ...hit };
}

/** Below this approach speed a contact counts as resting, not bouncing. */
const RESTING_SPEED = 0.6;

/**
 * Impulse-based collision response. Returns the impact speed along the normal.
 *
 * 1. Push the bodies apart, weighted by inverse mass (static bodies don't move).
 * 2. Normal impulse:   j = −(1 + e)·vn / (1/ma + 1/mb)
 *    with vn = relative velocity along the normal and e = restitution.
 *    e = 1 is a perfectly elastic bounce, e = 0 sticks. The bouncier of the
 *    two materials wins (an eraser bounces off a wall, paper does not).
 * 3. Coulomb friction: a tangential impulse that opposes sliding but can
 *    never exceed μ·j.
 */
export function resolveCollision(contact: Contact): number {
  const { a, b, normal } = contact;
  const invMassSum = a.invMass + b.invMass;
  if (invMassSum === 0) return 0;

  const correction = scale(normal, contact.depth / invMassSum);
  a.position = add(a.position, scale(correction, a.invMass));
  b.position = sub(b.position, scale(correction, b.invMass));

  const vn = dot(sub(a.velocity, b.velocity), normal);
  if (vn >= 0) return 0; // already separating

  const e = -vn < RESTING_SPEED ? 0 : Math.max(a.restitution, b.restitution);
  const j = (-(1 + e) * vn) / invMassSum;
  a.velocity = add(a.velocity, scale(normal, j * a.invMass));
  b.velocity = sub(b.velocity, scale(normal, j * b.invMass));

  const tangent = vec(-normal.y, normal.x);
  const vt = dot(sub(a.velocity, b.velocity), tangent);
  const mu = Math.sqrt(a.friction * b.friction);
  const jt = clamp(-vt / invMassSum, -mu * j, mu * j);
  a.velocity = add(a.velocity, scale(tangent, jt * a.invMass));
  b.velocity = sub(b.velocity, scale(tangent, jt * b.invMass));

  return -vn;
}
