import { App, Modal } from "obsidian";
import type { BestiaryPlugin } from "../main";
import type { Monster } from "../types/monster";
import type { MonsterFluff } from "../types/fluff";

export class DuplicateMonsterModal extends Modal {
  private plugin: BestiaryPlugin;
  private original: Monster;

  constructor(app: App, plugin: BestiaryPlugin, original: Monster) {
    super(app);
    this.plugin = plugin;
    this.original = original;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.addClass("bestiary-modal");
    contentEl.createEl("h3", { text: `Duplicate: ${this.original.name}` });

    const nameField = contentEl.createDiv({ cls: "bestiary-field" });
    nameField.createEl("label", { text: "New Name" });
    const nameInput = nameField.createEl("input", {
      type: "text",
      value: `${this.original.name} (Copy)`,
    });
    nameInput.focus();
    nameInput.select();

    const srcField = contentEl.createDiv({ cls: "bestiary-field" });
    srcField.createEl("label", { text: "Source" });
    const srcInput = srcField.createEl("input", {
      type: "text",
      value: this.original.source,
    });

    const errorEl = contentEl.createDiv({ cls: "field-error" });
    errorEl.style.display = "none";

    const actions = contentEl.createDiv({ cls: "modal-actions" });
    const cancelBtn = actions.createEl("button", { text: "Cancel" });
    cancelBtn.addEventListener("click", () => this.close());

    const dupBtn = actions.createEl("button", { text: "Duplicate", cls: "mod-cta" });
    const doDuplicate = async () => {
      const name = nameInput.value.trim();
      const source = srcInput.value.trim().toUpperCase();
      if (!name) { errorEl.setText("Name required."); errorEl.style.display = ""; return; }

      const newMonster: Monster = { ...this.original, name, source };
      const origFluff = this.plugin.store.getFluff(this.original.source, this.original.name);
      const newFluff: MonsterFluff | undefined = origFluff
        ? { ...origFluff, name, source }
        : { name, source, entries: [] };

      await this.plugin.store.upsertMonster(newMonster, newFluff);
      this.plugin.refreshListView();
      this.plugin.openMonsterEditor(newMonster);
      this.close();
    };

    dupBtn.addEventListener("click", doDuplicate);
    nameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") doDuplicate(); });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
