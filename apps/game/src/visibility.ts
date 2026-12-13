import type { LevelDef } from './levels';

/**
 * Given vs. sought: what the game world may show without giving the answer
 * away. Pure (no PixiJS), so the rules can be tested for every level.
 *
 * Given objects (stated in the task, data, drawn diagrams) are always shown.
 * Sought objects (a target sitting on a vertex, a marker line at x̄ …) depend
 * on the support level:
 *   free   always visible
 *   learn  hidden while understanding, choosing the approach and calculating;
 *          visible from phase 3 (Werfen) on
 *   train  hidden until the learner asks for it ("🎯 Ziel zeigen", counts as help)
 *   exam   hidden until the exercise is solved
 * Once an exercise is solved everything is visible.
 */

export type SupportMode = 'learn' | 'train' | 'exam' | 'free';

export interface VisibilityContext {
  mode: SupportMode;
  /** Lernen: 0 Verstehen, 1 Ansatz, 2 Rechnen, 3 Werfen. Ignored in the other modes. */
  phase: number;
  /** Trainieren: the learner clicked "🎯 Ziel zeigen". */
  revealed: boolean;
  /** The exercise is solved (or submitted). */
  solved: boolean;
}

/** The phase of Lernen from which the sought objects are drawn (Werfen). */
export const LEARN_REVEAL_PHASE = 3;

/** May the sought objects of the current exercise be drawn? */
export function soughtVisible(ctx: VisibilityContext): boolean {
  if (ctx.solved) return true;
  switch (ctx.mode) {
    case 'free':
      return true;
    case 'learn':
      return ctx.phase >= LEARN_REVEAL_PHASE;
    case 'train':
      return ctx.revealed;
    case 'exam':
      return false;
  }
}

/** Anything that can be marked as sought. */
export interface Classified {
  sought?: boolean;
}

/** Is this object drawn? Given objects always, sought ones only when `showSought`. */
export function isShown(object: Classified, showSought: boolean): boolean {
  return showSought || !object.sought;
}

/** The world objects of a level that can be given or sought. */
type Objects = Required<Pick<LevelDef, 'bullseyes' | 'bins' | 'points' | 'markers' | 'guides' | 'zones'>>;

/** Every classifiable object of a level, with empty lists for the optional ones. */
export function levelObjects(level: LevelDef): Objects {
  return {
    bullseyes: level.bullseyes,
    bins: level.bins,
    points: level.points ?? [],
    markers: level.markers ?? [],
    guides: level.guides ?? [],
    zones: level.zones ?? [],
  };
}

/** Does the level have anything to hide at all? */
export function hasSought(level: LevelDef): boolean {
  return Object.values(levelObjects(level)).some((list: Classified[]) => list.some((object) => object.sought));
}

/** The objects of a level that are drawn when sought objects may (or may not) be shown. */
export function visibleObjects(level: LevelDef, showSought: boolean): Objects {
  const all = levelObjects(level);
  const keep = <T extends Classified>(list: T[]): T[] => list.filter((object) => isShown(object, showSought));
  return {
    bullseyes: keep(all.bullseyes),
    bins: keep(all.bins),
    points: keep(all.points),
    markers: keep(all.markers),
    guides: keep(all.guides),
    zones: keep(all.zones),
  };
}
