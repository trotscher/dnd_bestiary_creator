import type { Monster } from "../../types/monster";
import { EntryListEditor } from "../components/EntryListEditor";
import { renderEntry } from "../../util/renderEntry";

/** True when the monster has any legendary-action data. */
function hasLegendaryData(m: Monster): boolean {
  return !!(
    (m.legendary?.length) ||
    (m.legendaryHeader?.length) ||
    m.legendaryActions !== undefined
  );
}

/** True when the monster has any mythic-action data. */
function hasMythicData(m: Monster): boolean {
  return !!((m.mythic?.length) || (m.mythicHeader?.length));
}

export class LegendaryTab {
  private monster: Monster;
  private readonly: boolean;
  private onChange: (m: Monster) => void;
  private container!: HTMLElement;

  constructor(container: HTMLElement, monster: Monster, readonly: boolean, onChange: (m: Monster) => void) {
    this.monster = monster;
    this.readonly = readonly;
    this.onChange = onChange;
    this.container = container;
    this.render(container);
  }

  private update(patch: Partial<Monster>): void {
    Object.assign(this.monster, patch);
    this.onChange(this.monster);
  }

  private render(container: HTMLElement): void {
    container.empty();

    // ── LEGENDARY ACTIONS ──
    this.renderLegendaryBlock(container);

    // ── MYTHIC ACTIONS ──
    this.renderMythicBlock(container);

    // ── LEGENDARY GROUP / LAIR ── (always shown)
    container.createDiv({ cls: "bestiary-section-header", text: "Lair / Legendary Group" });
    const lgRow = container.createDiv({ cls: "bestiary-row-2" });

    const lgNameField = lgRow.createDiv({ cls: "bestiary-field" });
    lgNameField.createEl("label", { text: "Group Name" });
    if (this.readonly) {
      lgNameField.createDiv({ cls: "field-view", text: this.monster.legendaryGroup?.name ?? "—" });
    } else {
      const inp = lgNameField.createEl("input", { type: "text", value: this.monster.legendaryGroup?.name ?? "" });
      inp.addEventListener("input", () => {
        this.update({
          legendaryGroup: inp.value
            ? { name: inp.value, source: this.monster.legendaryGroup?.source ?? this.monster.source ?? "" }
            : undefined,
        });
      });
    }

    const lgSrcField = lgRow.createDiv({ cls: "bestiary-field" });
    lgSrcField.createEl("label", { text: "Group Source" });
    if (this.readonly) {
      lgSrcField.createDiv({ cls: "field-view", text: this.monster.legendaryGroup?.source ?? "—" });
    } else {
      const inp = lgSrcField.createEl("input", { type: "text", value: this.monster.legendaryGroup?.source ?? "" });
      inp.addEventListener("input", () => {
        if (this.monster.legendaryGroup) {
          this.update({ legendaryGroup: { ...this.monster.legendaryGroup, source: inp.value } });
        }
      });
    }
  }

  private renderLegendaryBlock(container: HTMLElement): void {
    const hasData = hasLegendaryData(this.monster);

    // Section header row (title + remove button in edit mode)
    const headerRow = container.createDiv({ cls: "bestiary-section-action-row" });
    headerRow.createSpan({ cls: "bestiary-section-header bestiary-section-header-inline", text: "Legendary Actions" });

    if (!this.readonly) {
      if (hasData) {
        const removeBtn = headerRow.createEl("button", { cls: "bestiary-entry-delete-btn", text: "✕ Remove" });
        removeBtn.addEventListener("click", () => {
          this.update({ legendary: undefined, legendaryHeader: undefined, legendaryActions: undefined });
          this.render(this.container);
        });
      } else {
        const addBtn = container.createEl("button", { cls: "bestiary-add-btn", text: "+ Add Legendary Actions" });
        addBtn.addEventListener("click", () => {
          this.update({ legendary: [], legendaryHeader: [], legendaryActions: undefined });
          this.render(this.container);
        });
        return; // nothing else to show
      }
    } else if (!hasData) {
      container.createDiv({ cls: "field-view", text: "None" });
      return;
    }

    // ── Legendary header text ──
    const headerField = container.createDiv({ cls: "bestiary-field" });
    headerField.createEl("label", { text: "Header text (one per line)" });
    if (this.readonly) {
      const lines = this.monster.legendaryHeader ?? [];
      if (lines.length === 0) {
        headerField.createDiv({ cls: "field-view", text: "—" });
      } else {
        for (const h of lines) {
          const div = headerField.createDiv({ cls: "field-view bestiary-entry-rendered" });
          renderEntry(div, h);
        }
      }
    } else {
      const ta = headerField.createEl("textarea");
      ta.rows = 3;
      ta.style.width = "100%";
      ta.value = (this.monster.legendaryHeader ?? []).join("\n");
      ta.addEventListener("input", () => {
        this.update({ legendaryHeader: ta.value.split("\n").map(l => l.trimEnd()) });
      });
    }

    // ── Legendary action count ──
    const actCountField = container.createDiv({ cls: "bestiary-field" });
    actCountField.createEl("label", { text: "Action Count" });
    if (this.readonly) {
      actCountField.createDiv({
        cls: "field-view",
        text: this.monster.legendaryActions !== undefined ? String(this.monster.legendaryActions) : "3 (default)",
      });
    } else {
      const inp = actCountField.createEl("input", {
        type: "number",
        value: this.monster.legendaryActions !== undefined ? String(this.monster.legendaryActions) : "",
        placeholder: "3",
      });
      inp.addEventListener("input", () => {
        const v = parseInt(inp.value);
        this.update({ legendaryActions: isNaN(v) ? undefined : v });
      });
    }

    // ── Legendary actions list ──
    new EntryListEditor({
      container,
      label: "Actions",
      values: this.monster.legendary ?? [],
      readonly: this.readonly,
      onChange: vals => this.update({ legendary: vals }),
    });
  }

  private renderMythicBlock(container: HTMLElement): void {
    const hasData = hasMythicData(this.monster);

    const headerRow = container.createDiv({ cls: "bestiary-section-action-row" });
    headerRow.createSpan({ cls: "bestiary-section-header bestiary-section-header-inline", text: "Mythic Actions" });

    if (!this.readonly) {
      if (hasData) {
        const removeBtn = headerRow.createEl("button", { cls: "bestiary-entry-delete-btn", text: "✕ Remove" });
        removeBtn.addEventListener("click", () => {
          this.update({ mythic: undefined, mythicHeader: undefined });
          this.render(this.container);
        });
      } else {
        const addBtn = container.createEl("button", { cls: "bestiary-add-btn", text: "+ Add Mythic Actions" });
        addBtn.addEventListener("click", () => {
          this.update({ mythic: [], mythicHeader: [] });
          this.render(this.container);
        });
        return;
      }
    } else if (!hasData) {
      container.createDiv({ cls: "field-view", text: "None" });
      return;
    }

    // ── Mythic header text ──
    const mythicHeaderField = container.createDiv({ cls: "bestiary-field" });
    mythicHeaderField.createEl("label", { text: "Header text (one per line)" });
    if (this.readonly) {
      const lines = this.monster.mythicHeader ?? [];
      if (lines.length === 0) {
        mythicHeaderField.createDiv({ cls: "field-view", text: "—" });
      } else {
        for (const h of lines) {
          const div = mythicHeaderField.createDiv({ cls: "field-view bestiary-entry-rendered" });
          renderEntry(div, h);
        }
      }
    } else {
      const ta = mythicHeaderField.createEl("textarea");
      ta.rows = 3;
      ta.style.width = "100%";
      ta.value = (this.monster.mythicHeader ?? []).join("\n");
      ta.addEventListener("input", () => {
        this.update({ mythicHeader: ta.value.split("\n").map(l => l.trimEnd()) });
      });
    }

    new EntryListEditor({
      container,
      label: "Actions",
      values: this.monster.mythic ?? [],
      readonly: this.readonly,
      onChange: vals => this.update({ mythic: vals }),
    });
  }
}
