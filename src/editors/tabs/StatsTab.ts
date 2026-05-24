import type { Monster } from "../../types/monster";

const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"] as const;
type AbilityKey = typeof ABILITIES[number];

function abilityMod(score: number): string {
  const mod = Math.floor((score - 10) / 2);
  return mod >= 0 ? `+${mod}` : String(mod);
}

export class StatsTab {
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

    // ── Ability Scores ──
    container.createDiv({ cls: "bestiary-section-header", text: "Ability Scores" });
    const grid = container.createDiv({ cls: "bestiary-ability-grid" });

    const modEls: Record<string, HTMLElement> = {};

    for (const ab of ABILITIES) {
      const cell = grid.createDiv({ cls: "bestiary-ability-cell" });
      cell.createEl("label", { text: ab.toUpperCase() });

      const score = this.monster[ab] as number | undefined;

      if (this.readonly) {
        cell.createDiv({ cls: "field-view", text: score !== undefined ? String(score) : "—" });
        if (score !== undefined) {
          cell.createDiv({ cls: "ability-mod", text: `(${abilityMod(score)})` });
        }
      } else {
        const inp = cell.createEl("input", {
          type: "number",
          value: score !== undefined ? String(score) : "",
          placeholder: "10",
        });
        inp.min = "1";
        inp.max = "30";
        const modEl = cell.createDiv({ cls: "ability-mod", text: score !== undefined ? `(${abilityMod(score)})` : "" });
        modEls[ab] = modEl;
        inp.addEventListener("input", () => {
          const v = parseInt(inp.value);
          if (!isNaN(v)) {
            modEl.setText(`(${abilityMod(v)})`);
            this.update({ [ab]: v } as Partial<Monster>);
          }
        });
      }
    }

    // ── Saving Throws ──
    container.createDiv({ cls: "bestiary-section-header", text: "Saving Throw Proficiencies" });
    const savesGrid = container.createDiv({ cls: "bestiary-row-3" });

    for (const ab of ABILITIES) {
      const field = savesGrid.createDiv({ cls: "bestiary-field" });
      field.createEl("label", { text: ab.toUpperCase() + " Save" });
      const saveVal = this.monster.save?.[ab] ?? "";

      if (this.readonly) {
        field.createDiv({ cls: "field-view", text: saveVal || "—" });
      } else {
        const inp = field.createEl("input", { type: "text", value: saveVal, placeholder: "+0" });
        inp.addEventListener("input", () => {
          const saves = { ...(this.monster.save ?? {}) };
          if (inp.value.trim()) saves[ab] = inp.value.trim();
          else delete saves[ab];
          this.update({ save: Object.keys(saves).length ? saves : undefined });
        });
      }
    }

    // ── Skills ──
    container.createDiv({ cls: "bestiary-section-header", text: "Skills" });
    const skillsField = container.createDiv({ cls: "bestiary-field" });
    skillsField.createEl("label", { text: this.readonly ? "Skills" : "Skills (JSON object, e.g. {\"Perception\": \"+6\"})" });
    const skillsRaw = this.monster.skill ? JSON.stringify(this.monster.skill) : "";

    if (this.readonly) {
      const skillDisplay = this.monster.skill
        ? Object.entries(this.monster.skill).map(([k, v]) => `${k} ${v}`).join(", ")
        : "";
      skillsField.createDiv({ cls: "field-view", text: skillDisplay || "—" });
    } else {
      const skillsInput = skillsField.createEl("input", {
        type: "text",
        value: skillsRaw,
        placeholder: '{"Perception":"+6","Stealth":"+4"}',
      });
      skillsInput.addEventListener("change", () => {
        try {
          this.update({ skill: JSON.parse(skillsInput.value) });
        } catch { /* ignore */ }
      });
    }

    // ── Senses ──
    container.createDiv({ cls: "bestiary-section-header", text: "Senses & Passive" });
    const sensesRow = container.createDiv({ cls: "bestiary-row-2" });

    const sensesField = sensesField2(sensesRow);
    const senses = (this.monster.senses ?? []).join(", ");

    if (this.readonly) {
      sensesField.createDiv({ cls: "field-view", text: senses || "—" });
    } else {
      const sensesInput = sensesField.createEl("input", {
        type: "text",
        value: senses,
        placeholder: "darkvision 60 ft., tremorsense 30 ft.",
      });
      sensesInput.addEventListener("input", () => {
        const vals = sensesInput.value.split(",").map(s => s.trim()).filter(Boolean);
        this.update({ senses: vals });
      });
    }

    const passiveField = sensesRow.createDiv({ cls: "bestiary-field" });
    passiveField.createEl("label", { text: "Passive Perception" });
    if (this.readonly) {
      passiveField.createDiv({ cls: "field-view", text: this.monster.passive !== undefined ? String(this.monster.passive) : "—" });
    } else {
      const passiveInput = passiveField.createEl("input", {
        type: "number",
        value: this.monster.passive !== undefined ? String(this.monster.passive) : "",
        placeholder: "10",
      });
      passiveInput.addEventListener("input", () => {
        const v = parseInt(passiveInput.value);
        this.update({ passive: isNaN(v) ? undefined : v });
      });
    }

    // ── Languages ──
    container.createDiv({ cls: "bestiary-section-header", text: "Languages" });
    const langField = container.createDiv({ cls: "bestiary-field" });
    langField.createEl("label", { text: "Languages" });
    if (this.readonly) {
      langField.createDiv({ cls: "field-view", text: this.monster.languages || "—" });
    } else {
      const langInput = langField.createEl("input", {
        type: "text",
        value: this.monster.languages ?? "",
        placeholder: "Common, Elvish, telepathy 60 ft.",
      });
      langInput.addEventListener("input", () => {
        this.update({ languages: langInput.value || undefined });
      });
    }
  }
}

function sensesField2(container: HTMLElement): HTMLElement {
  const field = container.createDiv({ cls: "bestiary-field" });
  field.createEl("label", { text: "Senses" });
  return field;
}
