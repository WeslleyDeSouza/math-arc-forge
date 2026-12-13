import { keySteps } from '@arcforge/learning';
import { describe, expect, it } from 'vitest';
import { GENERATORS, randomLevel } from './generators';
import { ALL_LESSONS } from './lesson-index';
import { PHYSICS_SKILLS, SKILLS, type Lesson } from './lessons';
import { LEVELS } from './levels';
import { inExam, lessonForProfile, profileSkills } from './profile';

const lessons: [string, Lesson][] = [
  ...Object.entries(ALL_LESSONS),
  ...Object.keys(GENERATORS).flatMap((topic) =>
    Array.from({ length: 10 }, (_, i) => {
      const level = randomLevel(topic)!;
      return [`${topic} #${i}`, level.lesson!] as [string, Lesson];
    }),
  ),
].filter(([, lesson]) => lesson);

describe('student profile', () => {
  it.each(lessons)('%s: asks mathematics only', (_, lesson) => {
    const student = lessonForProfile(lesson, 'student');
    expect(student.steps.every((step) => step.kind !== 'physics')).toBe(true);
    expect(student.skills.some((skill) => PHYSICS_SKILLS.includes(skill))).toBe(false);
  });

  it.each(lessons.filter(([, lesson]) => !lesson.transfer))('%s: has key results to check', (_, lesson) => {
    const student = lessonForProfile(lesson, 'student');
    expect(student.steps.length).toBeGreaterThan(0);
    expect(keySteps(student).length).toBeGreaterThan(0);
    expect(keySteps(student).every((step) => step.kind !== 'physics')).toBe(true);
  });

  it('does not measure physics skills', () => {
    const skills = profileSkills('student');
    expect(skills.length).toBe(SKILLS.length - PHYSICS_SKILLS.length);
    expect(skills.some((skill) => PHYSICS_SKILLS.includes(skill))).toBe(false);
  });

  it('keeps transfer exercises out of the exam', () => {
    const transfer = LEVELS.filter((level) => ALL_LESSONS[level.title]?.transfer);
    expect(transfer.length).toBeGreaterThan(0);
    for (const level of transfer) expect(inExam(ALL_LESSONS[level.title], 'student')).toBe(false);
    for (const level of LEVELS.filter((l) => !ALL_LESSONS[l.title]?.transfer)) expect(inExam(ALL_LESSONS[level.title], 'student')).toBe(true);
  });

  it('leaves the original lesson untouched', () => {
    const [, lesson] = lessons.find(([, l]) => l.steps.some((s) => s.kind === 'physics'))!;
    const before = lesson.steps.length;
    lessonForProfile(lesson, 'student');
    expect(lesson.steps.length).toBe(before);
  });
});

describe('expert profile', () => {
  it.each(lessons)('%s: keeps every step', (_, lesson) => {
    expect(lessonForProfile(lesson, 'expert')).toBe(lesson);
  });

  it('measures every skill and includes all exercises in the exam', () => {
    expect(profileSkills('expert')).toEqual(SKILLS);
    for (const level of LEVELS) expect(inExam(ALL_LESSONS[level.title], 'expert')).toBe(true);
  });

  it('asks the physics of the throw where the lesson has it', () => {
    const withPhysics = lessons.filter(([, l]) => l.steps.some((s) => s.kind === 'physics'));
    expect(withPhysics.length).toBeGreaterThan(5);
  });
});
