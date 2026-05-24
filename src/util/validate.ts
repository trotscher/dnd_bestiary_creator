import type { Monster } from "../types/monster";

export interface ValidationError {
  field: string;
  message: string;
}

const VALID_CR_TOKENS = new Set([
  "0","1/8","1/4","1/2",
  ...Array.from({ length: 30 }, (_, i) => String(i + 1)),
]);

/** Validate a Monster and return an array of errors (empty = valid). */
export function validateMonster(m: Monster): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!m.name || m.name.trim() === "") {
    errors.push({ field: "name", message: "Name is required." });
  }
  if (!m.source || m.source.trim() === "") {
    errors.push({ field: "source", message: "Source is required." });
  }

  // CR validation
  if (m.cr !== undefined) {
    const crStr = typeof m.cr === "object" ? m.cr.cr : m.cr;
    if (!VALID_CR_TOKENS.has(crStr)) {
      errors.push({
        field: "cr",
        message: `CR "${crStr}" is not valid. Use "0", "1/8", "1/4", "1/2", or "1"–"30".`,
      });
    }
  }

  // HP validation
  if (m.hp !== undefined) {
    if (m.hp.average === undefined || m.hp.average === null) {
      errors.push({ field: "hp.average", message: "HP average is required." });
    }
    if (!m.hp.formula || m.hp.formula.trim() === "") {
      errors.push({ field: "hp.formula", message: "HP formula is required." });
    }
  }

  // Ability score validation
  const abilities = ["str","dex","con","int","wis","cha"] as const;
  for (const ab of abilities) {
    const val = m[ab];
    if (val !== undefined) {
      if (typeof val !== "number" || val < 1 || val > 30 || !Number.isInteger(val)) {
        errors.push({ field: ab, message: `${ab.toUpperCase()} must be an integer between 1 and 30.` });
      }
    }
  }

  // AC validation
  if (m.ac !== undefined) {
    if (typeof m.ac !== "number" && !Array.isArray(m.ac)) {
      errors.push({ field: "ac", message: "AC must be a number or an array of AC objects." });
    }
  }

  return errors;
}

/** Group errors by field for easy lookup in the UI. */
export function errorsByField(errors: ValidationError[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const e of errors) {
    const arr = map.get(e.field) ?? [];
    arr.push(e.message);
    map.set(e.field, arr);
  }
  return map;
}
