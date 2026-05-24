import { App, Modal } from "obsidian";
import type { BestiaryPlugin } from "../main";
import type { Monster } from "../types/monster";
import type { MonsterFluff } from "../types/fluff";

export class CreateMonsterModal extends Modal {
  private plugin: BestiaryPlugin;

  constructor(app: App, plugin: BestiaryPlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.addClass("bestiary-modal");
    contentEl.createEl("h3", { text: "New Monster" });

    const nameField = contentEl.createDiv({ cls: "bestiary-field" });
    nameField.createEl("label", { text: "Name" });
    const nameInput = nameField.createEl("input", { type: "text", placeholder: "Monster name…" });
    nameInput.focus();

    const srcField = contentEl.createDiv({ cls: "bestiary-field" });
    srcField.createEl("label", { text: "Source" });
    const srcInput = srcField.createEl("input", {
      type: "text",
      value: this.plugin.settings.defaultSource,
      placeholder: "HM",
    });

    const errorEl = contentEl.createDiv({ cls: "field-error", text: "" });
    errorEl.style.display = "none";

    const actions = contentEl.createDiv({ cls: "modal-actions" });
    const cancelBtn = actions.createEl("button", { text: "Cancel" });
    cancelBtn.addEventListener("click", () => this.close());

    const createBtn = actions.createEl("button", { text: "Create", cls: "mod-cta" });
    const doCreate = async () => {
      const name = nameInput.value.trim();
      const source = srcInput.value.trim().toUpperCase();
      if (!name) { errorEl.setText("Name is required."); errorEl.style.display = ""; return; }
      if (!source) { errorEl.setText("Source is required."); errorEl.style.display = ""; return; }

      const monster: Monster = {
        name,
        source,
        size: ["M"],
        type: "humanoid",
        alignment: ["N"],
        ac: 10,
        hp: { average: 9, formula: "2d8" },
        speed: { walk: 30 },
        str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10,
        passive: 10,
        cr: "1/4",
      };
      const fluff: MonsterFluff = { name, source, entries: [] };

      await this.plugin.store.upsertMonster(monster, fluff);
      this.plugin.refreshListView();
      this.plugin.openMonsterEditor(monster);
      this.close();
    };
    createBtn.addEventListener("click", doCreate);
    nameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") doCreate(); });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
