/**
 * The learning layer on top of an exercise. A lesson walks through it in
 * four phases:
 *
 *   1. understand – what is given, what is asked for
 *   2. approach   – pick the right method (and learn why the others are wrong)
 *   3. calculate  – intermediate results, checked one by one
 *   4. apply      – enter the result and see what happens
 */
export interface Option {
  text: string;
  correct?: boolean;
  /** Shown after choosing: why it is right or wrong. */
  feedback: string;
}

/** A small table of known values, e.g. the coordinates of two points. */
export interface ValueTable {
  head: string[];
  rows: string[][];
}

/**
 * What a solved step adds to the picture, in world coordinates:
 * a point (e.g. the intersection S), a straight line or parabola,
 * a slope triangle between two points, or the launch angle.
 */
export type Visual =
  | { kind: 'point'; x: number; y: number; label: string }
  | { kind: 'line'; m: number; b: number; from: number; to: number; label: string }
  | { kind: 'parabola'; a: number; b: number; c: number; from: number; to: number; label: string }
  | { kind: 'triangle'; from: [number, number]; to: [number, number] }
  | { kind: 'angle'; x: number; y: number; degrees: number; label: string };

export interface Step {
  /** Drawn into the scene once the step is solved. */
  visual?: Visual;
  /** Why this intermediate result is needed – the goal of the step in plain words. */
  why?: string;
  /** The rule that is used, e.g. "m = (y_B − y_A) / (x_B − x_A)". */
  formula?: string;
  /** Which known values go into the rule. */
  values?: ValueTable;
  prompt: string;
  answer: number;
  /** Accepted deviation; defaults to 0.5 % of the answer (at least 0.01). */
  tolerance?: number;
  hint: string;
  /** The worked step, shown after a correct answer or on request. */
  solution: string;
}

/** The correct launch of an exercise, used to analyse wrong answers. */
export interface Expected {
  /** Launch angle in degrees. */
  angle: number;
  /** Launch speed; undefined when any speed works (straight flight). */
  speed?: number;
  /** Coefficients [a, b, c] of f(x) = a·x² + b·x + c. */
  f: [number, number, number];
}

export interface Lesson<Skill extends string = string> {
  skills: Skill[];
  given: string[];
  sought: string[];
  approach: { question: string; options: Option[] };
  /** Why the method works, in one or two sentences. */
  theory: string;
  steps: Step[];
  expected: Expected;
}

/** Is a typed intermediate result close enough to the expected one? */
export function checkStep(step: Step, value: number): boolean {
  const tolerance = step.tolerance ?? Math.max(0.01, Math.abs(step.answer) * 0.005);
  return Number.isFinite(value) && Math.abs(value - step.answer) <= tolerance;
}
