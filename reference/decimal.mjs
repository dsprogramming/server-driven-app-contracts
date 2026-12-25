// Exact decimal arithmetic on numbers written as text, because 0.1 + 0.2 is not 0.3 in binary fractions.

function parse(text) {
  if (!/^[0-9]+(\.[0-9]+)?$/.test(text)) throw new Error(`${text} is not a decimal`);
  const [whole, fraction = ""] = text.split(".");
  return { digits: BigInt(whole + fraction), scale: fraction.length };
}

export function compare(left, right) {
  const a = parse(left);
  const b = parse(right);
  const scale = Math.max(a.scale, b.scale);
  const difference = a.digits * 10n ** BigInt(scale - a.scale) - b.digits * 10n ** BigInt(scale - b.scale);
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}

/** Multiplies without rounding and drops the fraction once, at the end. */
export function wholeProduct(...factors) {
  const parsed = factors.map(parse);
  const digits = parsed.reduce((product, factor) => product * factor.digits, 1n);
  const scale = parsed.reduce((sum, factor) => sum + factor.scale, 0);
  return Number(digits / 10n ** BigInt(scale));
}

/** The shortest way to write a number: 7.50 becomes 7.5, and 20.0 becomes 20. */
export function shortest(text) {
  parse(text);
  const [whole, fraction = ""] = text.split(".");
  const kept = fraction.replace(/0+$/, "");
  return whole.replace(/^0+(?=[0-9])/, "") + (kept ? `.${kept}` : "");
}

/** How many digits after the point the shortest way to write a number has. */
export const decimalsOf = (text) => shortest(text).split(".")[1]?.length ?? 0;
