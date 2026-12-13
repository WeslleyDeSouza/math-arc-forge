import { describe, expect, it } from 'vitest';
import { keySteps } from '@arcforge/learning';
import { GENERATORS } from './generators';
import { ALL_LESSONS } from './lesson-index';
import { LEVELS, type LevelDef } from './levels';
import { hasSought, levelObjects, soughtVisible, visibleObjects, type VisibilityContext } from './visibility';

const SAMPLES_PER_GENERATOR = 20;

/** Every hand-made level plus a batch of random exercises of every generator. */
const ALL_LEVELS: LevelDef[] = [
  ...LEVELS,
  ...Object.values(GENERATORS).flatMap((generators) => generators.flatMap((make) => Array.from({ length: SAMPLES_PER_GENERATOR }, () => make()))),
];

const lessonOf = (level: LevelDef) => level.lesson ?? ALL_LESSONS[level.title];

const ctx = (mode: VisibilityContext['mode'], over: Partial<VisibilityContext> = {}): VisibilityContext => ({
  mode,
  phase: 0,
  revealed: false,
  solved: false,
  ...over,
});

/** Situations in which nothing sought may be seen … */
const HIDDEN: [string, VisibilityContext][] = [
  ['Lernen, Verstehen', ctx('learn', { phase: 0 })],
  ['Lernen, Ansatz', ctx('learn', { phase: 1 })],
  ['Lernen, Rechnen', ctx('learn', { phase: 2 })],
  ['Trainieren ohne Hilfe', ctx('train')],
  ['Prüfung, vor der Abgabe', ctx('exam')],
];
/** … and in which everything is visible. */
const SHOWN: [string, VisibilityContext][] = [
  ['Frei spielen', ctx('free')],
  ['Lernen, Werfen', ctx('learn', { phase: 3 })],
  ['Trainieren, Ziel gezeigt', ctx('train', { revealed: true })],
  ['Prüfung, gelöst', ctx('exam', { solved: true })],
  ['Trainieren, gelöst', ctx('train', { solved: true })],
  ['Lernen, Rechnen, gelöst', ctx('learn', { phase: 2, solved: true })],
];

describe('soughtVisible: the rule table', () => {
  it('hides sought objects while the learner still has to calculate them', () => {
    for (const [name, context] of HIDDEN) expect(soughtVisible(context), name).toBe(false);
  });

  it('shows them in free play, in the throwing phase, on request in training and once solved', () => {
    for (const [name, context] of SHOWN) expect(soughtVisible(context), name).toBe(true);
  });

  it('ignores the help flag outside of training and the phase outside of learning', () => {
    expect(soughtVisible(ctx('exam', { revealed: true }))).toBe(false);
    expect(soughtVisible(ctx('exam', { phase: 3 }))).toBe(false);
    expect(soughtVisible(ctx('train', { phase: 3 }))).toBe(false);
    expect(soughtVisible(ctx('free', { phase: 0 }))).toBe(true);
  });
});

describe('every level: sought objects are hidden, given objects are always drawn', () => {
  it('draws no sought object before it may be seen', () => {
    for (const level of ALL_LEVELS) {
      for (const [name, context] of HIDDEN) {
        const drawn = visibleObjects(level, soughtVisible(context));
        for (const [kind, list] of Object.entries(drawn)) {
          expect(
            list.filter((object: { sought?: boolean }) => object.sought),
            `${level.title} · ${name} · ${kind}`,
          ).toEqual([]);
        }
      }
    }
  });

  it('always draws every given object', () => {
    for (const level of ALL_LEVELS) {
      const all = levelObjects(level);
      for (const [name, context] of [...HIDDEN, ...SHOWN]) {
        const drawn = visibleObjects(level, soughtVisible(context));
        for (const kind of Object.keys(all) as (keyof typeof all)[]) {
          const given = (all[kind] as { sought?: boolean }[]).filter((object) => !object.sought);
          expect(drawn[kind], `${level.title} · ${name} · ${kind}`).toEqual(expect.arrayContaining(given));
        }
      }
    }
  });

  it('draws everything once sought objects may be seen', () => {
    for (const level of ALL_LEVELS) {
      for (const [name, context] of SHOWN) expect(visibleObjects(level, soughtVisible(context)), `${level.title} · ${name}`).toEqual(levelObjects(level));
    }
  });
});

describe('classification of the targets', () => {
  /**
   * Levels whose targets sit on a calculated position (intersection, vertex,
   * extremum, x̄, a probability …). Every other level only has targets whose
   * coordinates are stated in the task.
   */
  const SOUGHT_LEVELS = [
    'Schnittpunkt zweier Geraden',
    'Senkrechte Geraden',
    'Scheitel und Tangente',
    'Zwei Tangenten, ein Schnittpunkt',
    'Nullstellen eines Polynoms 3. Grades',
    'Hoch- und Tiefpunkt',
    'Wendepunkt und Wendetangente',
    'Steilste Stelle der Achterbahn',
    'Steckbriefaufgabe: Achterbahn',
    'Gewinnmaximum',
    'Betriebsoptimum',
    'Grösstes Plakat unter dem Bogen',
    'Maximale Wurfweite',
    'Lose ziehen',
    'Glücksrad',
    'Bayes: Alarm im Prüfgerät',
    'Zehn Freiwürfe',
    'Mittelwert und Median',
    'Häufigkeitstreppe',
    'Ausreisser-Zaun',
    'Ein-Sigma-Bereich',
    'Regressionsflug',
  ];
  /** Random exercises whose target is a result: the intersection S, the point on the tangent. */
  const SOUGHT_GENERATED = ['Zufall: Schnittpunkt zweier Geraden', 'Ableitungstrainer:'];

  it('marks exactly the levels whose target is a result', () => {
    for (const title of SOUGHT_LEVELS) expect(LEVELS.some((level) => level.title === title), `unknown level ${title}`).toBe(true);
    const marked = LEVELS.filter(hasSought).map((level) => level.title);
    expect([...marked].sort()).toEqual([...SOUGHT_LEVELS].sort());
  });

  it('marks the random exercises by kind', () => {
    for (const level of ALL_LEVELS.filter((l) => l.next)) {
      expect(hasSought(level), level.title).toBe(SOUGHT_GENERATED.some((prefix) => level.title.startsWith(prefix)));
    }
  });

  it('has at least one sought object wherever the lesson asks for a point of the scene', () => {
    // Pragmatic: lessons that ask for an intersection, extremum, vertex, root, statistic or position.
    const POSITION = /Schnittpunkt|Scheitelpunkt|Extremstelle|Hoch-|Tiefpunkt|Wendepunkt|Nullstellen|Maximum|Betriebsoptimum|Ecken|Ort des Mülleimers|Position|Median|Mittelwert|IQR|Zaun|Regressionsgerade|E\(X\)|P\(D \| A\)|Höhe der Zielscheibe|Medianklasse|f′\(/;
    for (const level of ALL_LEVELS) {
      const lesson = lessonOf(level);
      if (!lesson) continue;
      // Exercises whose targets are stated in the task although a vertex/root is asked for elsewhere.
      const statedTarget = !SOUGHT_LEVELS.includes(level.title) && !SOUGHT_GENERATED.some((prefix) => level.title.startsWith(prefix));
      if (statedTarget) continue;
      expect(lesson.sought.some((item) => POSITION.test(item)), `${level.title}: ${lesson.sought.join(' / ')}`).toBe(true);
      expect(hasSought(level), level.title).toBe(true);
    }
  });
});

describe('the task text does not leak sought coordinates', () => {
  /** Numbers as they appear in a text: 3, −1.5, -2, 0.25 (Unicode minus or hyphen right before the digits). */
  const numbers = (text: string): number[] =>
    [...text.matchAll(/(?<![\d.])[−-]?\d+(?:\.\d+)?/g)].map((match) => Number(match[0].replace('−', '-')));
  const round = (x: number): number => Math.round(x * 100) / 100;
  const trivial = (x: number): boolean => [0, 1, -1].includes(round(x));

  /**
   * Key results that legitimately equal a number of the given data, by level
   * title: a coefficient, a data value or a coordinate that happens to have
   * the same value. They are not the sought coordinate written out.
   */
  const COINCIDENCES: Record<string, number[]> = {
    'Schnittpunkt zweier Geraden': [20], // x_S = 20 and the intercept of h(x) = −0.5x + 20
    'Senkrechte Geraden': [2], // x_S = 2, slope of f₁ and y of A(−2 | 2)
    'Parabel durch drei Punkte': [5, -4], // b = 5 and c = −4 vs. C(5 | −4)
    'Nullstellen eines Polynoms 3. Grades': [3], // largest root 3 vs. the constant term + 3
    'Hoch- und Tiefpunkt': [2], // extremum x = 2 vs. the constant term + 2
    'Steilste Stelle der Achterbahn': [2], // x_W = 2 vs. "(x + 2)" in the given approach
    'Steckbriefaufgabe: Achterbahn': [4], // x_T = 4 vs. H(0 | 4)
    Betriebsoptimum: [1.5], // k(4) = 1.5 vs. the coefficient 1.5x of K(x)
    'Mittelwert und Median': [6], // x̄ = 6 is also one of the data values
    'Ausreisser-Zaun': [4], // IQR = 4 is also one of the data values
    Glücksrad: [5], // E(X) = 5 vs. the probabilities 3/5 and 1/5
  };

  it('no key result of a hand-made lesson appears in its given data', () => {
    for (const [title, lesson] of Object.entries(ALL_LESSONS)) {
      const given = new Set(lesson.given.flatMap(numbers).map(round));
      const allowed = (COINCIDENCES[title] ?? []).map(round);
      for (const step of keySteps(lesson)) {
        const value = round(step.answer);
        if (trivial(value) || allowed.includes(value)) continue;
        expect(given.has(value), `${title}: «${step.prompt}» = ${value} is in ${JSON.stringify(lesson.given)}`).toBe(false);
      }
    }
  });

  it('lists only real coincidences as exceptions', () => {
    for (const [title, values] of Object.entries(COINCIDENCES)) {
      const lesson = ALL_LESSONS[title];
      const keys = keySteps(lesson).map((step) => round(step.answer));
      const given = lesson.given.flatMap(numbers).map(round);
      for (const value of values) expect(keys.includes(value) && given.includes(value), `${title}: ${value}`).toBe(true);
    }
  });

  it('no sought target is written as a point "(x | y)" in the task or the given data', () => {
    const pairs = (text: string): string[] =>
      [...text.matchAll(/\(\s*([−-]?\d+(?:\.\d+)?)\s*\|\s*([−-]?\d+(?:\.\d+)?)\s*\)/g)].map(
        (match) => `${round(Number(match[1].replace('−', '-')))}|${round(Number(match[2].replace('−', '-')))}`,
      );
    for (const level of ALL_LEVELS) {
      const lesson = lessonOf(level);
      const written = new Set([level.task, ...(lesson?.given ?? [])].flatMap(pairs));
      const sought = [
        ...level.bullseyes.filter((b) => b.sought).map((b) => `${round(b.x)}|${round(b.y)}`),
        ...level.bins.filter((b) => b.sought).map((b) => `${round(b.x)}|${round(b.rim)}`),
      ];
      for (const point of sought) expect(written.has(point), `${level.title}: (${point}) is written in the task`).toBe(false);
    }
  });
});
