import { describe, it, expect } from "vitest";
import { parseTags, stripTags, isCompleteAttackLine } from "../../src/util/tags";

// ---------------------------------------------------------------------------
// parseTags()
// ---------------------------------------------------------------------------

describe("parseTags", () => {
  it("returns empty array for a string with no tags", () => {
    expect(parseTags("plain text with no markup")).toHaveLength(0);
  });

  it("returns empty array for an empty string", () => {
    expect(parseTags("")).toHaveLength(0);
  });

  it("parses a single tag", () => {
    const results = parseTags("{@damage 2d6}");
    expect(results).toHaveLength(1);
    expect(results[0].tag).toBe("damage");
    expect(results[0].args).toBe("2d6");
    expect(results[0].full).toBe("{@damage 2d6}");
    expect(results[0].start).toBe(0);
    expect(results[0].end).toBe("{@damage 2d6}".length);
  });

  it("parses multiple tags and records their positions", () => {
    const text = "text {@hit +5} and {@damage 1d8}";
    const results = parseTags(text);
    expect(results).toHaveLength(2);
    expect(results[0].tag).toBe("hit");
    expect(results[0].args).toBe("+5");
    expect(results[1].tag).toBe("damage");
    expect(results[1].args).toBe("1d8");
    // Positions should reflect actual location in string
    expect(results[0].start).toBe(text.indexOf("{@hit"));
    expect(results[1].start).toBe(text.indexOf("{@damage"));
  });

  it("handles tags with pipe-separated arguments", () => {
    const results = parseTags("{@condition Poisoned|PHB}");
    expect(results).toHaveLength(1);
    expect(results[0].tag).toBe("condition");
    expect(results[0].args).toBe("Poisoned|PHB");
  });

  it("parses tag with no arguments", () => {
    const results = parseTags("{@h}");
    expect(results).toHaveLength(1);
    expect(results[0].tag).toBe("h");
    expect(results[0].args).toBe("");
  });

  it("is idempotent (can be called multiple times on same input)", () => {
    const text = "{@damage 1d6} plus {@damage 1d4}";
    const first = parseTags(text);
    const second = parseTags(text);
    expect(first).toEqual(second);
  });
});

// ---------------------------------------------------------------------------
// stripTags()
// ---------------------------------------------------------------------------

describe("stripTags", () => {
  it("returns plain text unchanged", () => {
    expect(stripTags("no tags here")).toBe("no tags here");
  });

  it("strips a simple tag and keeps its content", () => {
    expect(stripTags("{@damage 2d6}")).toBe("2d6");
  });

  it("strips a tag with pipes and returns only the first segment", () => {
    expect(stripTags("{@condition Poisoned|PHB}")).toBe("Poisoned");
  });

  it("strips multiple tags in a sentence", () => {
    const result = stripTags("Hit: {@hit +5} to hit. {@damage 1d8+3} piercing.");
    expect(result).toBe("Hit: +5 to hit. 1d8+3 piercing.");
  });

  it("handles tag with empty args ({@h})", () => {
    expect(stripTags("{@h}")).toBe("");
  });

  it("returns empty string for empty input", () => {
    expect(stripTags("")).toBe("");
  });
});

// ---------------------------------------------------------------------------
// isCompleteAttackLine()
// ---------------------------------------------------------------------------

const COMPLETE_ATTACK =
  "{@atk m} {@hit 5} to hit, reach 5 ft., one target. {@h}{@damage 1d6+3} slashing.";

describe("isCompleteAttackLine", () => {
  it("returns true for a complete melee attack line", () => {
    expect(isCompleteAttackLine(COMPLETE_ATTACK)).toBe(true);
  });

  it("returns true for a ranged attack using {@atkr}", () => {
    const line = "{@atkr m} {@hit 4} to hit, range 60/240 ft. {@h}{@damage 2d6} piercing.";
    expect(isCompleteAttackLine(line)).toBe(true);
  });

  it("returns false when {@atk} is missing", () => {
    const line = "{@hit 5} to hit, reach 5 ft. {@h}{@damage 1d6} slashing.";
    expect(isCompleteAttackLine(line)).toBe(false);
  });

  it("returns false when {@hit} is missing", () => {
    const line = "{@atk m} reach 5 ft. {@h}{@damage 1d6} slashing.";
    expect(isCompleteAttackLine(line)).toBe(false);
  });

  it("returns false when {@h} is missing", () => {
    const line = "{@atk m} {@hit 5} to hit, reach 5 ft. {@damage 1d6} slashing.";
    expect(isCompleteAttackLine(line)).toBe(false);
  });

  it("returns false when {@damage} is missing", () => {
    const line = "{@atk m} {@hit 5} to hit, reach 5 ft. {@h}1d6 slashing.";
    expect(isCompleteAttackLine(line)).toBe(false);
  });

  it("returns false for an empty string", () => {
    expect(isCompleteAttackLine("")).toBe(false);
  });

  it("returns false for plain prose with no tags", () => {
    expect(isCompleteAttackLine("The goblin attacks with its scimitar.")).toBe(false);
  });
});
