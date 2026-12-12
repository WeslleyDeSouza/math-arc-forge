import { vec, type Vec2 } from '@arcforge/math';

/** Erdbeschleunigung 9.81 (m/s², used here in grid units per s²). */
export const EARTH_GRAVITY = 9.81;

/** Gravity as an acceleration vector. y points up, so gravity is negative y. */
export const gravityVector = (g = EARTH_GRAVITY): Vec2 => vec(0, -g);
