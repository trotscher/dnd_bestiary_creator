/**
 * Add/reorder/remove fluff image objects.
 */
import type { FluffImage } from "../../types/fluff";

export interface ImageListOptions {
  container: HTMLElement;
  values?: FluffImage[];
  readonly?: boolean;
  onChange?: (values: FluffImage[]) => void;
}

export class ImageList {
  private wrapper: HTMLElement;
  private listEl: HTMLElement;
  private images: FluffImage[];
  private readonly: boolean;
  private onChange?: (values: FluffImage[]) => void;

  constructor(opts: ImageListOptions) {
    this.images = opts.values ? [...opts.values] : [];
    this.readonly = opts.readonly ?? false;
    this.onChange = opts.onChange;

    this.wrapper = opts.container.createDiv();
    this.listEl = this.wrapper.createDiv({ cls: "bestiary-image-list" });

    if (!this.readonly) {
      const addBtn = this.wrapper.createEl("button", {
        cls: "bestiary-add-btn",
        text: "+ Add image",
      });
      addBtn.addEventListener("click", () => {
        this.images.push({ type: "image", href: { type: "internal", path: "" } });
        this.render();
        this.onChange?.(this.images);
      });
    }

    this.render();
  }

  private render(): void {
    this.listEl.empty();

    if (this.images.length === 0) {
      this.listEl.createDiv({ cls: "field-view", text: "No images" });
      return;
    }

    this.images.forEach((img, idx) => {
      const item = this.listEl.createDiv({ cls: "bestiary-image-item" });

      const header = item.createDiv({ cls: "bestiary-image-item-header" });
      header.createEl("strong", { text: `Image ${idx + 1}` });

      if (!this.readonly) {
        const delBtn = header.createEl("button", { cls: "bestiary-entry-delete-btn", text: "✕" });
        delBtn.addEventListener("click", () => {
          this.images.splice(idx, 1);
          this.render();
          this.onChange?.(this.images);
        });
      }

      // Href type selector
      const row1 = item.createDiv({ cls: "bestiary-row-2" });
      const typeField = row1.createDiv({ cls: "bestiary-field" });
      typeField.createEl("label", { text: "Type" });

      if (this.readonly) {
        typeField.createDiv({ cls: "field-view", text: img.href.type });
      } else {
        const sel = typeField.createEl("select");
        for (const t of ["internal", "external"]) {
          const opt = sel.createEl("option", { value: t, text: t });
          if (img.href.type === t) opt.selected = true;
        }
        sel.addEventListener("change", () => {
          if (sel.value === "internal") {
            this.images[idx].href = { type: "internal", path: "" };
          } else {
            this.images[idx].href = { type: "external", url: "" };
          }
          this.render();
          this.onChange?.(this.images);
        });
      }

      // Path / URL field
      const pathField = row1.createDiv({ cls: "bestiary-field" });
      const pathLabel = img.href.type === "internal" ? "Path" : "URL";
      const pathValue = img.href.type === "internal"
        ? (img.href as { type: "internal"; path: string }).path
        : (img.href as { type: "external"; url: string }).url;

      pathField.createEl("label", { text: pathLabel });
      if (this.readonly) {
        pathField.createDiv({ cls: "field-view", text: pathValue || "—" });
      } else {
        const pathInput = pathField.createEl("input", { type: "text", value: pathValue });
        pathInput.addEventListener("input", () => {
          if (this.images[idx].href.type === "internal") {
            (this.images[idx].href as { type: "internal"; path: string }).path = pathInput.value;
          } else {
            (this.images[idx].href as { type: "external"; url: string }).url = pathInput.value;
          }
          this.onChange?.(this.images);
        });
      }

      // Optional title + credit
      const row2 = item.createDiv({ cls: "bestiary-row-2" });
      const titleField = row2.createDiv({ cls: "bestiary-field" });
      titleField.createEl("label", { text: "Title" });
      if (this.readonly) {
        titleField.createDiv({ cls: "field-view", text: img.title ?? "—" });
      } else {
        const titleInput = titleField.createEl("input", { type: "text", value: img.title ?? "" });
        titleInput.addEventListener("input", () => {
          this.images[idx].title = titleInput.value || undefined;
          this.onChange?.(this.images);
        });
      }

      const creditField = row2.createDiv({ cls: "bestiary-field" });
      creditField.createEl("label", { text: "Credit" });
      if (this.readonly) {
        creditField.createDiv({ cls: "field-view", text: img.credit ?? "—" });
      } else {
        const creditInput = creditField.createEl("input", { type: "text", value: img.credit ?? "" });
        creditInput.addEventListener("input", () => {
          this.images[idx].credit = creditInput.value || undefined;
          this.onChange?.(this.images);
        });
      }
    });
  }

  setReadonly(readonly: boolean): void {
    this.readonly = readonly;
    this.render();
  }

  setValues(values: FluffImage[]): void {
    this.images = [...values];
    this.render();
  }

  getValues(): FluffImage[] {
    return [...this.images];
  }
}
