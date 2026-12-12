import { vec, type RealFunction, type Vec2 } from '@arcforge/math';
import type { Graphics } from 'pixi.js';
import type { Camera } from './camera';

export interface LineStyle {
  color: number;
  width?: number;
  alpha?: number;
  dashed?: boolean;
}

/** Plots y = f(x) between two x values by sampling it into short segments. */
export function drawFunction(
  g: Graphics,
  camera: Camera,
  f: RealFunction,
  xStart: number,
  xEnd: number,
  style: LineStyle,
): void {
  const segments = Math.max(1, Math.ceil(Math.abs(xEnd - xStart) / 0.15));
  for (let i = 0; i < segments; i++) {
    if (style.dashed && i % 2 === 1) continue;
    const xa = xStart + ((xEnd - xStart) * i) / segments;
    const xb = xStart + ((xEnd - xStart) * (i + 1)) / segments;
    const a = camera.toScreen(vec(xa, f(xa)));
    const b = camera.toScreen(vec(xb, f(xb)));
    g.moveTo(a.x, a.y).lineTo(b.x, b.y);
  }
  g.stroke({ width: style.width ?? 2, color: style.color, alpha: style.alpha ?? 1, cap: 'round' });
}

export function drawSegment(g: Graphics, camera: Camera, from: Vec2, to: Vec2, style: LineStyle): void {
  const a = camera.toScreen(from);
  const b = camera.toScreen(to);
  g.moveTo(a.x, a.y)
    .lineTo(b.x, b.y)
    .stroke({ width: style.width ?? 2, color: style.color, alpha: style.alpha ?? 1, cap: 'round' });
}

/** A marker with a soft halo, e.g. for roots, vertices and intersections. */
export function drawMarker(g: Graphics, camera: Camera, p: Vec2, color: number, radius = 5): void {
  const s = camera.toScreen(p);
  g.circle(s.x, s.y, radius * 2.2).fill({ color, alpha: 0.22 });
  g.circle(s.x, s.y, radius).fill({ color });
  g.circle(s.x, s.y, radius).stroke({ width: 1.5, color: 0xffffff, alpha: 0.9 });
}
