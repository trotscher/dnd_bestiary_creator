import { describe, it, expect } from "vitest";
import { toSlug } from "../../src/storage/slug";

describe("toSlug", () => {
  it("formats as 'source__name'", () => {
    expect(toSlug("Goblin", "HB")).toBe("hb__goblin");
  });

  it("lowercases both name and source", () => {
    expect(toSlug("GOBLIN CHIEF", "MM")).toBe("mm__goblin-chief");
  });

  it("replaces spaces with hyphens", () => {
    expect(toSlug("Ancient Red Dragon", "HB")).toBe("hb__ancient-red-dragon");
  });

  it("replaces multiple consecutive non-alphanumeric chars with a single hyphen", () => {
    expect(toSlug("Lich (Archlich)", "HB")).toBe("hb__lich-archlich");
  });

  it("strips leading and trailing hyphens from name", () => {
    expect(toSlug("'Goblin'", "HB")).toBe("hb__goblin");
  });

  it("strips leading and trailing hyphens from source", () => {
    expect(toSlug("Goblin", "'HB'")).toBe("hb__goblin");
  });

  it("handles apostrophes in names", () => {
    expect(toSlug("Will-o'-Wisp", "HB")).toBe("hb__will-o-wisp");
  });

  it("produces stable, identical slugs for the same input", () => {
    expect(toSlug("Goblin", "HB")).toBe(toSlug("Goblin", "HB"));
  });

  it("produces different slugs for different names", () => {
    expect(toSlug("Goblin", "HB")).not.toBe(toSlug("Hobgoblin", "HB"));
  });

  it("produces different slugs for different sources", () => {
    expect(toSlug("Goblin", "HB")).not.toBe(toSlug("Goblin", "MM"));
  });

  it("handles empty name", () => {
    expect(toSlug("", "HB")).toBe("hb__");
  });

  it("handles empty source", () => {
    expect(toSlug("Goblin", "")).toBe("__goblin");
  });
});
