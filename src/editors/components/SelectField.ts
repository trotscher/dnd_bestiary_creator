/** A labeled select (dropdown) field component. */
export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldOptions {
  container: HTMLElement;
  label: string;
  options: SelectOption[];
  value?: string;
  readonly?: boolean;
  onChange?: (value: string) => void;
}

export class SelectField {
  private wrapper: HTMLElement;
  private select: HTMLSelectElement;
  private viewEl: HTMLElement;
  private _readonly: boolean;
  private _options: SelectOption[];

  constructor(opts: SelectFieldOptions) {
    this._readonly = opts.readonly ?? false;
    this._options = opts.options;

    this.wrapper = opts.container.createDiv({ cls: "bestiary-field" });
    this.wrapper.createEl("label", { text: opts.label });

    this.select = this.wrapper.createEl("select");
    for (const o of opts.options) {
      const opt = this.select.createEl("option", { value: o.value, text: o.label });
      if (o.value === opts.value) opt.selected = true;
    }

    const displayLabel = (this._options.find(o => o.value === opts.value)?.label ?? opts.value) ?? "—";
    this.viewEl = this.wrapper.createDiv({ cls: "field-view", text: displayLabel });

    if (opts.onChange) {
      this.select.addEventListener("change", () => {
        this.viewEl.setText(this._options.find(o => o.value === this.select.value)?.label ?? this.select.value);
        opts.onChange!(this.select.value);
      });
    }

    this.setReadonly(this._readonly);
  }

  setReadonly(readonly: boolean): void {
    this._readonly = readonly;
    this.select.style.display = readonly ? "none" : "";
    this.viewEl.style.display = readonly ? "" : "none";
  }

  setValue(value: string): void {
    this.select.value = value;
    this.viewEl.setText((this._options.find(o => o.value === value)?.label ?? value) || "—");
  }

  getValue(): string {
    return this.select.value;
  }
}
