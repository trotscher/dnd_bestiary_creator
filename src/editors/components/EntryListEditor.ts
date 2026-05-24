/**
 * Editor for an array of {name, entries[]} blocks — used for
 * trait, action, bonus, reaction, legendary arrays.
 */
import type { EntryBlock } from "../../types/monster";
import { trackFocus } from "../../util/focusedTextarea";
import { renderEntry } from "../../util/renderEntry";

export interface EntryListEditorOptions {
  container: HTMLElement;
  label?: string;
  values?: EntryBlock[];
  readonly?: boolean;
  onChange?: (values: EntryBlock[]) => void;
}

export class EntryListEditor {
  private wrapper: HTMLElement;
  private listEl: HTMLElement;
  private blocks: EntryBlock[];
  private readonly: boolean;
  private onChange?: (values: EntryBlock[]) => void;
  private cleanups: Array<() => void> = [];

  constructor(opts: EntryListEditorOptions) {
    this.blocks = opts.values ? opts.values.map(b => ({ ...b, entries: [...b.entries] })) : [];
    this.readonly = opts.readonly ?? false;
    this.onChange = opts.onChange;

    this.wrapper = opts.container.createDiv();

    if (opts.label) {
      this.wrapper.createDiv({ cls: "bestiary-section-header", text: opts.label });
    }

    this.listEl = this.wrapper.createDiv({ cls: "bestiary-entry-list" });

    if (!this.readonly) {
      const addBtn = this.wrapper.createEl("button", {
        cls: "bestiary-add-btn",
        text: "+ Add entry",
      });
      addBtn.addEventListener("click", () => {
        this.blocks.push({ name: "", entries: [""] });
        this.render();
        this.onChange?.(this.blocks);
      });
    }

    this.render();
  }

  private render(): void {
    this.cleanups.forEach(fn => fn());
    this.cleanups = [];
    this.listEl.empty();

    if (this.blocks.length === 0) {
      this.listEl.createDiv({ cls: "field-view", text: "None" });
      return;
    }

    this.blocks.forEach((block, idx) => {
      const blockEl = this.listEl.createDiv({ cls: "bestiary-entry-block" });

      // Header row with name field
      const header = blockEl.createDiv({ cls: "bestiary-entry-block-header" });

      if (this.readonly) {
        header.createEl("strong", { text: block.name || "(unnamed)" });
      } else {
        const nameInput = header.createEl("input", {
          type: "text",
          value: block.name,
          placeholder: "Entry name…",
        });
        nameInput.addEventListener("input", () => {
          this.blocks[idx].name = nameInput.value;
          this.onChange?.(this.blocks);
        });

        // Move up/down
        if (idx > 0) {
          const upBtn = header.createEl("button", { cls: "bestiary-entry-move-btn", text: "↑" });
          upBtn.addEventListener("click", () => {
            [this.blocks[idx - 1], this.blocks[idx]] = [this.blocks[idx], this.blocks[idx - 1]];
            this.render();
            this.onChange?.(this.blocks);
          });
        }
        if (idx < this.blocks.length - 1) {
          const downBtn = header.createEl("button", { cls: "bestiary-entry-move-btn", text: "↓" });
          downBtn.addEventListener("click", () => {
            [this.blocks[idx + 1], this.blocks[idx]] = [this.blocks[idx], this.blocks[idx + 1]];
            this.render();
            this.onChange?.(this.blocks);
          });
        }

        const delBtn = header.createEl("button", { cls: "bestiary-entry-delete-btn", text: "✕" });
        delBtn.addEventListener("click", () => {
          this.blocks.splice(idx, 1);
          this.render();
          this.onChange?.(this.blocks);
        });
      }

      // Body with entry text
      const body = blockEl.createDiv({ cls: "bestiary-entry-block-body" });

      if (this.readonly) {
        for (const entry of block.entries) {
          const div = body.createDiv({ cls: "field-view bestiary-entry-rendered" });
          renderEntry(div, entry);
        }
      } else {
        const textarea = body.createEl("textarea");
        textarea.value = block.entries.join("\n");
        textarea.rows = Math.max(3, block.entries.length + 1);

        const cleanup = trackFocus(textarea);
        this.cleanups.push(cleanup);

        textarea.addEventListener("input", () => {
          this.blocks[idx].entries = textarea.value
            .split("\n")
            .map(l => l.trimEnd());
          this.onChange?.(this.blocks);
        });
      }
    });
  }

  setReadonly(readonly: boolean): void {
    this.readonly = readonly;
    this.render();
  }

  setValues(values: EntryBlock[]): void {
    this.blocks = values.map(b => ({ ...b, entries: [...b.entries] }));
    this.render();
  }

  getValues(): EntryBlock[] {
    return this.blocks.map(b => ({ ...b, entries: [...b.entries] }));
  }

  destroy(): void {
    this.cleanups.forEach(fn => fn());
    this.cleanups = [];
  }
}
