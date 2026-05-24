import { Plugin, WorkspaceLeaf, Notice } from "obsidian";
import type { BestiarySettings } from "./settings";
import { DEFAULT_SETTINGS, BestiarySettingTab } from "./settings";
import { BestiaryStore } from "./storage/BestiaryStore";
import { BestiaryListView, BESTIARY_LIST_VIEW_TYPE } from "./views/BestiaryListView";
import { MonsterEditorView, BESTIARY_EDITOR_VIEW_TYPE } from "./views/MonsterEditorView";
import type { Monster } from "./types/monster";

export class BestiaryPlugin extends Plugin {
  settings!: BestiarySettings;
  store!: BestiaryStore;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.store = new BestiaryStore(
      this.app.vault.adapter,
      this.settings.bestiaryFolder,
    );

    // Load data in background; don't block plugin load
    this.store.loadAll().catch(e => {
      console.error("[Bestiary] Failed to load store:", e);
      new Notice("Bestiary: failed to load JSON files. Check the console.");
    });

    // Register views
    this.registerView(
      BESTIARY_LIST_VIEW_TYPE,
      leaf => new BestiaryListView(leaf, this),
    );

    this.registerView(
      BESTIARY_EDITOR_VIEW_TYPE,
      leaf => new MonsterEditorView(leaf, this, this._pendingMonster ?? ({} as Monster)),
    );

    // Settings tab
    this.addSettingTab(new BestiarySettingTab(this.app, this));

    // Ribbon icon
    this.addRibbonIcon("book-open", "Open Bestiary", () => {
      this.activateListView();
    });

    // Commands
    this.addCommand({
      id: "open-list",
      name: "Open bestiary list",
      callback: () => this.activateListView(),
    });

    this.addCommand({
      id: "new-monster",
      name: "New monster",
      callback: () => {
        this.activateListView().then(() => {
          const { CreateMonsterModal } = require("./modals/CreateMonsterModal");
          new CreateMonsterModal(this.app, this).open();
        });
      },
    });

    this.addCommand({
      id: "import-monster",
      name: "Import monster from JSON",
      callback: () => {
        const { ImportMonsterModal } = require("./modals/ImportMonsterModal");
        new ImportMonsterModal(this.app, this).open();
      },
    });

    this.addCommand({
      id: "reload",
      name: "Reload bestiary files",
      callback: async () => {
        await this.store.loadAll();
        this.refreshListView();
        new Notice("Bestiary reloaded.");
      },
    });
  }

  onunload(): void {
    this.app.workspace.detachLeavesOfType(BESTIARY_LIST_VIEW_TYPE);
    this.app.workspace.detachLeavesOfType(BESTIARY_EDITOR_VIEW_TYPE);
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  async reloadStore(): Promise<void> {
    this.store = new BestiaryStore(this.app.vault.adapter, this.settings.bestiaryFolder);
    await this.store.loadAll();
    this.refreshListView();
  }

  // ── List view ──

  async activateListView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(BESTIARY_LIST_VIEW_TYPE);
    if (existing.length > 0) {
      this.app.workspace.revealLeaf(existing[0]);
      return;
    }
    const leaf = this.app.workspace.getRightLeaf(false);
    if (!leaf) return;
    await leaf.setViewState({ type: BESTIARY_LIST_VIEW_TYPE, active: true });
    this.app.workspace.revealLeaf(leaf);
  }

  refreshListView(): void {
    const leaves = this.app.workspace.getLeavesOfType(BESTIARY_LIST_VIEW_TYPE);
    for (const leaf of leaves) {
      if (leaf.view instanceof BestiaryListView) {
        leaf.view.refreshList();
      }
    }
  }

  // ── Monster editor ──

  private _pendingMonster: Monster | null = null;

  async openMonsterEditor(monster: Monster): Promise<void> {
    // Reuse an existing editor leaf if one is open
    const existing = this.app.workspace.getLeavesOfType(BESTIARY_EDITOR_VIEW_TYPE);
    if (existing.length > 0) {
      const leaf = existing[0];
      if (leaf.view instanceof MonsterEditorView) {
        leaf.view.reloadMonster(monster);
        this.app.workspace.revealLeaf(leaf);
        this.updateListActiveMonster(monster);
        return;
      }
    }

    // Open a new leaf in the main area
    const leaf = this.app.workspace.getLeaf("tab");
    this._pendingMonster = monster;
    await leaf.setViewState({ type: BESTIARY_EDITOR_VIEW_TYPE, active: true });
    this._pendingMonster = null;
    this.app.workspace.revealLeaf(leaf);
    this.updateListActiveMonster(monster);
  }

  private updateListActiveMonster(monster: Monster): void {
    const leaves = this.app.workspace.getLeavesOfType(BESTIARY_LIST_VIEW_TYPE);
    for (const leaf of leaves) {
      if (leaf.view instanceof BestiaryListView) {
        leaf.view.setActiveMonster(monster.source, monster.name);
      }
    }
  }
}

export default BestiaryPlugin;
