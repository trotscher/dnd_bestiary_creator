// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll } from "vitest";
import { ChipList } from "../../src/editors/components/ChipList";

// Polyfill Obsidian DOM extensions for jsdom
beforeAll(() => {
  // Global createDiv() — Obsidian exposes this as a free function that creates
  // a detached element (unlike HTMLElement.prototype.createDiv which appends).
  (globalThis as any).createDiv = function(opts?: { cls?: string; text?: string }) {
    const el = document.createElement("div");
    if (opts?.cls) el.className = opts.cls;
    if (opts?.text) el.textContent = opts.text;
    return el; // detached, just like Obsidian's global createDiv
  };

  // createDiv(opts?) → creates a div with optional cls/text and appends to this
  (HTMLElement.prototype as any).createDiv = function(opts?: { cls?: string; text?: string }) {
    const el = document.createElement("div");
    if (opts?.cls) el.className = opts.cls;
    if (opts?.text) el.textContent = opts.text;
    this.appendChild(el);
    return el;
  };
  // createEl(tag, opts?) → creates element and appends to this
  (HTMLElement.prototype as any).createEl = function(tag: string, opts?: { cls?: string; text?: string; type?: string; placeholder?: string; value?: string }) {
    const el = document.createElement(tag);
    if (opts?.cls) el.className = opts.cls;
    if (opts?.text) el.textContent = opts.text;
    if (opts?.type) (el as HTMLInputElement).type = opts.type;
    if (opts?.placeholder) (el as HTMLInputElement).placeholder = opts.placeholder;
    if (opts?.value) (el as HTMLInputElement).value = opts.value;
    this.appendChild(el);
    return el;
  };
  // createSpan(opts?) → creates a span
  (HTMLElement.prototype as any).createSpan = function(opts?: { cls?: string; text?: string }) {
    const el = document.createElement("span");
    if (opts?.cls) el.className = opts.cls;
    if (opts?.text) el.textContent = opts.text;
    this.appendChild(el);
    return el;
  };
  // setText
  (HTMLElement.prototype as any).setText = function(text: string) {
    this.textContent = text;
  };
});

function makeContainer() {
  return document.createElement("div");
}

describe("ChipList", () => {
  it("calls onChange when a chip is added via Enter", () => {
    const onChange = vi.fn();
    const container = makeContainer();
    new ChipList({ container, label: "Test", onChange });
    const input = container.querySelector("input") as HTMLInputElement;
    input.value = "foo";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(onChange).toHaveBeenCalledWith(["foo"]);
  });

  it("commitPending() adds the chip and fires onChange", () => {
    const onChange = vi.fn();
    const container = makeContainer();
    const chip = new ChipList({ container, label: "Test", onChange });
    const input = container.querySelector("input") as HTMLInputElement;
    input.value = "bar";
    const committed = chip.commitPending();
    expect(committed).toBe(true);
    expect(onChange).toHaveBeenCalledWith(["bar"]);
    expect(input.value).toBe("");
  });

  it("commitPending() returns false and does not fire onChange for empty input", () => {
    const onChange = vi.fn();
    const container = makeContainer();
    const chip = new ChipList({ container, label: "Test", onChange });
    const committed = chip.commitPending();
    expect(committed).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("blur on the input commits pending text", () => {
    const onChange = vi.fn();
    const container = makeContainer();
    new ChipList({ container, label: "Test", onChange });
    const input = container.querySelector("input") as HTMLInputElement;
    input.value = "baz";
    input.dispatchEvent(new Event("blur", { bubbles: true }));
    expect(onChange).toHaveBeenCalledWith(["baz"]);
  });

  it("initialises with provided values", () => {
    const container = makeContainer();
    const chip = new ChipList({ container, label: "Test", values: ["A", "B"] });
    expect(chip.getValues()).toEqual(["A", "B"]);
  });
});
