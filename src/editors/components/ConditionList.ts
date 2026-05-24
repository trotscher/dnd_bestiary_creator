/**
 * Immune/Resist/Vulnerable/ConditionImmune editor.
 * Each row is either a simple string or a {immune:[...], note?, cond?} object.
 */
export interface ConditionListOptions {
  container: HTMLElement;
  label: string;
  values?: Array<string | Record<string, unknown>>;
  readonly?: boolean;
  onChange?: (values: Array<string | Record<string, unknown>>) => void;
}

export class ConditionList {
  private wrapper: HTMLElement;
  private listEl: HTMLElement;
  private values: Array<string | Record<string, unknown>>;
  private readonly: boolean;
  private onChange?: (values: Array<string | Record<string, unknown>>) => void;

  constructor(opts: ConditionListOptions) {
    this.values = [...(opts.values ?? [])];
    this.readonly = opts.readonly ?? false;
    this.onChange = opts.onChange;

    this.wrapper = opts.container.createDiv({ cls: "bestiary-field" });
    this.wrapper.createEl("label", { text: opts.label });
    this.listEl = this.wrapper.createDiv({ cls: "bestiary-condition-list" });

    if (!this.readonly) {
      const addBtn = this.wrapper.createEl("button", {
        cls: "bestiary-add-btn",
        text: "+ Add entry",
      });
      addBtn.addEventListener("click", () => {
        this.values.push("");
        this.render();
        this.onChange?.(this.values);
      });
    }

    this.render();
    this.setReadonly(this.readonly);
  }

  private render(): void {
    this.listEl.empty();

    if (this.values.length === 0) {
      this.listEl.createDiv({ cls: "field-view", text: "None" });
      return;
    }

    this.values.forEach((val, idx) => {
      const row = this.listEl.createDiv({ cls: "bestiary-condition-row" });

      if (this.readonly) {
        row.createSpan({
          text: typeof val === "string" ? val : formatConditionValue(val),
          cls: "field-view",
        });
        return;
      }

      const input = row.createEl("input", {
        type: "text",
        value: typeof val === "string" ? val : JSON.stringify(val),
        placeholder: 'e.g. fire, or {"immune":["fire"],"note":"while in water"}',
      });

      input.addEventListener("change", () => {
        const raw = input.value.trim();
        try {
          this.values[idx] = JSON.parse(raw);
        } catch {
          this.values[idx] = raw;
        }
        this.onChange?.(this.values);
      });

      const delBtn = row.createEl("button", { cls: "bestiary-entry-delete-btn", text: "✕" });
      delBtn.addEventListener("click", () => {
        this.values.splice(idx, 1);
        this.render();
        this.onChange?.(this.values);
      });
    });
  }

  setReadonly(readonly: boolean): void {
    this.readonly = readonly;
    this.render();
  }

  setValues(values: Array<string | Record<string, unknown>>): void {
    this.values = [...values];
    this.render();
  }

  getValues(): Array<string | Record<string, unknown>> {
    return [...this.values];
  }
}

/**
 * Format a complex immunity/resistance/vulnerability object for human-readable display.
 * e.g. {immune:["fire","cold"], note:"while in armor"} → "fire, cold (while in armor)"
 */
function formatConditionValue(val: Record<string, unknown>): string {
  // The value array may be under "immune", "resist", or "vulnerable"
  const types = (
    (val.immune ?? val.resist ?? val.vulnerable ?? val.conditionImmune) as string[] | undefined
  );
  const parts: string[] = [];
  if (Array.isArray(types) && types.length) {
    parts.push(types.join(", "));
  }
  if (typeof val.note === "string" && val.note) {
    parts.push(`(${val.note})`);
  }
  if (typeof val.preNote === "string" && val.preNote) {
    parts.unshift(val.preNote);
  }
  return parts.length ? parts.join(" ") : JSON.stringify(val); // fallback for unexpected shapes
}
