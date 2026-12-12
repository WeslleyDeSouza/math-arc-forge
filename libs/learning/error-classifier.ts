import type { Expected } from './lesson';

/** What the learner entered before an attempt that failed. */
export interface Attempt {
  /** Launch angle in degrees. */
  angle?: number;
  speed?: number;
  /** Coefficients [a, b, c] of the entered function. */
  f?: [number, number, number];
}

/**
 * Why an answer was wrong — each kind calls for a different remedy:
 *
 *   approach     wrong formula or method   → practise choosing the approach
 *   calculation  right method, slipped     → check the working step by step
 *   application  no known pattern          → try a similar exercise
 *   precision    correct, rounded too much → keep more decimals
 */
export type MistakeKind = 'approach' | 'calculation' | 'application' | 'precision';

export interface Diagnosis {
  kind: MistakeKind;
  message: string;
}

const near = (value: number, target: number, tolerance: number): boolean => Math.abs(value - target) <= tolerance;
const degrees = (slope: number): number => (Math.atan(slope) * 180) / Math.PI;
const radians = (angle: number): number => (angle * Math.PI) / 180;

/**
 * Error analysis: compares a wrong answer with the correct one and tries to
 * name the mistake behind it. Each rule reproduces a typical slip — what
 * would the result be if Δx and Δy were swapped, if the calculator were in
 * radians, … — and checks whether the entered value matches that.
 *
 * A final result alone cannot always reveal the mistake; then the
 * classifier falls back to a direction ("too steep", "too slow").
 */
export function diagnose(expected: Expected, attempt: Attempt): Diagnosis {
  return attempt.f ? diagnoseFunction(expected, attempt.f) : diagnoseLaunch(expected, attempt);
}

const PRECISION: Diagnosis = { kind: 'precision', message: 'Fast! Die Werte stimmen ungefähr – rechne mit mehr Nachkommastellen.' };

function diagnoseLaunch(expected: Expected, attempt: Attempt): Diagnosis {
  const slope = Math.tan(radians(expected.angle));
  const found: Diagnosis[] = [];

  const angle = attempt.angle;
  if (angle !== undefined && !near(angle, expected.angle, 0.35)) {
    if (slope !== 0 && near(angle, degrees(1 / slope), 0.6)) {
      found.push({ kind: 'approach', message: 'Δx und Δy vertauscht? Die Steigung ist m = Δy / Δx (Höhe durch Breite), nicht Δx / Δy.' });
    } else if (near(angle, slope, 0.02) || near(angle, slope * 100, 1)) {
      found.push({ kind: 'approach', message: 'Du hast die Steigung m eingegeben. Gesucht ist der Winkel: α = arctan(m).' });
    } else if (near(angle, -expected.angle, 0.6)) {
      found.push({ kind: 'calculation', message: 'Vorzeichenfehler: Steigt oder fällt die Bahn? Achte bei Δy und Δx auf dieselbe Reihenfolge der Punkte.' });
    } else if (near(angle, radians(expected.angle), 0.02)) {
      found.push({ kind: 'calculation', message: 'Das ist der Winkel im Bogenmass. Stelle den Taschenrechner auf DEG (Grad).' });
    } else {
      const message = angle > expected.angle ? 'Der Winkel ist zu gross – die Bahn startet zu steil.' : 'Der Winkel ist zu klein – die Bahn startet zu flach.';
      found.push({ kind: 'application', message });
    }
  }

  const speed = attempt.speed;
  if (expected.speed !== undefined && speed !== undefined && !near(speed, expected.speed, expected.speed * 0.006)) {
    const vx = expected.speed * Math.cos(radians(expected.angle));
    if (expected.angle !== 0 && near(speed, vx, 0.12)) {
      found.push({ kind: 'approach', message: 'Das ist vx, die waagrechte Komponente. Gesucht ist v₀ = vx / cos α = vx · √(1 + f′(x₀)²).' });
    } else if (near(speed, expected.speed * Math.SQRT2, 0.15) || near(speed, expected.speed / Math.SQRT2, 0.15)) {
      found.push({ kind: 'calculation', message: 'Faktor 2 prüfen: a = −g / (2·vx²). Fehlt die 2 oder ist sie doppelt?' });
    } else if (near(speed, expected.speed * 2, 0.2) || near(speed, expected.speed / 2, 0.15)) {
      found.push({ kind: 'calculation', message: 'Stimmt g? Der Papierflieger sinkt nur mit einem Viertel von 9.81.' });
    } else {
      const message = speed > expected.speed ? 'v₀ ist zu gross – der Wurf geht zu weit.' : 'v₀ ist zu klein – der Wurf kommt nicht weit genug.';
      found.push({ kind: 'application', message });
    }
  }

  if (found.length === 0) return PRECISION;
  // The most fundamental problem decides the kind: approach before calculation before application.
  const order: MistakeKind[] = ['approach', 'calculation', 'application'];
  const kind = order.find((k) => found.some((d) => d.kind === k)) ?? 'application';
  return { kind, message: found.map((d) => d.message).join(' ') };
}

function diagnoseFunction(expected: Expected, [a, b, c]: [number, number, number]): Diagnosis {
  const [ea, eb, ec] = expected.f;
  const tolerance = (value: number) => Math.max(0.01, Math.abs(value) * 0.01);

  if (ea === 0) {
    // straight line f(x) = b·x + c
    if (near(b, eb, tolerance(eb))) {
      if (near(c, ec, tolerance(ec))) return PRECISION;
      return { kind: 'calculation', message: 'Die Steigung stimmt, der Achsenabschnitt nicht. Setze einen bekannten Punkt ein: b = y − m·x.' };
    }
    if (eb !== 0 && near(b, 1 / eb, tolerance(1 / eb))) {
      return { kind: 'approach', message: 'Δx und Δy vertauscht? Die Steigung ist m = Δy / Δx, nicht Δx / Δy.' };
    }
    if (near(b, -eb, tolerance(eb))) {
      return { kind: 'calculation', message: 'Vorzeichenfehler bei der Steigung: Steigt oder fällt die Gerade? Gleiche Punktreihenfolge bei Δy und Δx.' };
    }
    return { kind: 'application', message: b > eb ? 'Die Steigung ist zu gross – die Gerade ist zu steil.' : 'Die Steigung ist zu klein – die Gerade ist zu flach.' };
  }

  if (!near(a, ea, Math.abs(ea) * 0.02)) {
    const shape = a < ea ? 'zu gross: die Parabel ist zu eng' : 'zu klein: die Parabel ist zu weit';
    return { kind: 'application', message: `a ist betragsmässig ${shape}. Bestimme a durch Einsetzen eines bekannten Punktes.` };
  }
  if (near(b, -eb, tolerance(eb))) {
    return { kind: 'calculation', message: 'Vorzeichen von b: Beim Ausmultiplizieren von a·(x − xs)² entsteht −2·a·xs·x.' };
  }
  if (!near(b, eb, tolerance(eb))) {
    return { kind: 'calculation', message: 'Die Öffnung a stimmt, aber b nicht. Der Scheitel liegt bei xs = −b / (2a) – passt das zu deiner Kurve?' };
  }
  if (!near(c, ec, tolerance(ec))) {
    return { kind: 'calculation', message: 'a und b stimmen, c nicht. Setze den Startpunkt ein und löse nach c auf.' };
  }
  return PRECISION;
}
