import { vec } from '@arcforge/math';
import type { Option, Step } from '@arcforge/learning';
import type { Lesson } from './lessons';
import type { LevelDef } from './levels';

/**
 * Ableitungstrainer: random exercises for the derivative rules.
 *
 * Each exercise draws a function f on the board. The paper plane starts on
 * the curve in P(x₀ | f(x₀)) and glides (no gravity) along the tangent, so
 * the launch angle is α = arctan f′(x₀). A bullseye sits on that tangent a
 * few units further. Only the correct derivative hits it.
 *
 * Rules: Potenzregel, Produktregel, Quotientenregel, Kettenregel.
 */

export type DerivativeRule = 'potenz' | 'produkt' | 'quotient' | 'kette';

/** A random function with its derivative and the texts the lesson needs. */
export interface DerivativeTask {
  rule: DerivativeRule;
  f: (x: number) => number;
  df: (x: number) => number;
  /** f in readable form, e.g. "f(x) = (2x + 1)·(x² − 3)". */
  term: string;
  x0: number;
  /** Left end of the drawn curve (a quotient has a pole). */
  from?: number;
  /** Rule-specific intermediate steps; all evaluated at x₀. */
  steps: Step[];
}

const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];
const n = (v: number): string => (v < 0 ? '−' : '') + String(Math.abs(Number(v.toFixed(4))));
/** "+ 3", "− 3" for the tail of a term. */
const sgn = (v: number): string => (v < 0 ? `− ${n(-v)}` : `+ ${n(v)}`);
/** "3x", "−x", "x" */
const coef = (a: number, x = 'x'): string => (a === 1 ? x : a === -1 ? `−${x}` : `${n(a)}${x}`);
const deg = (slope: number): number => (Math.atan(slope) * 180) / Math.PI;

const RULE_NAMES: Record<DerivativeRule, string> = {
  potenz: 'Potenz- und Summenregel',
  produkt: 'Produktregel',
  quotient: 'Quotientenregel',
  kette: 'Kettenregel',
};
const RULE_FORMULAS: Record<DerivativeRule, string> = {
  potenz: '(a·xⁿ)′ = a·n·xⁿ⁻¹, Summen gliedweise ableiten',
  produkt: '(u·v)′ = u′·v + u·v′',
  quotient: '(u / v)′ = (u′·v − u·v′) / v²',
  kette: 'f(x) = h(g(x))  →  f′(x) = h′(g(x))·g′(x)',
};

/** Potenzregel: f(x) = a·x³ + b·x² + c·x + d */
function potenz(): DerivativeTask {
  const a = pick([0.5, -0.5, 1, -1]);
  const b = pick([1, -1, 2, -2, 0]);
  const c = pick([2, -2, 3, -3, 1]);
  const d = pick([1, 2, -1]);
  const x0 = pick([-1, 1, 2]);
  const f = (x: number) => a * x ** 3 + b * x ** 2 + c * x + d;
  const df = (x: number) => 3 * a * x ** 2 + 2 * b * x + c;
  const tail = (k: number, power: string) => (k === 0 ? '' : ` ${k < 0 ? '−' : '+'} ${coef(Math.abs(k), power)}`);
  const term = `f(x) = ${coef(a, 'x³')}${tail(b, 'x²')}${tail(c, 'x')} ${sgn(d)}`;
  return {
    rule: 'potenz',
    f,
    df,
    term,
    x0,
    steps: [
      {
        why: 'Für die Flugrichtung brauchst du die Ableitungsfunktion. Jeder Summand wird einzeln nach der Potenzregel abgeleitet; die Konstante fällt weg.',
        formula: RULE_FORMULAS.potenz,
        values: {
          head: ['Summand', 'Ableitung'],
          rows: [[coef(a, 'x³'), coef(3 * a, 'x²')], ...(b === 0 ? [] : [[coef(b, 'x²'), coef(2 * b)]]), [coef(c), n(c)], [n(d), '0']],
        },
        prompt: `Koeffizient vor x² in f′(x):`,
        answer: 3 * a,
        hint: 'Exponent nach vorne multiplizieren, Exponent um 1 verkleinern.',
        solution: `f′(x) = ${n(3 * a)}x² ${sgn(2 * b)}x ${sgn(c)}`,
      },
      {
        why: `Die Ableitung an der Stelle x₀ = ${x0} ist die Steigung der Kurve genau dort, wo der Flieger startet.`,
        formula: `f′(${n(x0)}) = ${n(3 * a)}·(${n(x0)})² ${sgn(2 * b)}·(${n(x0)}) ${sgn(c)}`,
        prompt: `f′(${n(x0)}) =`,
        answer: df(x0),
        hint: 'Setze x₀ in f′(x) ein. Achtung bei Quadraten von negativen Zahlen.',
        solution: `f′(${n(x0)}) = ${n(df(x0))}`,
      },
    ],
  };
}

/** Produktregel: f(x) = (p·x + q)·(x² + r) */
function produkt(): DerivativeTask {
  const p = pick([1, 2, -1]);
  const q = pick([1, -1, 2, -2]);
  const r = pick([1, -1, 2, -3]);
  const x0 = pick([-1, 0, 1]);
  const u = (x: number) => p * x + q;
  const v = (x: number) => x * x + r;
  const f = (x: number) => u(x) * v(x);
  const df = (x: number) => p * v(x) + u(x) * 2 * x;
  return {
    rule: 'produkt',
    f,
    df,
    term: `f(x) = (${coef(p)} ${sgn(q)})·(x² ${sgn(r)})`,
    x0,
    steps: [
      {
        why: 'f ist ein Produkt zweier Funktionen. Bevor du die Produktregel anwendest, brauchst du beide Faktoren und ihre Ableitungen an der Stelle x₀.',
        formula: `u(x) = ${coef(p)} ${sgn(q)},  u′(x) = ${n(p)}`,
        values: { head: ['Grösse', 'Wert'], rows: [['x₀', n(x0)]] },
        prompt: `u(${n(x0)}) =`,
        answer: u(x0),
        hint: `Setze x₀ in u(x) = ${coef(p)} ${sgn(q)} ein.`,
        solution: `u(${n(x0)}) = ${n(u(x0))},  u′ = ${n(p)}`,
      },
      {
        why: 'Jetzt der zweite Faktor: sein Wert an der Stelle x₀ geht in den ersten Summanden u′·v ein.',
        formula: `v(x) = x² ${sgn(r)},  v′(x) = 2x`,
        prompt: `v(${n(x0)}) =`,
        answer: v(x0),
        hint: 'x₀ quadrieren, dann die Konstante addieren.',
        solution: `v(${n(x0)}) = ${n(v(x0))},  v′(${n(x0)}) = ${n(2 * x0)}`,
      },
      {
        why: 'Mit allen vier Werten setzt du in die Produktregel ein: Ableitung des ersten mal zweiter Faktor plus erster Faktor mal Ableitung des zweiten.',
        formula: RULE_FORMULAS.produkt,
        values: {
          head: ['Grösse', 'Wert', 'Herkunft'],
          rows: [['u', n(u(x0)), 'aus Schritt 1'], ['u′', n(p), 'aus Schritt 1'], ['v', n(v(x0)), 'aus Schritt 2'], ['v′', n(2 * x0), '2·x₀']],
        },
        prompt: `f′(${n(x0)}) =`,
        answer: df(x0),
        hint: 'Erst die beiden Produkte ausrechnen, dann addieren.',
        solution: `f′(${n(x0)}) = ${n(p)}·${n(v(x0))} + ${n(u(x0))}·${n(2 * x0)} = ${n(df(x0))}`,
      },
    ],
  };
}

/** Quotientenregel: f(x) = (p·x + q) / (x + r) */
function quotient(): DerivativeTask {
  let p = 0;
  let q = 0;
  let r = 0;
  // p·r − q ≠ 0, otherwise f is constant
  do {
    p = pick([1, 2, 3]);
    q = pick([1, -1, 2, -2]);
    r = pick([2, 3, 4]);
  } while (p * r - q === 0);
  const x0 = pick([0, 1, 2]);
  const u = (x: number) => p * x + q;
  const v = (x: number) => x + r;
  const f = (x: number) => u(x) / v(x);
  const df = (x: number) => (p * v(x) - u(x)) / v(x) ** 2;
  return {
    rule: 'quotient',
    from: -r + 0.35,
    f,
    df,
    term: `f(x) = (${coef(p)} ${sgn(q)}) / (x ${sgn(r)})`,
    x0,
    steps: [
      {
        why: 'f ist ein Bruch aus zwei Funktionen. Für die Quotientenregel brauchst du Zähler u, Nenner v und ihre Ableitungen an der Stelle x₀.',
        formula: `u(x) = ${coef(p)} ${sgn(q)},  v(x) = x ${sgn(r)}`,
        values: { head: ['Grösse', 'Wert'], rows: [['x₀', n(x0)], ['u′', n(p)], ['v′', '1']] },
        prompt: `u(${n(x0)}) =`,
        answer: u(x0),
        hint: 'x₀ in den Zähler einsetzen.',
        solution: `u(${n(x0)}) = ${n(u(x0))}`,
      },
      {
        why: 'Der Nenner kommt in der Formel zweimal vor: im Zähler als Faktor und unten im Quadrat.',
        formula: `v(${n(x0)}) = ${n(x0)} ${sgn(r)}`,
        prompt: `v(${n(x0)}) =`,
        answer: v(x0),
        hint: 'x₀ in den Nenner einsetzen.',
        solution: `v(${n(x0)}) = ${n(v(x0))}`,
      },
      {
        why: 'Jetzt alles einsetzen. Merkhilfe: «NAZ − ZAN durch N²» – Nenner mal Ableitung Zähler minus Zähler mal Ableitung Nenner.',
        formula: RULE_FORMULAS.quotient,
        values: {
          head: ['Grösse', 'Wert', 'Herkunft'],
          rows: [['u', n(u(x0)), 'aus Schritt 1'], ['u′', n(p), ''], ['v', n(v(x0)), 'aus Schritt 2'], ['v′', '1', '']],
        },
        prompt: `f′(${n(x0)}) =`,
        answer: df(x0),
        hint: 'Zähler: u′·v − u·v′. Nenner: v². Brüche wie 7/16 sind als Eingabe erlaubt.',
        solution: `f′(${n(x0)}) = (${n(p)}·${n(v(x0))} − ${n(u(x0))}·1) / ${n(v(x0))}² = ${n(df(x0))}`,
      },
    ],
  };
}

/** Kettenregel: f(x) = c·(p·x + q)ᵏ */
function kette(): DerivativeTask {
  const c = pick([0.25, 0.5, -0.25]);
  const p = pick([1, 2, -1]);
  const q = pick([1, -1, 2]);
  const k = pick([2, 3]);
  const x0 = pick([0, 1, -1]);
  const g = (x: number) => p * x + q;
  const f = (x: number) => c * g(x) ** k;
  const df = (x: number) => c * k * g(x) ** (k - 1) * p;
  const power = k === 2 ? '²' : '³';
  return {
    rule: 'kette',
    f,
    df,
    term: `f(x) = ${n(c)}·(${coef(p)} ${sgn(q)})${power}`,
    x0,
    steps: [
      {
        why: 'f ist eine verkettete Funktion: Innen steht eine Gerade, aussen eine Potenz. Zuerst brauchst du den Wert der inneren Funktion an der Stelle x₀.',
        formula: `innere Funktion g(x) = ${coef(p)} ${sgn(q)},  g′(x) = ${n(p)}`,
        values: { head: ['Grösse', 'Wert'], rows: [['x₀', n(x0)]] },
        prompt: `g(${n(x0)}) =`,
        answer: g(x0),
        hint: 'x₀ in die Klammer einsetzen.',
        solution: `g(${n(x0)}) = ${n(g(x0))}`,
      },
      {
        why: 'Die äussere Funktion h(z) = c·zᵏ wird nach der Potenzregel abgeleitet und an der Stelle z = g(x₀) ausgewertet – nicht an x₀.',
        formula: `h′(z) = ${n(c)}·${k}·z${k === 2 ? '' : '²'}`,
        values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [['z = g(x₀)', n(g(x0)), 'aus Schritt 1']] },
        prompt: `äussere Ableitung h′(g(${n(x0)})) =`,
        answer: c * k * g(x0) ** (k - 1),
        hint: 'Exponent nach vorne, Exponent um 1 kleiner, dann z einsetzen.',
        solution: `h′(${n(g(x0))}) = ${n(c * k * g(x0) ** (k - 1))}`,
      },
      {
        why: 'Die Kettenregel heisst: äussere Ableitung mal innere Ableitung. Das «nachdifferenzieren» der Klammer wird am häufigsten vergessen.',
        formula: RULE_FORMULAS.kette,
        values: {
          head: ['Grösse', 'Wert', 'Herkunft'],
          rows: [['h′(g(x₀))', n(c * k * g(x0) ** (k - 1)), 'aus Schritt 2'], ['g′(x₀)', n(p), 'Steigung der Klammer']],
        },
        prompt: `f′(${n(x0)}) =`,
        answer: df(x0),
        hint: 'Multipliziere die äussere Ableitung mit der inneren.',
        solution: `f′(${n(x0)}) = ${n(c * k * g(x0) ** (k - 1))}·${n(p)} = ${n(df(x0))}`,
      },
    ],
  };
}

const MAKERS: Record<DerivativeRule, () => DerivativeTask> = { potenz, produkt, quotient, kette };

/** A task whose tangent is neither flat nor too steep to aim at. */
export function derivativeTask(rule: DerivativeRule = pick(Object.keys(MAKERS) as DerivativeRule[])): DerivativeTask {
  for (;;) {
    const task = MAKERS[rule]();
    const slope = task.df(task.x0);
    if (Math.abs(slope) >= 0.2 && Math.abs(slope) <= 4 && Number.isFinite(task.f(task.x0))) return task;
  }
}

/** The approach question: which rule fits this function? */
function approach(rule: DerivativeRule, term: string): Lesson['approach'] {
  const feedback: Record<DerivativeRule, string> = {
    potenz: 'f ist eine Summe von Potenzen von x – jeder Summand wird einzeln abgeleitet.',
    produkt: 'f ist ein Produkt aus zwei Funktionen von x. Einfach beide Faktoren einzeln abzuleiten und zu multiplizieren ist falsch.',
    quotient: 'f ist ein Bruch, in dem x im Zähler und im Nenner vorkommt.',
    kette: 'In der Klammer steht selbst eine Funktion von x, und die Klammer wird potenziert – eine Verkettung.',
  };
  const options: Option[] = (Object.keys(RULE_NAMES) as DerivativeRule[]).map((r) => ({
    text: `${RULE_NAMES[r]}: ${RULE_FORMULAS[r]}`,
    correct: r === rule || undefined,
    feedback: r === rule ? `Richtig. ${feedback[r]}` : `Passt hier nicht. Schau dir den Aufbau von ${term.replace('f(x) = ', '')} an: ${feedback[rule]}`,
  }));
  return { question: `Welche Ableitungsregel brauchst du für ${term}?`, options };
}

export function derivativeLevel(rule?: DerivativeRule): LevelDef {
  const task = derivativeTask(rule);
  const { f, df, x0 } = task;
  const y0 = f(x0);
  const slope = df(x0);
  const b = y0 - slope * x0;
  // The bullseye sits on the tangent, horizontally 3–5 units away, but at most 4.5 units higher or lower.
  const dx = Math.min(5, 4.5 / Math.abs(slope));
  const target = vec(x0 + dx, y0 + slope * dx);
  const view = { xMin: x0 - 4, xMax: x0 + 10, yMin: Math.min(y0, target.y) - 3, yMax: Math.min(y0, target.y) + 4 };
  view.yMax = Math.max(view.yMax, Math.max(y0, target.y) + 2);
  // keep roughly the 2:1 shape of the screen
  const height = view.yMax - view.yMin;
  view.xMax = Math.max(view.xMax, view.xMin + 2 * height);

  const angle = deg(slope);
  // The rule steps are curriculum; the last one, f′(x₀), is the key result. The angle only
  // operates the slingshot here, so it is a physics step (calculated automatically for students).
  const steps: Step[] = [
    ...task.steps.map((step, i) => (i === task.steps.length - 1 ? { ...step, kind: 'math' as const, key: true } : { ...step, kind: 'math' as const })),
    {
      kind: 'physics',
      why: 'Die Ableitung ist die Steigung der Tangente. Die Schleuder wird aber mit einem Winkel eingestellt – also rechnest du die Steigung in einen Winkel um.',
      formula: 'tan α = f′(x₀)  →  α = arctan f′(x₀)',
      values: { head: ['Grösse', 'Wert', 'Herkunft'], rows: [[`f′(${n(x0)})`, n(slope), 'letzter Schritt']] },
      prompt: 'α = arctan f′(x₀) in Grad =',
      answer: angle,
      tolerance: 0.06,
      hint: 'Taschenrechner auf DEG stellen.',
      solution: `α ≈ ${angle.toFixed(2)}°`,
      visual: { kind: 'angle', x: x0, y: y0, degrees: angle, label: `α ≈ ${angle.toFixed(2)}°` },
    },
  ];
  // The last rule step draws the tangent.
  const last = steps[steps.length - 2];
  last.visual = { kind: 'line', m: slope, b, from: x0 - 2, to: target.x + 1, label: `t: y = ${n(slope)}x ${sgn(b)}` };

  const lesson: Lesson = {
    skills: ['Ableitung & Tangente'],
    given: [task.term, `Start auf der Kurve in P(${n(x0)} | ${n(y0)})`, 'Papierflieger ohne Schwerkraft: er fliegt geradeaus in Startrichtung'],
    sought: [`f′(${n(x0)}) mit der ${RULE_NAMES[task.rule]}`, 'Steigungswinkel α der Tangente'],
    approach: approach(task.rule, task.term),
    theory:
      'Die Ableitung f′(x₀) ist die Steigung der Tangente an f im Punkt (x₀ | f(x₀)). Wer entlang der Tangente startet, fliegt genau in die Richtung, in die die Kurve dort zeigt.',
    steps,
    expected: { angle, f: [0, slope, b] },
  };

  return {
    topic: 'Differentialrechnung',
    title: `Ableitungstrainer: ${RULE_NAMES[task.rule]}`,
    task:
      `An der Tafel steht ${task.term}. Der Papierflieger startet auf der Kurve in P(${n(x0)} | ${n(y0)}) und gleitet geradeaus ` +
      'entlang der Tangente. Die Zielscheibe klebt auf dieser Tangente.\n\n' +
      `Bestimme f′(${n(x0)}) mit der passenden Ableitungsregel und daraus den Winkel α.`,
    solution: `${steps.slice(0, -1).map((s) => s.solution).join('\n')}\nα = arctan(${n(slope)}) ≈ ${angle.toFixed(2)}°`,
    gravity: 0,
    view,
    launcher: vec(x0, y0),
    ammo: ['plane'],
    aim: { angle: 0, speed: 12 },
    blocks: [],
    ramps: [],
    // On the tangent: its position gives f′(x₀) away.
    bullseyes: [{ x: target.x, y: target.y, sought: true }],
    bins: [],
    guides: [{ label: task.term.replace('f(x) = ', 'f(x) = '), m: 0, b: 0, fn: f, from: Math.max(view.xMin, task.from ?? -Infinity), to: view.xMax }],
    lesson,
    next: () => derivativeLevel(),
  };
}
