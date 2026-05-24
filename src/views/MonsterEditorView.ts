import { ItemView, WorkspaceLeaf, Notice } from "obsidian";
import type { BestiaryPlugin } from "../main";
import type { Monster } from "../types/monster";
import type { MonsterFluff } from "../types/fluff";
import { OverviewTab } from "../editors/tabs/OverviewTab";
import { DefensesTab } from "../editors/tabs/DefensesTab";
import { StatsTab } from "../editors/tabs/StatsTab";
import { ActionsTab } from "../editors/tabs/ActionsTab";
import { SpellcastingTab } from "../editors/tabs/SpellcastingTab";
import { LegendaryTab } from "../editors/tabs/LegendaryTab";
import { FluffTab } from "../editors/tabs/FluffTab";
import { RawJsonTab } from "../editors/tabs/RawJsonTab";
import { validateMonster, errorsByField } from "../util/validate";

export const BESTIARY_EDITOR_VIEW_TYPE = "dnd-bestiary-monster";

type TabKey = "overview" | "defenses" | "stats" | "actions" | "spellcasting" | "legendary" | "fluff" | "raw";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "defenses", label: "Defenses" },
  { key: "stats", label: "Stats" },
  { key: "actions", label: "Actions" },
  { key: "spellcasting", label: "Spellcasting" },
  { key: "legendary", label: "Legendary" },
  { key: "fluff", label: "Fluff" },
  { key: "raw", label: "Raw JSON" },
];

export class MonsterEditorView extends ItemView {
  private plugin: BestiaryPlugin;
  private monster: Monster;
  private fluff: MonsterFluff;
  private isEditMode = false;
  private activeTab: TabKey = "overview";
  private isDirty = false;

  // DOM refs
  private topbar!: HTMLElement;
  private nameDisplay!: HTMLElement;
  private sourceDisplay!: HTMLElement;
  private modeToggle!: HTMLElement;
  private tabsEl!: HTMLElement;
  private tabContent!: HTMLElement;
  private saveBtn!: HTMLButtonElement;

  constructor(leaf: WorkspaceLeaf, plugin: BestiaryPlugin, monster: Monster) {
    super(leaf);
    this.plugin = plugin;
    this.monster = { ...monster };
    this.fluff = (monster.name && monster.source)
      ? (plugin.store.getFluff(monster.source, monster.name) ?? {
          name: monster.name,
          source: monster.source,
          entries: [],
        })
      : { name: monster.name ?? "", source: monster.source ?? "", entries: [] };
  }

  getViewType(): string { return BESTIARY_EDITOR_VIEW_TYPE; }
  getDisplayText(): string { return this.monster.name || "Monster"; }
  getIcon(): string { return "swords"; }

  async onOpen(): Promise<void> {
    this.buildChrome();
    this.renderTab();
  }

  async onClose(): Promise<void> {
    this.contentEl.empty();
  }

  /** Called externally when store changes and we need to reload. */
  reloadMonster(monster: Monster): void {
    this.monster = { ...monster };
    this.fluff = this.plugin.store.getFluff(monster.source, monster.name) ?? {
      name: monster.name,
      source: monster.source,
      entries: [],
    };
    this.isDirty = false;
    this.updateTopbar();
    this.renderTab();
  }

  private buildChrome(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("dnd-bestiary-editor-view");

    // ── Top bar ──
    this.topbar = contentEl.createDiv({ cls: "bestiary-editor-topbar" });
    this.nameDisplay = this.topbar.createDiv({ cls: "monster-name-display", text: this.monster.name });

    this.sourceDisplay = this.topbar.createDiv({ cls: "monster-source-display", text: `[${this.monster.source ?? "?"}]` });

    // Mode toggle
    this.modeToggle = this.topbar.createDiv({ cls: "bestiary-mode-toggle" });
    const viewBtn = this.modeToggle.createEl("button", { text: "View" });
    const editBtn = this.modeToggle.createEl("button", { text: "Edit" });
    viewBtn.classList.toggle("is-active", !this.isEditMode);
    editBtn.classList.toggle("is-active", this.isEditMode);

    viewBtn.addEventListener("click", () => {
      this.isEditMode = false;
      viewBtn.classList.add("is-active");
      editBtn.classList.remove("is-active");
      if (this.saveBtn) this.saveBtn.style.display = "none";
      this.renderTab();
    });

    editBtn.addEventListener("click", () => {
      this.isEditMode = true;
      editBtn.classList.add("is-active");
      viewBtn.classList.remove("is-active");
      if (this.saveBtn) this.saveBtn.style.display = "";
      this.renderTab();
    });

    // Save button (only shown in edit mode)
    this.saveBtn = this.topbar.createEl("button", { text: "💾 Save", cls: "mod-cta" });
    this.saveBtn.style.display = "none";
    this.saveBtn.addEventListener("click", () => this.save());

    // ── Tab bar ──
    this.tabsEl = contentEl.createDiv({ cls: "bestiary-editor-tabs" });
    for (const tab of TABS) {
      const btn = this.tabsEl.createEl("button", { cls: "bestiary-tab-btn", text: tab.label });
      btn.classList.toggle("is-active", tab.key === this.activeTab);
      btn.addEventListener("click", () => {
        this.activeTab = tab.key;
        this.tabsEl.querySelectorAll(".bestiary-tab-btn").forEach((b, i) => {
          b.classList.toggle("is-active", TABS[i].key === tab.key);
        });
        this.renderTab();
      });
    }

    // ── Tab content area ──
    this.tabContent = contentEl.createDiv({ cls: "bestiary-tab-content" });
  }

  private updateTopbar(): void {
    if (this.nameDisplay) this.nameDisplay.setText(this.monster.name);
    if (this.sourceDisplay) this.sourceDisplay.setText(`[${this.monster.source ?? "?"}]`);
  }

  private renderTab(): void {
    this.tabContent.empty();
    const m = this.monster;
    const f = this.fluff;
    const ro = !this.isEditMode;

    const onChange = (updated: Monster) => {
      this.monster = updated;
      this.isDirty = true;
      this.nameDisplay?.setText(updated.name);
    };
    const onFluffChange = (updated: MonsterFluff) => {
      this.fluff = updated;
      this.isDirty = true;
    };

    switch (this.activeTab) {
      case "overview":
        new OverviewTab(this.tabContent, m, ro, onChange);
        break;
      case "defenses":
        new DefensesTab(this.tabContent, m, ro, onChange);
        break;
      case "stats":
        new StatsTab(this.tabContent, m, ro, onChange);
        break;
      case "actions":
        new ActionsTab(this.tabContent, m, ro, onChange, this.app);
        break;
      case "spellcasting":
        new SpellcastingTab(this.tabContent, m, ro, onChange);
        break;
      case "legendary":
        new LegendaryTab(this.tabContent, m, ro, onChange);
        break;
      case "fluff":
        new FluffTab(this.tabContent, f, ro, onFluffChange);
        break;
      case "raw":
        new RawJsonTab(this.tabContent, m, f);
        break;
    }
  }

  private async save(): Promise<void> {
    // Commit any in-progress chip/input values by blurring the active element
    (document.activeElement as HTMLElement | null)?.blur();
    const errors = validateMonster(this.monster);
    if (errors.length > 0) {
      const fieldErrors = errorsByField(errors);
      const msg = [...fieldErrors.values()].flat().join("; ");
      new Notice(`Validation errors: ${msg}`, 5000);
      return;
    }

    await this.plugin.store.upsertMonster(this.monster, this.fluff);
    this.isDirty = false;
    this.plugin.refreshListView();
    new Notice(`Saved "${this.monster.name}"`);
  }
}
