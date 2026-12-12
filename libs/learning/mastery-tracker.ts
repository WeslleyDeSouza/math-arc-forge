import type { MistakeKind } from './error-classifier';

/** What the system knows about one skill of one learner. */
export interface SkillState {
  /** 0 … 1: how reliably exercises of this skill are solved WITHOUT help. */
  mastery: number;
  /** Consecutive unaided successes; drives the review interval. */
  streak: number;
  /** Timestamp (ms) when the skill should be reviewed. 0 = never practised. */
  due: number;
  mistakes: Record<MistakeKind, number>;
}

export type MasteryState = Record<string, SkillState>;

export interface Result {
  skills: string[];
  /** 0 … 1: quality of this attempt (1 = first try, no help). */
  score: number;
  /** True if no hints, no guidance and no preview were used. */
  unaided: boolean;
  /** Timestamp in ms. */
  now: number;
}

export const DAY = 24 * 60 * 60 * 1000;
/** From this score on an unaided attempt counts as a success. */
const SUCCESS = 0.6;

const emptySkill = (): SkillState => ({
  mastery: 0,
  streak: 0,
  due: 0,
  mistakes: { approach: 0, calculation: 0, application: 0, precision: 0 },
});

export const skillState = (state: MasteryState, skill: string): SkillState => state[skill] ?? emptySkill();

/**
 * Updates the mastery of every skill an exercise trains.
 *
 * Mastery is an exponential moving average: each result moves it half-way
 * towards the score, so recent attempts count more than old ones.
 *
 *   mastery ← mastery + ½·(score − mastery)
 *
 * Aided attempts (guided mode, hints, live preview) can raise the value a
 * little but never lower it — only unaided attempts are evidence of what
 * the learner can do alone.
 *
 * Spaced repetition: each unaided success doubles the time until the next
 * review (1, 2, 4, 8 … days); an unaided failure makes the skill due now.
 */
export function recordResult(state: MasteryState, result: Result): MasteryState {
  const next = { ...state };
  for (const skill of result.skills) {
    const s = { ...skillState(state, skill) };
    if (result.unaided || result.score > s.mastery) s.mastery += 0.5 * (result.score - s.mastery);
    if (result.unaided) {
      if (result.score >= SUCCESS) {
        s.streak += 1;
        s.due = result.now + DAY * 2 ** (s.streak - 1);
      } else {
        s.streak = 0;
        s.due = result.now;
      }
    } else if (s.due === 0) {
      s.due = result.now + DAY;
    }
    next[skill] = s;
  }
  return next;
}

export function recordMistake(state: MasteryState, skills: string[], kind: MistakeKind): MasteryState {
  const next = { ...state };
  for (const skill of skills) {
    const s = skillState(state, skill);
    next[skill] = { ...s, mistakes: { ...s.mistakes, [kind]: s.mistakes[kind] + 1 } };
  }
  return next;
}

/** Skills that were practised before and are due for a review. */
export function dueSkills(state: MasteryState, now: number): string[] {
  return Object.keys(state).filter((skill) => state[skill].due > 0 && state[skill].due <= now);
}
