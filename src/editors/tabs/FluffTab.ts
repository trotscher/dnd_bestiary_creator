import type { MonsterFluff } from "../../types/fluff";
import { EntriesTreeEditor } from "../components/EntriesTreeEditor";
import { ImageList } from "../components/ImageList";

export class FluffTab {
  private fluff: MonsterFluff;
  private readonly: boolean;
  private onChange: (f: MonsterFluff) => void;
  private entriesEditor?: EntriesTreeEditor;

  constructor(container: HTMLElement, fluff: MonsterFluff, readonly: boolean, onChange: (f: MonsterFluff) => void) {
    this.fluff = fluff;
    this.readonly = readonly;
    this.onChange = onChange;
    this.render(container);
  }

  private update(patch: Partial<MonsterFluff>): void {
    Object.assign(this.fluff, patch);
    this.onChange(this.fluff);
  }

  private render(container: HTMLElement): void {
    container.empty();

    container.createDiv({ cls: "bestiary-section-header", text: "Fluff Entries" });

    this.entriesEditor = new EntriesTreeEditor({
      container,
      values: this.fluff.entries ?? [],
      readonly: this.readonly,
      onChange: vals => this.update({ entries: vals }),
    });

    container.createDiv({ cls: "bestiary-section-header", text: "Images" });

    new ImageList({
      container,
      values: this.fluff.images ?? [],
      readonly: this.readonly,
      onChange: imgs => this.update({ images: imgs }),
    });

    // _copy reference block (read-only display if present)
    if (this.fluff._copy) {
      container.createDiv({ cls: "bestiary-section-header", text: "_copy Reference" });
      const copyEl = container.createDiv({ cls: "bestiary-field" });
      copyEl.createDiv({ cls: "field-view", text: `${this.fluff._copy.name} [${this.fluff._copy.source}]` });
    }
  }

  destroy(): void {
    this.entriesEditor?.destroy();
  }
}
