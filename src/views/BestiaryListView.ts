import { ItemView, WorkspaceLeaf } from "obsidian";
import type { BestiaryPlugin } from "../main";
import type { Monster } from "../types/monster";
import { CreateMonsterModal } from "../modals/CreateMonsterModal";
import { ImportMonsterModal } from "../modals/ImportMonsterModal";
import { DuplicateMonsterModal } from "../modals/DuplicateMonsterModal";
import { ConfirmModal } from "../modals/ConfirmModal";

export const BESTIARY_LIST_VIEW_TYPE = "dnd-bestiary-list";

export class BestiaryListView extends ItemView {
  private plugin: BestiaryPlugin;
  private searchQuery = "";
  private crFilter = "";
  private typeFilter = "";
  private activeMonsterKey = "";

  constructor(leaf: WorkspaceLeaf, plugin: BestiaryPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string { return BESTIARY_LIST_VIEW_TYPE; }
  getDisplayText(): string { return "Bestiary"; }
  getIcon(): string { return "book-open"; }

  async onOpen(): Promise<void> {
    this.render();
  }

  async onClose(): Promise<void> {
    this.contentEl.empty();
  }

  setActiveMonster(source: string, name: string): void {
    this.activeMonsterKey = `${source}__${name}`;
    this.refreshList();
  }

  render(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("dnd-bestiary-list-view");

    const header = contentEl.createDiv({ cls: "bestiary-list-header" });

    // Search
    const searchInput = header.createEl("input", {
      type: "text",
      placeholder: "Search monsters…",
      value: this.searchQuery,
    });
    searchInput.addEventListener("input", () => {
      this.searchQuery = searchInput.value;
      this.refreshList();
    });

    // Filters
    const filters = header.createDiv({ cls: "bestiary-list-filters" });

    const crSelect = filters.createEl("select");
    crSelect.createEl("option", { value: "", text: "All CR" });
    for (const cr of ["0","1/8","1/4","1/2",...Array.from({length:30},(_,i)=>String(i+1))]) {
      const opt = crSelect.createEl("option", { value: cr, text: `CR ${cr}` });
      if (cr === this.crFilter) opt.selected = true;
    }
    crSelect.addEventListener("change", () => { this.crFilter = crSelect.value; this.refreshList(); });

    const typeInput = filters.createEl("input", {
      type: "text",
      placeholder: "Type filter…",
      value: this.typeFilter,
    });
    typeInput.style.flex = "1";
    typeInput.style.fontSize = "12px";
    typeInput.addEventListener("input", () => { this.typeFilter = typeInput.value; this.refreshList(); });

    // Action buttons
    const actions = header.createDiv({ cls: "bestiary-list-actions" });

    const newBtn = actions.createEl("button", { text: "+ New" });
    newBtn.addEventListener("click", () => new CreateMonsterModal(this.app, this.plugin).open());

    const importBtn = actions.createEl("button", { text: "Import" });
    importBtn.addEventListener("click", () => new ImportMonsterModal(this.app, this.plugin).open());

    const reloadBtn = actions.createEl("button", { text: "↺" });
    reloadBtn.title = "Reload bestiary files";
    reloadBtn.addEventListener("click", async () => {
      await this.plugin.store.loadAll();
      this.refreshList();
    });

    // List body
    const body = contentEl.createDiv({ cls: "bestiary-list-body" });
    this._bodyEl = body;
    this.refreshList();
  }

  private _bodyEl!: HTMLElement;

  refreshList(): void {
    const body = this._bodyEl;
    if (!body) return;
    body.empty();

    const allMonsters = this.plugin.store.allMonsters();

    // Filter
    const filtered = allMonsters.filter(m => {
      if (this.searchQuery) {
        const q = this.searchQuery.toLowerCase();
        if (!(m.name ?? "").toLowerCase().includes(q)) return false;
      }
      if (this.crFilter) {
        const cr = typeof m.cr === "object" ? m.cr?.cr : m.cr;
        if (cr !== this.crFilter) return false;
      }
      if (this.typeFilter) {
        const t = (typeof m.type === "string" ? m.type : m.type?.type ?? "").toLowerCase();
        if (!t.includes(this.typeFilter.toLowerCase())) return false;
      }
      return true;
    });

    // Group by source
    const groups = new Map<string, Monster[]>();
    for (const m of filtered) {
      const src = m.source;
      if (!groups.has(src)) groups.set(src, []);
      groups.get(src)!.push(m);
    }

    if (groups.size === 0) {
      const emptyEl = body.createDiv({ cls: "field-view", text: "No monsters found." });
      emptyEl.style.padding = "12px";
      return;
    }

    for (const [src, monsters] of groups) {
      const group = body.createDiv({ cls: "bestiary-source-group" });
      group.createDiv({ cls: "bestiary-source-header", text: src });

      for (const m of monsters.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""))) {
        const key = `${m.source}__${m.name}`;
        const row = group.createDiv({ cls: "bestiary-monster-row" + (key === this.activeMonsterKey ? " is-active" : "") });

        row.createSpan({ cls: "bestiary-monster-name", text: m.name });

        const cr = typeof m.cr === "object" ? m.cr?.cr : m.cr;
        if (cr) row.createSpan({ cls: "bestiary-monster-cr", text: `CR ${cr}` });

        const typeStr = typeof m.type === "string" ? m.type : m.type?.type ?? "";
        if (typeStr) row.createSpan({ cls: "bestiary-monster-type", text: typeStr });

        row.addEventListener("click", () => {
          this.activeMonsterKey = key;
          this.plugin.openMonsterEditor(m);
          this.refreshList();
        });

        row.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          this.showContextMenu(e, m);
        });
      }
    }
  }

  private showContextMenu(e: MouseEvent, monster: Monster): void {
    const menu = document.createElement("div");
    menu.style.cssText = `
      position: fixed; left: ${e.clientX}px; top: ${e.clientY}px;
      background: var(--background-primary); border: 1px solid var(--background-modifier-border);
      border-radius: 6px; padding: 4px 0; z-index: 9999; min-width: 140px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    `;

    const items: [string, () => void][] = [
      ["Edit", () => this.plugin.openMonsterEditor(monster)],
      ["Duplicate", () => new DuplicateMonsterModal(this.app, this.plugin, monster).open()],
      ["Delete", () => {
        new ConfirmModal(this.app, `Delete "${monster.name}"?`, async () => {
          await this.plugin.store.deleteMonster(monster.source, monster.name);
          this.refreshList();
        }).open();
      }],
    ];

    for (const [label, action] of items) {
      const item = menu.createDiv();
      item.style.cssText = "padding: 6px 14px; cursor: pointer; font-size: 13px;";
      item.setText(label);
      item.addEventListener("mouseenter", () => { item.style.background = "var(--background-modifier-hover)"; });
      item.addEventListener("mouseleave", () => { item.style.background = ""; });
      item.addEventListener("click", () => { action(); menu.remove(); });
    }

    document.body.appendChild(menu);
    const cleanup = () => menu.remove();
    setTimeout(() => document.addEventListener("click", cleanup, { once: true }), 0);
  }
}
