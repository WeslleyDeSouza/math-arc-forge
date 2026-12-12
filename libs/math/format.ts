/** Formats a number for display in formulas: 2 decimals, proper minus sign. */
export function fmt(n: number, digits = 2): string {
  const s = Math.abs(n).toFixed(digits);
  return (n < 0 && Number(s) !== 0 ? '−' : '') + s;
}

/** " + 1.50" / " − 1.50" — for chaining terms of a polynomial. */
export function signed(n: number, digits = 2): string {
  return (n < 0 ? ' − ' : ' + ') + Math.abs(n).toFixed(digits);
}
