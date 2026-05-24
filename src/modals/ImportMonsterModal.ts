import { App, Modal } from "obsidian";
import type { BestiaryPlugin } from "../main";
import type { Monster } from "../types/monster";
import type { MonsterFluff } from "../types/fluff";

type ImportMode = "clone" | "copy-ref";

export class ImportMonsterModal extends Modal {
  private plugin: BestiaryPlugin;
  private mode: ImportMode = "clone";

  constructor(app: App, plugin: BestiaryPlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.addClass("bestiary-modal");
    contentEl.createEl("h3", { text: "Import Monster" });
    contentEl.createEl("p", { text: "Paste 5etools monster JSON (bare object or {monster:[…]})." });

    const ta = contentEl.createEl("textarea");
    ta.placeholder = '{"name":"Goblin","source":"XMM",...}';
    ta.focus();

    // Mode selector
    const modeField = contentEl.createDiv({ cls: "bestiary-field" });
    modeField.createEl("label", { text: "Import Mode" });
    const modeSelect = modeField.createEl("select");
    modeSelect.createEl("option", { value: "clone", text: "Clone — full copy with my source" });
    modeSelect.createEl("option", { value: "copy-ref", text: "_copy reference — stub with _mod scaffold" });
    modeSelect.addEventListener("change", () => { this.mode = modeSelect.value as ImportMode; });

    const srcField = contentEl.createDiv({ cls: "bestiary-field" });
    srcField.createEl("label", { text: "My Source Code" });
    const srcInput = srcField.createEl("input", {
      type: "text",
      value: this.plugin.settings.defaultSource,
    });

    const errorEl = contentEl.createDiv({ cls: "field-error" });
    errorEl.style.display = "none";

    const actions = contentEl.createDiv({ cls: "modal-actions" });
    const cancelBtn = actions.createEl("button", { text: "Cancel" });
    cancelBtn.addEventListener("click", () => this.close());

    const importBtn = actions.createEl("button", { text: "Import", cls: "mod-cta" });
    importBtn.addEventListener("click", async () => {
      errorEl.style.display = "none";
      const raw = ta.value.trim();
      if (!raw) { errorEl.setText("Paste JSON first."); errorEl.style.display = ""; return; }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(raw);
      } catch {
        errorEl.setText("Invalid JSON."); errorEl.style.display = ""; return;
      }

      // Accept bare object or {monster:[…]}
      let src: Record<string, unknown>;
      if (Array.isArray((parsed as { monster?: unknown[] }).monster)) {
        src = (parsed as { monster: Record<string, unknown>[] }).monster[0];
      } else {
        src = parsed;
      }

      if (!src.name || !src.source) {
        errorEl.setText("Monster must have name and source."); errorEl.style.display = ""; return;
      }

      const mySource = srcInput.value.trim().toUpperCase() || this.plugin.settings.defaultSource;
      let monster: Monster;
      let fluff: MonsterFluff | undefined;

      if (this.mode === "clone") {
        monster = { ...src, source: mySource } as Monster;
        fluff = { name: src.name as string, source: mySource, entries: [] };
      } else {
        // _copy reference stub
        monster = {
          name: src.name as string,
          source: mySource,
          _copy: {
            name: src.name as string,
            source: src.source as string,
            _mod: {},
          },
        };
        fluff = { name: src.name as string, source: mySource, _copy: { name: src.name as string, source: src.source as string } };
      }

      await this.plugin.store.upsertMonster(monster, fluff);
      this.plugin.refreshListView();
      this.plugin.openMonsterEditor(monster);
      this.close();
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
