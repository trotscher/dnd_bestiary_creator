/** A labeled text field component that toggles between edit and view modes. */
export interface TextFieldOptions {
  container: HTMLElement;
  label: string;
  value: string;
  placeholder?: string;
  readonly?: boolean;
  onChange?: (value: string) => void;
}

export class TextField {
  private wrapper: HTMLElement;
  private input: HTMLInputElement;
  private viewEl: HTMLElement;
  private _readonly: boolean;

  constructor(opts: TextFieldOptions) {
    this._readonly = opts.readonly ?? false;

    this.wrapper = opts.container.createDiv({ cls: "bestiary-field" });
    this.wrapper.createEl("label", { text: opts.label });

    this.input = this.wrapper.createEl("input", {
      type: "text",
      placeholder: opts.placeholder ?? "",
      value: opts.value,
    });

    this.viewEl = this.wrapper.createDiv({ cls: "field-view", text: opts.value || "—" });

    if (opts.onChange) {
      this.input.addEventListener("input", () => {
        opts.onChange!(this.input.value);
      });
    }

    this.setReadonly(this._readonly);
  }

  setReadonly(readonly: boolean): void {
    this._readonly = readonly;
    this.input.style.display = readonly ? "none" : "";
    this.viewEl.style.display = readonly ? "" : "none";
  }

  setValue(value: string): void {
    this.input.value = value;
    this.viewEl.setText(value || "—");
  }

  getValue(): string {
    return this.input.value;
  }

  showError(message: string | null): void {
    this.wrapper.classList.toggle("has-error", !!message);
    let errEl = this.wrapper.querySelector(".field-error");
    if (message) {
      if (!errEl) {
        errEl = this.wrapper.createDiv({ cls: "field-error" });
      }
      errEl.textContent = message;
    } else if (errEl) {
      errEl.remove();
    }
  }
}
