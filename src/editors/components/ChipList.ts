/**
 * Multi-value pill (chip) input.
 * Used for alignments, sizes, environments, languages, etc.
 */
export interface ChipListOptions {
  container: HTMLElement;
  label: string;
  values?: string[];
  placeholder?: string;
  suggestions?: string[];
  readonly?: boolean;
  onChange?: (values: string[]) => void;
}

export class ChipList {
  private wrapper: HTMLElement;
  private chipContainer: HTMLElement;
  private input: HTMLInputElement;
  private values: string[];
  private readonly: boolean;
  private onChange?: (values: string[]) => void;

  constructor(opts: ChipListOptions) {
    this.values = [...(opts.values ?? [])];
    this.readonly = opts.readonly ?? false;
    this.onChange = opts.onChange;

    this.wrapper = opts.container.createDiv({ cls: "bestiary-field" });
    this.wrapper.createEl("label", { text: opts.label });

    this.chipContainer = this.wrapper.createDiv({
      cls: this.readonly ? "bestiary-chip-list is-readonly" : "bestiary-chip-list",
    });

    this.input = this.chipContainer.createEl("input", {
      cls: "bestiary-chip-input",
      placeholder: opts.placeholder ?? "Add…",
      type: "text",
    });

    this.input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        const val = this.input.value.trim().replace(/,$/, "");
        if (val) this.addChip(val);
        this.input.value = "";
      } else if (e.key === "Backspace" && this.input.value === "" && this.values.length > 0) {
        this.removeChip(this.values[this.values.length - 1]);
      }
    });

    this.input.addEventListener("blur", () => {
      this.commitPending();
    });

    this.renderChips();
    this.setReadonly(this.readonly);
  }

  private renderChips(): void {
    // Remove all chips (not the input)
    const chips = this.chipContainer.querySelectorAll(".bestiary-chip");
    chips.forEach(c => c.remove());

    for (const val of this.values) {
      const chip = createDiv({ cls: "bestiary-chip" });
      chip.createSpan({ text: val });
      if (!this.readonly) {
        const removeBtn = chip.createEl("button", { cls: "chip-remove", text: "×" });
        removeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.removeChip(val);
        });
      }
      this.chipContainer.insertBefore(chip, this.input);
    }
  }

  private addChip(val: string): void {
    if (!this.values.includes(val)) {
      this.values.push(val);
      this.renderChips();
      this.onChange?.(this.values);
    }
  }

  private removeChip(val: string): void {
    this.values = this.values.filter(v => v !== val);
    this.renderChips();
    this.onChange?.(this.values);
  }

  /** Commit any text currently in the input as a new chip. No-op if empty. */
  commitPending(): boolean {
    const val = this.input.value.trim().replace(/,$/, "");
    if (!val) return false;
    this.addChip(val);
    this.input.value = "";
    return true;
  }

  setReadonly(readonly: boolean): void {
    this.readonly = readonly;
    this.input.style.display = readonly ? "none" : "";
    this.chipContainer.classList.toggle("is-readonly", readonly);
    this.renderChips();
  }

  setValues(values: string[]): void {
    this.values = [...values];
    this.renderChips();
  }

  getValues(): string[] {
    return [...this.values];
  }
}
