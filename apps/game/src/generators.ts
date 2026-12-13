import { vec } from '@arcforge/math';
import { derivativeLevel } from './derivative-trainer';
import { intersectionLesson, lineLesson, vertexLesson } from './lessons';
import type { LevelDef } from './levels';

/**
 * Randomly generated exercises: same type of problem, new numbers every
 * time — so the method has to be understood, not the result remembered.
 */

const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];
const n = (v: number): string => (v < 0 ? '−' : '') + String(Math.abs(Number(v.toFixed(4))));

function randomLine(): LevelDef {
  const ax = pick([2, 4, 6]);
  const ay = pick([2, 3, 4]);
  const dx = pick([12, 16, 20]);
  const m = pick([0.25, 0.5, 0.75]);
  const bx = ax + dx;
  const by = ay + m * dx;
  const midX = ax + dx / 2;
  const midY = ay + (m * dx) / 2;
  return {
    topic: 'Lineare Funktionen',
    title: 'Zufall: Gerade durch zwei Punkte',
    task:
      `Der Papierflieger gleitet geradlinig (ohne Schwerkraft) von A(${ax} | ${ay}) zur Zielscheibe in B(${bx} | ${n(by)}). ` +
      'Im Bücherregal dazwischen ist nur eine Lücke frei.\n\nBestimme m, b und den Steigungswinkel α.',
    solution: `m = ${n(by - ay)} / ${dx} = ${n(m)}\nb = ${ay} − ${n(m)}·${ax} = ${n(ay - m * ax)}\nα = arctan(${n(m)}) ≈ ${((Math.atan(m) * 180) / Math.PI).toFixed(2)}°`,
    gravity: 0,
    launcher: vec(ax, ay),
    ammo: ['plane'],
    aim: { angle: 5, speed: 12 },
    blocks: [
      { x: midX, y: (midY - 1.1) / 2, w: 1.2, h: midY - 1.1 },
      { x: midX, y: (midY + 1.1 + 18) / 2, w: 1.2, h: 18 - midY - 1.1 },
    ],
    ramps: [],
    bullseyes: [{ x: bx, y: by }],
    bins: [],
    lesson: lineLesson(ax, ay, bx, by),
    next: randomLine,
  };
}

function randomIntersection(): LevelDef {
  const xs = pick([16, 20, 24]);
  const ys = pick([8, 10, 12]);
  const m1 = pick([0.25, 0.5]);
  const m2 = pick([-0.25, -0.5, -1]);
  const b1 = ys - m1 * xs;
  const b2 = ys - m2 * xs;
  const m = (ys - 3) / (xs - 4);
  const term = (slope: number, intercept: number) => `${n(slope)}x ${intercept < 0 ? '−' : '+'} ${n(Math.abs(intercept))}`;
  return {
    topic: 'Lineare Funktionen',
    title: 'Zufall: Schnittpunkt zweier Geraden',
    task:
      `An der Wand sind zwei Schnüre gespannt: g(x) = ${term(m1, b1)} und h(x) = ${term(m2, b2)}. Die Zielscheibe klebt in ihrem Schnittpunkt S.\n\n` +
      'Berechne S und den Winkel der Geraden durch A(4 | 3) und S.',
    solution: `${n(m1 - m2)}x = ${n(b2 - b1)}  →  x = ${xs},  S(${xs} | ${ys})\nm = ${ys - 3} / ${xs - 4} = ${n(m)}\nα ≈ ${((Math.atan(m) * 180) / Math.PI).toFixed(2)}°`,
    gravity: 0,
    launcher: vec(4, 3),
    ammo: ['plane'],
    aim: { angle: 5, speed: 12 },
    blocks: [],
    ramps: [],
    bullseyes: [{ x: xs, y: ys, sought: true }],
    bins: [],
    guides: [
      { label: `g(x) = ${term(m1, b1)}`, m: m1, b: b1, from: 0, to: 36 },
      { label: `h(x) = ${term(m2, b2)}`, m: m2, b: b2, from: Math.max(0, xs - (18 - ys) / -m2), to: 36 },
    ],
    lesson: intersectionLesson(4, 3, m1, b1, m2, b2),
    next: randomIntersection,
  };
}

function randomVertex(): LevelDef {
  const sx = pick([12, 14, 16]);
  const sy = pick([8, 9, 10, 11]);
  const a = (3 - sy) / (sx - 4) ** 2;
  const binX = 2 * sx - 4; // mirror image of the launch point
  const lesson = vertexLesson(4, 3, sx, sy, 9.81);
  return {
    topic: 'Quadratische Funktionen',
    title: 'Zufall: Scheitelpunktform',
    task:
      `Ein Bücherstapel der Höhe ${sy - 1} steht bei x = ${sx}. Die Papierkugel startet in A(4 | 3), ihre Flugbahn soll den Scheitelpunkt S(${sx} | ${sy}) haben. ` +
      `Der Mülleimer steht auf dem Pult, Öffnung in K(${binX} | 3).\n\nStelle f(x) = a·(x − ${sx})² + ${sy} auf und bestimme α und v₀  (g = 9.81).`,
    solution:
      `f(4) = 3  →  ${(sx - 4) ** 2}·a = ${3 - sy}  →  a = ${n(a)}\nf′(4) = 2a·(4 − ${sx}) = ${n(2 * a * (4 - sx))}\n` +
      `α ≈ ${lesson.expected.angle.toFixed(2)}°,  v₀ ≈ ${lesson.expected.speed!.toFixed(2)}`,
    gravity: 9.81,
    launcher: vec(4, 3),
    ammo: ['paper'],
    aim: { angle: 30, speed: 10 },
    blocks: [
      { x: sx, y: (sy - 1) / 2, w: 1.2, h: sy - 1 },
      { x: binX, y: 0.7, w: 3, h: 1.4 },
    ],
    ramps: [],
    bullseyes: [],
    bins: [{ x: binX, rim: 3 }],
    lesson,
    next: randomVertex,
  };
}

/** Generators per category title. */
export const GENERATORS: Record<string, (() => LevelDef)[]> = {
  'Lineare Funktionen': [randomLine, randomIntersection],
  'Quadratische Funktionen': [randomVertex],
  Differentialrechnung: [() => derivativeLevel()],
};

export function randomLevel(topic: string): LevelDef | null {
  const generators = GENERATORS[topic];
  return generators ? pick(generators)() : null;
}
