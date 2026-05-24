import { describe, it, expect } from "vitest";
import { validateMonster, errorsByField } from "../../src/util/validate";
import type { Monster } from "../../src/types/monster";

/** Minimal valid monster for baseline tests */
function validMonster(overrides: Partial<Monster> = {}): Monster {
  return {
    name: "Goblin",
    source: "HB",
    ...overrides,
  } as Monster;
}

// ---------------------------------------------------------------------------
// validateMonster()
// ---------------------------------------------------------------------------

describe("validateMonster", () => {
  it("returns no errors for a minimal valid monster", () => {
    expect(validateMonster(validMonster())).toHaveLength(0);
  });

  // --- name ---
  it("errors when name is missing", () => {
    const errors = validateMonster(validMonster({ name: "" }));
    expect(errors.some(e => e.field === "name")).toBe(true);
  });

  it("errors when name is whitespace only", () => {
    const errors = validateMonster(validMonster({ name: "   " }));
    expect(errors.some(e => e.field === "name")).toBe(true);
  });

  // --- source ---
  it("errors when source is missing", () => {
    const errors = validateMonster(validMonster({ source: "" }));
    expect(errors.some(e => e.field === "source")).toBe(true);
  });

  it("errors when source is whitespace only", () => {
    const errors = validateMonster(validMonster({ source: "  " }));
    expect(errors.some(e => e.field === "source")).toBe(true);
  });

  // --- CR ---
  it("accepts valid CR string '0'", () => {
    const errors = validateMonster(validMonster({ cr: "0" }));
    expect(errors.some(e => e.field === "cr")).toBe(false);
  });

  it("accepts fractional CR '1/8'", () => {
    expect(validateMonster(validMonster({ cr: "1/8" })).some(e => e.field === "cr")).toBe(false);
  });

  it("accepts fractional CR '1/4'", () => {
    expect(validateMonster(validMonster({ cr: "1/4" })).some(e => e.field === "cr")).toBe(false);
  });

  it("accepts fractional CR '1/2'", () => {
    expect(validateMonster(validMonster({ cr: "1/2" })).some(e => e.field === "cr")).toBe(false);
  });

  it("accepts CR '30' (maximum)", () => {
    expect(validateMonster(validMonster({ cr: "30" })).some(e => e.field === "cr")).toBe(false);
  });

  it("errors on CR '31' (out of range)", () => {
    const errors = validateMonster(validMonster({ cr: "31" }));
    expect(errors.some(e => e.field === "cr")).toBe(true);
  });

  it("errors on invalid CR fraction '1/3'", () => {
    const errors = validateMonster(validMonster({ cr: "1/3" }));
    expect(errors.some(e => e.field === "cr")).toBe(true);
  });

  it("accepts object-form CR { cr: '5' }", () => {
    const errors = validateMonster(validMonster({ cr: { cr: "5" } }));
    expect(errors.some(e => e.field === "cr")).toBe(false);
  });

  it("errors on object-form CR with invalid value { cr: '99' }", () => {
    const errors = validateMonster(validMonster({ cr: { cr: "99" } }));
    expect(errors.some(e => e.field === "cr")).toBe(true);
  });

  // --- HP ---
  it("errors when hp.average is missing", () => {
    const errors = validateMonster(validMonster({
      hp: { formula: "2d6+4" } as any,
    }));
    expect(errors.some(e => e.field === "hp.average")).toBe(true);
  });

  it("errors when hp.formula is empty", () => {
    const errors = validateMonster(validMonster({
      hp: { average: 11, formula: "" },
    }));
    expect(errors.some(e => e.field === "hp.formula")).toBe(true);
  });

  it("accepts valid hp with both average and formula", () => {
    const errors = validateMonster(validMonster({
      hp: { average: 11, formula: "2d6+4" },
    }));
    expect(errors.some(e => e.field.startsWith("hp"))).toBe(false);
  });

  // --- Ability scores ---
  it("errors on ability score of 0 (below range)", () => {
    const errors = validateMonster(validMonster({ str: 0 }));
    expect(errors.some(e => e.field === "str")).toBe(true);
  });

  it("errors on ability score of 31 (above range)", () => {
    const errors = validateMonster(validMonster({ dex: 31 }));
    expect(errors.some(e => e.field === "dex")).toBe(true);
  });

  it("errors on non-integer ability score", () => {
    const errors = validateMonster(validMonster({ con: 10.5 }));
    expect(errors.some(e => e.field === "con")).toBe(true);
  });

  it("accepts valid ability scores 1–30", () => {
    const errors = validateMonster(validMonster({
      str: 10, dex: 14, con: 1, int: 30, wis: 8, cha: 20,
    }));
    const abilityErrors = errors.filter(e => ["str","dex","con","int","wis","cha"].includes(e.field));
    expect(abilityErrors).toHaveLength(0);
  });

  // --- AC ---
  it("accepts AC as a number", () => {
    const errors = validateMonster(validMonster({ ac: 13 }));
    expect(errors.some(e => e.field === "ac")).toBe(false);
  });

  it("accepts AC as an array of ACEntry objects", () => {
    const errors = validateMonster(validMonster({ ac: [{ ac: 15, from: ["Natural Armour"] }] }));
    expect(errors.some(e => e.field === "ac")).toBe(false);
  });

  it("errors when AC is a string (invalid type)", () => {
    const errors = validateMonster(validMonster({ ac: "heavy" as any }));
    expect(errors.some(e => e.field === "ac")).toBe(true);
  });

  // --- Multiple errors ---
  it("returns multiple errors for multiple invalid fields", () => {
    const errors = validateMonster({ name: "", source: "" } as Monster);
    expect(errors.length).toBeGreaterThanOrEqual(2);
  });
});

// ---------------------------------------------------------------------------
// errorsByField()
// ---------------------------------------------------------------------------

describe("errorsByField", () => {
  it("returns an empty map for no errors", () => {
    expect(errorsByField([])).toEqual(new Map());
  });

  it("groups a single error under its field", () => {
    const map = errorsByField([{ field: "name", message: "Name is required." }]);
    expect(map.get("name")).toEqual(["Name is required."]);
  });

  it("groups multiple errors under the same field", () => {
    const map = errorsByField([
      { field: "hp", message: "Average required." },
      { field: "hp", message: "Formula required." },
    ]);
    expect(map.get("hp")).toHaveLength(2);
  });

  it("groups errors across different fields independently", () => {
    const map = errorsByField([
      { field: "name", message: "Name is required." },
      { field: "source", message: "Source is required." },
    ]);
    expect(map.get("name")).toHaveLength(1);
    expect(map.get("source")).toHaveLength(1);
  });
});
