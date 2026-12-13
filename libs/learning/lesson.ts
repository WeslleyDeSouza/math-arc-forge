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

/**
 * What a step belongs to:
 *   math     – curriculum: function equations, roots, derivatives, extrema, statistics …
 *   physics  – only needed to operate the simulation (vx, v₀, g, the launch angle when
 *              the exercise does not ask for it). In the student profile these are
 *              calculated automatically and never count as a demonstrated competency.
 */
export type StepKind = 'math' | 'physics';

export interface Step {
  /** Default 'math'. */
  kind?: StepKind;
  /**
   * A key result of the exercise (Zielgrösse). In the student profile, Trainieren
   * and Prüfung ask exactly for the key results instead of α and v₀. If no step of a
   * lesson is marked, the last math step is the key result.
   */
  key?: boolean;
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
  /**
   * Not part of the exam curriculum (e.g. reflection at a wall): offered as
   * optional transfer knowledge, left out of student-profile exams.
   */
  transfer?: boolean;
}

/** The steps the learner has to calculate in a profile. */
export function requiredSteps(lesson: Lesson, profile: 'student' | 'expert'): Step[] {
  return profile === 'expert' ? lesson.steps : lesson.steps.filter((step) => (step.kind ?? 'math') === 'math');
}

/** The key results (Zielgrössen) asked for in Trainieren and Prüfung of the student profile. */
export function keySteps(lesson: Lesson): Step[] {
  const math = lesson.steps.filter((step) => (step.kind ?? 'math') === 'math');
  const marked = math.filter((step) => step.key);
  return marked.length > 0 ? marked : math.slice(-1);
}

/** Is a typed intermediate result close enough to the expected one? */
export function checkStep(step: Step, value: number): boolean {
  const tolerance = step.tolerance ?? Math.max(0.01, Math.abs(step.answer) * 0.005);
  return Number.isFinite(value) && Math.abs(value - step.answer) <= tolerance;
}
