import { requiredSteps } from '@arcforge/learning';
import { PHYSICS_SKILLS, SKILLS, type Lesson, type Skill } from './lessons';

/**
 * What has to be calculated – independent of how much support there is
 * (Lernen / Trainieren / Prüfung / Frei spielen):
 *   student  the curriculum mathematics only; launch angle, v₀ and other
 *            physics are derived automatically from the validated result
 *   expert   everything, including the physics of the throw
 */
export type Profile = 'student' | 'expert';

export const PROFILES: { id: Profile; title: string; text: string }[] = [
  { id: 'student', title: '🎓 Student', text: 'Nur Prüfungsstoff: Funktionen, Ableitungen, Extrema, Statistik … Winkel und Geschwindigkeit rechnet ArcForge.' },
  { id: 'expert', title: '🚀 Expert', text: 'Mathe und Physik: Du berechnest auch Abwurfwinkel α und Geschwindigkeit v₀ selbst.' },
];

/**
 * The lesson for a profile. In the student profile physics steps are left out
 * (they are calculated automatically) and physics skills are not measured –
 * automatically derived values are no demonstrated competence.
 */
export function lessonForProfile(lesson: Lesson, profile: Profile): Lesson {
  if (profile === 'expert') return lesson;
  return { ...lesson, steps: requiredSteps(lesson, 'student'), skills: lesson.skills.filter((skill) => !PHYSICS_SKILLS.includes(skill)) };
}

/** Skills shown on the mastery board and measured in a profile. */
export function profileSkills(profile: Profile): Skill[] {
  return profile === 'expert' ? SKILLS : SKILLS.filter((skill) => !PHYSICS_SKILLS.includes(skill));
}

/** Student exams cover the curriculum only: transfer exercises stay out. */
export function inExam(lesson: Lesson | undefined, profile: Profile): boolean {
  return profile === 'expert' || !lesson?.transfer;
}
