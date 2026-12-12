import type { MistakeKind } from './error-classifier';
import { dueSkills, skillState, type MasteryState } from './mastery-tracker';

/** How much support an exercise gives. Support fades as mastery grows. */
export type SupportLevel = 'learn' | 'train' | 'exam';

export interface Recommendation {
  skill: string;
  level: SupportLevel;
  reason: string;
}

/** Below this, the method itself is not secure yet: explain and guide. */
const NEEDS_GUIDANCE = 0.3;
/** Above this, practise under exam conditions. */
const EXAM_READY = 0.75;

export function supportLevelFor(mastery: number): SupportLevel {
  if (mastery < NEEDS_GUIDANCE) return 'learn';
  return mastery < EXAM_READY ? 'train' : 'exam';
}

const REMEDY: Record<MistakeKind, string> = {
  approach: 'häufig falscher Ansatz – Formelauswahl üben',
  calculation: 'häufig Rechenfehler – Rechenweg Schritt für Schritt prüfen',
  application: 'Anwendung unsicher – ähnliche Aufgaben mit neuen Zahlen lösen',
  precision: 'Ergebnisse zu stark gerundet – mit mehr Stellen rechnen',
};

/**
 * Decides what to practise next:
 *   1. a skill whose review is due (spaced repetition), weakest first
 *   2. otherwise the weakest skill overall
 * and with how much support, depending on the current mastery. The reason
 * names the most frequent kind of mistake, if there is one.
 */
export function recommend(state: MasteryState, skills: string[], now: number): Recommendation {
  const byMastery = (a: string, b: string) => skillState(state, a).mastery - skillState(state, b).mastery;
  const due = dueSkills(state, now).filter((skill) => skills.includes(skill)).sort(byMastery);
  // Array.sort is stable, so among equally weak skills the earlier one in the curriculum wins.
  const skill = due[0] ?? [...skills].sort(byMastery)[0];
  const s = skillState(state, skill);

  const kinds = Object.keys(s.mistakes) as MistakeKind[];
  const worst = kinds.reduce((a, b) => (s.mistakes[b] > s.mistakes[a] ? b : a));
  const reason =
    due.length > 0
      ? 'Wiederholung fällig'
      : s.due === 0
        ? 'noch nicht geübt'
        : s.mistakes[worst] >= 2
          ? REMEDY[worst]
          : 'schwächste Kompetenz';

  // A wrong approach means the method is not understood: go back to guided learning.
  const level = s.mistakes.approach >= 2 && s.mastery < EXAM_READY ? 'learn' : supportLevelFor(s.mastery);
  return { skill, level, reason };
}
