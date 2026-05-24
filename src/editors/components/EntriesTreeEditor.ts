/**
 * Recursive editor for fluff entries (strings, sections, lists, tables, insets).
 * For v1 we support plain strings and simple sections.
 */
import type { EntryType } from "../../types/fluff";
import { trackFocus } from "../../util/focusedTextarea";

export interface EntriesTreeEditorOptions {
  container: HTMLElement;
  values?: EntryType[];
  readonly?: boolean;
  onChange?: (values: EntryType[]) => void;
}

export class EntriesTreeEditor {
  private wrapper: HTMLElement;
  private entries: EntryType[];
  private readonly: boolean;
  private onChange?: (values: EntryType[]) => void;
  private cleanups: Array<() => void> = [];

  constructor(opts: EntriesTreeEditorOptions) {
    this.entries = [...(opts.values ?? [])];
    this.readonly = opts.readonly ?? false;
    this.onChange = opts.onChange;
    this.wrapper = opts.container.createDiv({ cls: "bestiary-entries-tree" });
    this.render();
  }

  private render(): void {
    this.cleanups.forEach(fn => fn());
    this.cleanups = [];
    this.wrapper.empty();

    this.entries.forEach((entry, idx) => {
      const nodeEl = this.wrapper.createDiv({ cls: "bestiary-entry-node" });
      const headerEl = nodeEl.createDiv({ cls: "bestiary-entry-node-header" });

      if (this.readonly) {
        if (typeof entry === "string") {
          nodeEl.createDiv({ cls: "field-view", text: entry });
        } else {
          const obj = entry as unknown as Record<string, unknown>;
          nodeEl.createDiv({
            cls: "field-view",
            text: `[${obj.type ?? "entry"}] ${obj.name ?? ""}`,
          });
        }
        return;
      }

      // Type selector
      const typeSelect = headerEl.createEl("select");
      for (const t of ["string", "section", "list", "inset"]) {
        const opt = typeSelect.createEl("option", { value: t, text: t });
        const isStr = typeof entry === "string";
        const entryType = isStr ? "string" : ((entry as unknown as Record<string, unknown>).type as string) ?? "string";
        if (t === entryType) opt.selected = true;
      }

      const delBtn = headerEl.createEl("button", { cls: "bestiary-entry-delete-btn", text: "✕" });
      delBtn.addEventListener("click", () => {
        this.entries.splice(idx, 1);
        this.render();
        this.onChange?.(this.entries);
      });

      if (idx > 0) {
        const upBtn = headerEl.createEl("button", { cls: "bestiary-entry-move-btn", text: "↑" });
        upBtn.addEventListener("click", () => {
          [this.entries[idx - 1], this.entries[idx]] = [this.entries[idx], this.entries[idx - 1]];
          this.render();
          this.onChange?.(this.entries);
        });
      }

      // Body: textarea for string, or name+textarea for structured
      const bodyEl = nodeEl.createDiv();

      if (typeof entry === "string") {
        const ta = bodyEl.createEl("textarea");
        ta.value = entry;
        ta.rows = 3;
        ta.style.width = "100%";
        ta.style.boxSizing = "border-box";
        ta.style.fontFamily = "var(--font-monospace)";
        ta.style.fontSize = "13px";
        const cleanup = trackFocus(ta);
        this.cleanups.push(cleanup);
        ta.addEventListener("input", () => {
          this.entries[idx] = ta.value;
          this.onChange?.(this.entries);
        });

        typeSelect.addEventListener("change", () => {
          if (typeSelect.value !== "string") {
            this.entries[idx] = { type: typeSelect.value, name: "", entries: [ta.value] } as EntryType;
          }
          this.render();
          this.onChange?.(this.entries);
        });
      } else {
        const obj = entry as unknown as Record<string, unknown>;
        const nameInput = bodyEl.createEl("input", {
          type: "text",
          value: (obj.name as string) ?? "",
          placeholder: "Section name…",
        });
        nameInput.style.width = "100%";
        nameInput.style.marginBottom = "6px";
        nameInput.addEventListener("input", () => {
          (this.entries[idx] as unknown as Record<string, unknown>).name = nameInput.value;
          this.onChange?.(this.entries);
        });

        const subEntries = (obj.entries as string[] | undefined) ?? [];
        const ta = bodyEl.createEl("textarea");
        ta.value = subEntries.join("\n");
        ta.rows = 4;
        ta.style.width = "100%";
        ta.style.boxSizing = "border-box";
        ta.style.fontFamily = "var(--font-monospace)";
        ta.style.fontSize = "13px";
        const cleanup = trackFocus(ta);
        this.cleanups.push(cleanup);
        ta.addEventListener("input", () => {
          (this.entries[idx] as unknown as Record<string, unknown>).entries = ta.value.split("\n");
          this.onChange?.(this.entries);
        });

        typeSelect.addEventListener("change", () => {
          if (typeSelect.value === "string") {
            this.entries[idx] = ta.value as EntryType;
            this.render();
            this.onChange?.(this.entries);
          } else {
            (this.entries[idx] as unknown as Record<string, unknown>).type = typeSelect.value;
            this.render();
            this.onChange?.(this.entries);
          }
        });
      }
    });

    if (!this.readonly) {
      const addBtn = this.wrapper.createEl("button", {
        cls: "bestiary-add-btn",
        text: "+ Add paragraph",
      });
      addBtn.addEventListener("click", () => {
        this.entries.push("");
        this.render();
        this.onChange?.(this.entries);
      });
    }
  }

  setReadonly(readonly: boolean): void {
    this.readonly = readonly;
    this.render();
  }

  setValues(values: EntryType[]): void {
    this.entries = [...values];
    this.render();
  }

  getValues(): EntryType[] {
    return [...this.entries];
  }

  destroy(): void {
    this.cleanups.forEach(fn => fn());
    this.cleanups = [];
  }
}
