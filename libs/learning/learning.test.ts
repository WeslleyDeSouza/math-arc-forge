import { describe, expect, it } from 'vitest';
import { DAY, checkStep, diagnose, dueSkills, recommend, recordMistake, recordResult, skillState, supportLevelFor, type Expected, type MasteryState } from './index';

const deg = (slope: number) => (Math.atan(slope) * 180) / Math.PI;

describe('error classifier', () => {
  const line: Expected = { angle: deg(0.5), f: [0, 0.5, 1] };

  it('recognises swapped Δx and Δy as a wrong approach', () => {
    expect(diagnose(line, { angle: 63.43 })).toMatchObject({ kind: 'approach', message: expect.stringMatching(/vertauscht/) });
    expect(diagnose(line, { f: [0, 2, -5] }).kind).toBe('approach');
    expect(diagnose(line, { angle: 0.5 }).message).toMatch(/arctan/);
  });

  it('recognises slips in the calculation', () => {
    expect(diagnose(line, { angle: -26.57 })).toMatchObject({ kind: 'calculation', message: expect.stringMatching(/Vorzeichen/) });
    expect(diagnose(line, { angle: 0.4636 }).message).toMatch(/DEG/);
    expect(diagnose(line, { f: [0, 0.5, 2] }).message).toMatch(/Achsenabschnitt/);
  });

  it('falls back to a direction', () => {
    expect(diagnose(line, { angle: 40 })).toMatchObject({ kind: 'application', message: expect.stringMatching(/zu steil/) });
    expect(diagnose(line, { angle: 26.5 }).kind).toBe('precision');
  });

  // vertex S(14 | 10) through A(4 | 3):  a = −0.07, f′(4) = 1.4, vx ≈ 8.37, v0 ≈ 14.40
  const parabola: Expected = { angle: deg(1.4), speed: 14.402, f: [-0.07, 1.96, -3.72] };

  it('recognises vx entered instead of v0', () => {
    expect(diagnose(parabola, { angle: 54.46, speed: 8.37 })).toMatchObject({ kind: 'approach', message: expect.stringMatching(/vx/) });
  });

  it('judges the coefficients of a parabola one after the other', () => {
    expect(diagnose(parabola, { f: [-0.1, 1.96, -3.72] }).message).toMatch(/zu eng/);
    expect(diagnose(parabola, { f: [-0.07, -1.96, -3.72] }).message).toMatch(/Vorzeichen von b/);
    expect(diagnose(parabola, { f: [-0.07, 1.96, -3] }).message).toMatch(/c nicht/);
  });
});

describe('lesson steps', () => {
  it('accepts values within the tolerance', () => {
    const step = { prompt: '', answer: 26.565, tolerance: 0.06, hint: '', solution: '' };
    expect(checkStep(step, 26.57)).toBe(true);
    expect(checkStep(step, 26.7)).toBe(false);
    expect(checkStep({ ...step, answer: 0.5, tolerance: undefined }, 0.505)).toBe(true);
    expect(checkStep(step, NaN)).toBe(false);
  });
});

describe('mastery tracker', () => {
  const skills = ['Tangenten'];
  const now = 1_000_000;

  it('moves half-way towards each unaided score', () => {
    let state: MasteryState = {};
    state = recordResult(state, { skills, score: 1, unaided: true, now });
    expect(skillState(state, 'Tangenten').mastery).toBe(0.5);
    state = recordResult(state, { skills, score: 1, unaided: true, now });
    expect(skillState(state, 'Tangenten').mastery).toBe(0.75);
    state = recordResult(state, { skills, score: 0, unaided: true, now });
    expect(skillState(state, 'Tangenten').mastery).toBe(0.375);
  });

  it('never lowers mastery through aided attempts', () => {
    let state = recordResult({}, { skills, score: 1, unaided: true, now });
    state = recordResult(state, { skills, score: 0.25, unaided: false, now });
    expect(skillState(state, 'Tangenten').mastery).toBe(0.5);
  });

  it('doubles the review interval with every unaided success', () => {
    let state = recordResult({}, { skills, score: 1, unaided: true, now });
    expect(skillState(state, 'Tangenten').due).toBe(now + DAY);
    state = recordResult(state, { skills, score: 1, unaided: true, now });
    expect(skillState(state, 'Tangenten').due).toBe(now + 2 * DAY);
    expect(dueSkills(state, now + DAY)).toEqual([]);
    expect(dueSkills(state, now + 2 * DAY)).toEqual(['Tangenten']);
    state = recordResult(state, { skills, score: 0, unaided: true, now });
    expect(dueSkills(state, now)).toEqual(['Tangenten']);
  });
});

describe('adaptive recommendation', () => {
  const all = ['Steigung', 'Scheitelpunkt', 'Tangenten'];
  const now = 5_000_000;

  it('fades support as mastery grows', () => {
    expect([0, 0.29, 0.3, 0.74, 0.75, 1].map(supportLevelFor)).toEqual(['learn', 'learn', 'train', 'train', 'exam', 'exam']);
  });

  it('starts with the first skill and guided learning', () => {
    expect(recommend({}, all, now)).toEqual({ skill: 'Steigung', level: 'learn', reason: 'noch nicht geübt' });
  });

  it('prefers due reviews over new material', () => {
    const state = recordResult({}, { skills: ['Tangenten'], score: 1, unaided: true, now });
    expect(recommend(state, all, now + 2 * DAY)).toMatchObject({ skill: 'Tangenten', level: 'train', reason: 'Wiederholung fällig' });
  });

  it('sends the learner back to guided mode after repeated wrong approaches', () => {
    let state: MasteryState = {};
    for (const skill of all) state = recordResult(state, { skills: [skill], score: 1, unaided: true, now });
    // the other two succeed a second time (0.75); Scheitelpunkt stays at 0.5: weakest, but not due yet
    for (const skill of ['Steigung', 'Tangenten']) state = recordResult(state, { skills: [skill], score: 1, unaided: true, now });
    state = recordMistake(recordMistake(state, ['Scheitelpunkt'], 'approach'), ['Scheitelpunkt'], 'approach');
    expect(recommend(state, all, now)).toMatchObject({ skill: 'Scheitelpunkt', level: 'learn', reason: expect.stringMatching(/Ansatz/) });
  });
});
