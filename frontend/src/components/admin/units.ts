import type { Unit } from "@/lib/types";

export const UNITS: Record<Unit, { name: string; feet: number; step: string; digits: number }> = {
  ft: { name: "feet (ft)", feet: 1, step: "0.01", digits: 2 },
  in: { name: "inches (in)", feet: 1 / 12, step: "0.1", digits: 1 },
  cm: { name: "centimetres (cm)", feet: 1 / 30.48, step: "0.1", digits: 1 },
  m: { name: "metres (m)", feet: 1 / 0.3048, step: "0.01", digits: 2 },
};

/** what was typed, in feet; NaN while the box is empty */
export const toFeet = (typed: string, unit: Unit) =>
  typed.trim() === "" ? NaN : Number((Number(typed) * UNITS[unit].feet).toFixed(4));
export const fromFeet = (feet: number, unit: Unit) => String(Number((feet / UNITS[unit].feet).toFixed(UNITS[unit].digits)));
/** the same length written in another unit */
export const convert = (typed: string, from: Unit, to: Unit) => {
  const ft = toFeet(typed, from);
  return Number.isFinite(ft) ? fromFeet(ft, to) : typed;
};
