import { vec, type Vec2 } from '@arcforge/math';

/**
 * Maps world coordinates (grid units, y up, floor at y = 0) to screen
 * coordinates (pixels, y down). This is itself a pair of linear functions:
 *
 *   sx =  scale·x + offsetX
 *   sy = −scale·y + groundY
 */
export class Camera {
  /** Pixels per world unit. */
  scale = 40;
  offsetX = 0;
  /** Screen y of the world's ground line. */
  groundY = 600;
  /** Screen-shake displacement in pixels. */
  shake: Vec2 = vec(0, 0);

  /** Fit a world of the given size (world units) into the viewport (pixels). */
  fit(screenWidth: number, screenHeight: number, worldWidth: number, worldHeight: number, groundBand: number): void {
    this.scale = Math.min(screenWidth / worldWidth, (screenHeight - groundBand) / worldHeight);
    this.offsetX = (screenWidth - worldWidth * this.scale) / 2;
    this.groundY = screenHeight - groundBand;
  }

  toScreen(p: Vec2): Vec2 {
    return vec(p.x * this.scale + this.offsetX + this.shake.x, this.groundY - p.y * this.scale + this.shake.y);
  }

  toWorld(s: Vec2): Vec2 {
    return vec((s.x - this.offsetX) / this.scale, (this.groundY - s.y) / this.scale);
  }
}
