// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { renderEntry } from "../../src/util/renderEntry";

function render(text: string): HTMLElement {
  const container = document.createElement("div");
  renderEntry(container, text);
  return container;
}

describe("renderEntry", () => {
  it("renders plain text unchanged", () => {
    const el = render("hello world");
    expect(el.textContent).toBe("hello world");
    expect(el.querySelectorAll("span").length).toBe(0);
  });

  it("renders {@damage 2d6} as a span with text '2d6'", () => {
    const el = render("{@damage 2d6}");
    const span = el.querySelector("span.bestiary-tag-damage");
    expect(span).toBeTruthy();
    expect(span!.textContent).toBe("2d6");
  });

  it("renders {@hit +5} as a span with text '+5'", () => {
    const el = render("{@hit +5}");
    const span = el.querySelector("span.bestiary-tag-hit");
    expect(span!.textContent).toBe("+5");
  });

  it("renders {@dc 12} as 'DC 12'", () => {
    const el = render("{@dc 12}");
    expect(el.textContent).toBe("DC 12");
  });

  it("renders {@recharge 5} as '(Recharge 5)'", () => {
    const el = render("{@recharge 5}");
    expect(el.textContent).toBe("(Recharge 5)");
  });

  it("renders {@h} as nothing", () => {
    const el = render("{@h}");
    expect(el.textContent).toBe("");
    expect(el.querySelectorAll("span").length).toBe(0);
  });

  it("renders {@condition prone} as a span", () => {
    const el = render("{@condition prone}");
    const span = el.querySelector("span.bestiary-tag-condition");
    expect(span!.textContent).toBe("prone");
  });

  it("renders {@condition Poisoned|PHB} — strips pipe suffix", () => {
    const el = render("{@condition Poisoned|PHB}");
    const span = el.querySelector("span.bestiary-tag-condition");
    expect(span!.textContent).toBe("Poisoned");
  });

  it("renders {@i italic text} as <em>", () => {
    const el = render("{@i italic text}");
    expect(el.querySelector("em")).toBeTruthy();
    expect(el.querySelector("em")!.textContent).toBe("italic text");
  });

  it("renders {@b bold} as <strong>", () => {
    const el = render("{@b bold}");
    expect(el.querySelector("strong")).toBeTruthy();
  });

  it("renders mixed plain text and tags", () => {
    const el = render("Hit: {@hit +5} to hit, {@damage 1d8+3} piercing.");
    expect(el.textContent).toBe("Hit: +5 to hit, 1d8+3 piercing.");
  });

  it("renders unknown tag using first pipe segment as fallback", () => {
    const el = render("{@unknowntag foo|bar}");
    expect(el.textContent).toBe("foo");
  });

  it("is idempotent (no mutation of input string)", () => {
    const text = "{@damage 2d6} and {@condition prone}";
    const el1 = render(text);
    const el2 = render(text);
    expect(el1.textContent).toBe(el2.textContent);
  });
});
