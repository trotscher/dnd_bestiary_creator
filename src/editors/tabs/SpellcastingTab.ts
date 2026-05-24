import type { Monster, SpellcastingEntry } from "../../types/monster";
import { renderEntry } from "../../util/renderEntry";

export class SpellcastingTab {
  private monster: Monster;
  private readonly: boolean;
  private onChange: (m: Monster) => void;

  constructor(container: HTMLElement, monster: Monster, readonly: boolean, onChange: (m: Monster) => void) {
    this.monster = monster;
    this.readonly = readonly;
    this.onChange = onChange;
    this.render(container);
  }

  private update(patch: Partial<Monster>): void {
    Object.assign(this.monster, patch);
    this.onChange(this.monster);
  }

  private render(container: HTMLElement): void {
    container.empty();

    const blocks = this.monster.spellcasting ?? [];

    if (!this.readonly) {
      const addBtn = container.createEl("button", { cls: "bestiary-add-btn", text: "+ Add spellcasting block" });
      addBtn.addEventListener("click", () => {
        const newBlock: SpellcastingEntry = {
          name: "Spellcasting",
          headerEntries: ["The creature is a 1st-level spellcaster."],
          ability: "int",
          spells: { "0": { spells: [] }, "1": { spells: [], slots: 2 } },
        };
        this.update({ spellcasting: [...(this.monster.spellcasting ?? []), newBlock] });
        this.render(container);
      });
    }

    blocks.forEach((block, bIdx) => {
      const blockEl = container.createDiv({ cls: "bestiary-spellcasting-block" });
      const blockHeader = blockEl.createDiv({ cls: "bestiary-spellcasting-block-header" });

      if (this.readonly) {
        blockHeader.createEl("strong", { text: block.name });
      } else {
        const nameInput = blockHeader.createEl("input", { type: "text", value: block.name });
        nameInput.addEventListener("input", () => {
          const blocks2 = [...(this.monster.spellcasting ?? [])];
          blocks2[bIdx] = { ...blocks2[bIdx], name: nameInput.value };
          this.update({ spellcasting: blocks2 });
        });

        const delBtn = blockHeader.createEl("button", { cls: "bestiary-entry-delete-btn", text: "✕" });
        delBtn.addEventListener("click", () => {
          const blocks2 = [...(this.monster.spellcasting ?? [])];
          blocks2.splice(bIdx, 1);
          this.update({ spellcasting: blocks2 });
          this.render(container);
        });
      }

      const body = blockEl.createDiv({ cls: "bestiary-spellcasting-block-body" });

      // Ability
      const abilityField = body.createDiv({ cls: "bestiary-field" });
      abilityField.createEl("label", { text: "Spellcasting Ability" });
      if (this.readonly) {
        abilityField.createDiv({ cls: "field-view", text: block.ability ?? "—" });
      } else {
        const sel = abilityField.createEl("select");
        for (const ab of ["str","dex","con","int","wis","cha"]) {
          const opt = sel.createEl("option", { value: ab, text: ab.toUpperCase() });
          if (ab === block.ability) opt.selected = true;
        }
        sel.addEventListener("change", () => {
          const blocks2 = [...(this.monster.spellcasting ?? [])];
          blocks2[bIdx] = { ...blocks2[bIdx], ability: sel.value };
          this.update({ spellcasting: blocks2 });
        });
      }

      // Header entries
      const headerField = body.createDiv({ cls: "bestiary-field" });
      headerField.createEl("label", { text: "Header text (one line per entry)" });
      if (this.readonly) {
        for (const h of block.headerEntries ?? []) {
          const div = headerField.createDiv({ cls: "field-view bestiary-entry-rendered" });
          renderEntry(div, h);
        }
      } else {
        const ta = headerField.createEl("textarea");
        ta.rows = 3;
        ta.style.width = "100%";
        ta.value = (block.headerEntries ?? []).join("\n");
        ta.addEventListener("input", () => {
          const blocks2 = [...(this.monster.spellcasting ?? [])];
          blocks2[bIdx] = { ...blocks2[bIdx], headerEntries: ta.value.split("\n").map(l => l.trimEnd()) };
          this.update({ spellcasting: blocks2 });
        });
      }

      // At-will spells
      this.renderSpellRow(body, "At will", block.will ?? [], this.readonly, (vals) => {
        const blocks2 = [...(this.monster.spellcasting ?? [])];
        blocks2[bIdx] = { ...blocks2[bIdx], will: vals };
        this.update({ spellcasting: blocks2 });
      });

      // Daily: 1/day, 2/day, 3/day (and "e" each variants)
      for (const key of ["1","1e","2","2e","3","3e"]) {
        const label = key.endsWith("e") ? `${key[0]}/day each` : `${key}/day`;
        const vals = block.daily?.[key] ?? [];
        if (vals.length > 0 || !this.readonly) {
          this.renderSpellRow(body, label, vals, this.readonly, (newVals) => {
            const blocks2 = [...(this.monster.spellcasting ?? [])];
            const daily = { ...(blocks2[bIdx].daily ?? {}) };
            if (newVals.length) daily[key] = newVals;
            else delete daily[key];
            blocks2[bIdx] = { ...blocks2[bIdx], daily };
            this.update({ spellcasting: blocks2 });
          });
        }
      }

      // Spell slots by level
      body.createDiv({ cls: "bestiary-section-header", text: "Spell Slots" });
      for (let level = 0; level <= 9; level++) {
        const spellLevel = block.spells?.[level];
        if (!spellLevel && this.readonly) continue;

        const row = body.createDiv({ cls: "bestiary-spell-level-row" });
        row.createDiv({
          cls: "bestiary-spell-level-label",
          text: level === 0 ? "Cantrips" : `Level ${level}`,
        });

        const right = row.createDiv();
        right.style.flex = "1";

        if (!this.readonly && level > 0) {
          const slotsField = right.createDiv({ cls: "bestiary-field" });
          slotsField.createEl("label", { text: "Slots" });
          const slotsInput = slotsField.createEl("input", {
            type: "number",
            value: String(spellLevel?.slots ?? ""),
            placeholder: "—",
          });
          slotsInput.style.width = "60px";
          slotsInput.addEventListener("input", () => {
            const blocks2 = [...(this.monster.spellcasting ?? [])];
            const spells = { ...(blocks2[bIdx].spells ?? {}) };
            const slotsVal = parseInt(slotsInput.value);
            spells[level] = { ...spells[level], spells: spells[level]?.spells ?? [], slots: isNaN(slotsVal) ? undefined : slotsVal };
            blocks2[bIdx] = { ...blocks2[bIdx], spells };
            this.update({ spellcasting: blocks2 });
          });
        }

        const spellsField = right.createDiv({ cls: "bestiary-field" });
        spellsField.createEl("label", { text: "Spells (one per line)" });
        if (this.readonly) {
          for (const s of spellLevel?.spells ?? []) {
            spellsField.createDiv({ cls: "field-view", text: s });
          }
        } else {
          const ta = spellsField.createEl("textarea");
          ta.rows = 3;
          ta.style.width = "100%";
          ta.value = (spellLevel?.spells ?? []).join("\n");
          ta.addEventListener("input", () => {
            const blocks2 = [...(this.monster.spellcasting ?? [])];
            const spells = { ...(blocks2[bIdx].spells ?? {}) };
            spells[level] = {
              ...spells[level],
              spells: ta.value.split("\n").map(s => s.trim()).filter(Boolean),
            };
            blocks2[bIdx] = { ...blocks2[bIdx], spells };
            this.update({ spellcasting: blocks2 });
          });
        }
      }
    });
  }

  private renderSpellRow(
    container: HTMLElement,
    label: string,
    spells: string[],
    readonly: boolean,
    onChange: (vals: string[]) => void,
  ): void {
    const row = container.createDiv({ cls: "bestiary-spell-level-row" });
    row.createDiv({ cls: "bestiary-spell-level-label", text: label });

    const right = row.createDiv();
    right.style.flex = "1";
    if (readonly) {
      for (const s of spells) {
        const div = right.createDiv({ cls: "field-view bestiary-entry-rendered" });
        renderEntry(div, s);
      }
    } else {
      const ta = right.createEl("textarea");
      ta.rows = 2;
      ta.style.width = "100%";
      ta.value = spells.join("\n");
      ta.addEventListener("input", () => {
        onChange(ta.value.split("\n").map(s => s.trim()).filter(Boolean));
      });
    }
  }
}
