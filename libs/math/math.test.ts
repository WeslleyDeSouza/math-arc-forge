import { describe, expect, it } from 'vitest';
import {
  LinearFunction,
  QuadraticFunction,
  bisect,
  derivative,
  intersectLineQuadratic,
  intersectLines,
  secondDerivative,
  tangentAt,
} from './index';

describe('LinearFunction', () => {
  it('is built from two points', () => {
    const f = LinearFunction.fromPoints({ x: 4, y: 3 }, { x: 24, y: 13 });
    expect(f.m).toBeCloseTo(0.5);
    expect(f.b).toBeCloseTo(1);
    expect(f.evaluate(14)).toBeCloseTo(8);
  });

  it('finds its root and slope angle', () => {
    const f = new LinearFunction(1, -2);
    expect(f.root()).toBe(2);
    expect(f.angle()).toBeCloseTo(Math.PI / 4);
    expect(new LinearFunction(0, 5).root()).toBeNull();
  });

  it('rejects vertical lines', () => {
    expect(() => LinearFunction.fromPoints({ x: 1, y: 0 }, { x: 1, y: 5 })).toThrow();
  });
});

describe('QuadraticFunction', () => {
  it('finds two, one or no roots', () => {
    expect(new QuadraticFunction(1, -5, 6).roots()).toEqual([2, 3]);
    expect(new QuadraticFunction(1, -4, 4).roots()).toEqual([2]);
    expect(new QuadraticFunction(1, 0, 1).roots()).toEqual([]);
  });

  it('degrades to a linear function when a = 0', () => {
    expect(new QuadraticFunction(0, 2, -8).roots()).toEqual([4]);
    expect(new QuadraticFunction(0, 2, -8).vertex()).toBeNull();
  });

  it('stays accurate when b² ≫ 4ac', () => {
    const [small, large] = new QuadraticFunction(1, -1e8, 1).roots();
    expect(small).toBeCloseTo(1e-8, 15);
    expect(large).toBeCloseTo(1e8, 0);
  });

  it('converts between vertex form and standard form', () => {
    const f = QuadraticFunction.fromVertex({ x: 14, y: 10 }, -0.07);
    expect(f.evaluate(4)).toBeCloseTo(3);
    expect(f.vertex()).toEqual({ x: expect.closeTo(14), y: expect.closeTo(10) });
  });

  it('has a linear derivative', () => {
    const d = new QuadraticFunction(3, 2, 1).derivative();
    expect([d.m, d.b]).toEqual([6, 2]);
  });
});

describe('derivative', () => {
  it('matches the analytic derivative', () => {
    expect(derivative(Math.sin, 1)).toBeCloseTo(Math.cos(1), 8);
    expect(derivative((x) => x ** 3, 2)).toBeCloseTo(12, 6);
    expect(secondDerivative((x) => x ** 3, 2)).toBeCloseTo(12, 3);
  });

  it('builds the tangent line', () => {
    const t = tangentAt((x) => x * x, 3);
    expect(t.m).toBeCloseTo(6);
    expect(t.b).toBeCloseTo(-9);
  });
});

describe('intersection', () => {
  it('intersects two lines', () => {
    const s = intersectLines(new LinearFunction(0.25, 5), new LinearFunction(-0.5, 20));
    expect(s).toEqual({ x: expect.closeTo(20), y: expect.closeTo(10) });
    expect(intersectLines(new LinearFunction(1, 0), new LinearFunction(1, 3))).toBeNull();
  });

  it('intersects a line with a parabola', () => {
    const pts = intersectLineQuadratic(new LinearFunction(1, 0), new QuadraticFunction(1, 0, -2));
    expect(pts.map((p) => p.x)).toEqual([-1, 2]);
    expect(pts[1].y).toBe(2);
  });

  it('finds roots by bisection', () => {
    expect(bisect((x) => x * x - 2, 0, 2)).toBeCloseTo(Math.SQRT2, 8);
    expect(bisect((x) => x * x + 1, 0, 2)).toBeNull();
  });
});
