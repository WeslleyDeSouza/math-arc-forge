import { vec, type Vec2 } from '@arcforge/math';

/** The part of the world a level shows: x from xMin to xMax, y from yMin (the floor) to yMax. */
export interface ViewWindow {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

/**
 * Maps world coordinates (y up) to screen coordinates (pixels, y down).
 * This is itself a pair of linear functions:
 *
 *   sx =  scale·(x − xMin) + offsetX
 *   sy = −scale·(y − yMin) + groundY
 */
export class Camera {
  /** Pixels per world unit. */
  scale = 40;
  offsetX = 0;
  /** Screen y of the bottom edge of the view window (the floor). */
  groundY = 600;
  xMin = 0;
  yMin = 0;
  /** Screen-shake displacement in pixels. */
  shake: Vec2 = vec(0, 0);

  /** Fit the view window into the viewport, leaving `groundBand` pixels below it. */
  fit(screenWidth: number, screenHeight: number, view: ViewWindow, groundBand: number): void {
    const width = view.xMax - view.xMin;
    const height = view.yMax - view.yMin;
    this.scale = Math.min(screenWidth / width, (screenHeight - groundBand) / height);
    this.offsetX = (screenWidth - width * this.scale) / 2;
    this.groundY = screenHeight - groundBand;
    this.xMin = view.xMin;
    this.yMin = view.yMin;
  }

  toScreen(p: Vec2): Vec2 {
    return vec(
      (p.x - this.xMin) * this.scale + this.offsetX + this.shake.x,
      this.groundY - (p.y - this.yMin) * this.scale + this.shake.y,
    );
  }

  toWorld(s: Vec2): Vec2 {
    return vec((s.x - this.offsetX) / this.scale + this.xMin, (this.groundY - s.y) / this.scale + this.yMin);
  }
}
