/** A labeled number field component. */
export interface NumberFieldOptions {
  container: HTMLElement;
  label: string;
  value?: number;
  placeholder?: string;
  min?: number;
  max?: number;
  readonly?: boolean;
  onChange?: (value: number | undefined) => void;
}

export class NumberField {
  private wrapper: HTMLElement;
  private input: HTMLInputElement;
  private viewEl: HTMLElement;
  private _readonly: boolean;

  constructor(opts: NumberFieldOptions) {
    this._readonly = opts.readonly ?? false;

    this.wrapper = opts.container.createDiv({ cls: "bestiary-field" });
    this.wrapper.createEl("label", { text: opts.label });

    this.input = this.wrapper.createEl("input", { type: "number" });
    if (opts.value !== undefined) this.input.value = String(opts.value);
    if (opts.placeholder) this.input.placeholder = opts.placeholder;
    if (opts.min !== undefined) this.input.min = String(opts.min);
    if (opts.max !== undefined) this.input.max = String(opts.max);

    this.viewEl = this.wrapper.createDiv({
      cls: "field-view",
      text: opts.value !== undefined ? String(opts.value) : "—",
    });

    if (opts.onChange) {
      this.input.addEventListener("input", () => {
        const v = this.input.value.trim();
        opts.onChange!(v === "" ? undefined : parseFloat(v));
      });
    }

    this.setReadonly(this._readonly);
  }

  setReadonly(readonly: boolean): void {
    this._readonly = readonly;
    this.input.style.display = readonly ? "none" : "";
    this.viewEl.style.display = readonly ? "" : "none";
  }

  setValue(value: number | undefined): void {
    this.input.value = value !== undefined ? String(value) : "";
    this.viewEl.setText(value !== undefined ? String(value) : "—");
  }

  getValue(): number | undefined {
    const v = this.input.value.trim();
    return v === "" ? undefined : parseFloat(v);
  }

  showError(message: string | null): void {
    this.wrapper.classList.toggle("has-error", !!message);
    let errEl = this.wrapper.querySelector(".field-error");
    if (message) {
      if (!errEl) errEl = this.wrapper.createDiv({ cls: "field-error" });
      errEl.textContent = message;
    } else if (errEl) {
      errEl.remove();
    }
  }
}
