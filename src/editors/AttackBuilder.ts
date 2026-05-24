/**
 * Attack Builder modal — generates a complete 5etools attack string.
 */
import { App, Modal } from "obsidian";
import { getFocusedTextarea } from "../util/focusedTextarea";
import { insertTagAtCursor } from "../types/tags";

interface DamageEntry {
  dice: string;
  type: string;
}

export class AttackBuilderModal extends Modal {
  private attackType: string = "m";       // m | r | mr
  private hitBonus: number = 0;
  private reach: string = "5 ft.";
  private damages: DamageEntry[] = [{ dice: "1d6", type: "Piercing" }];
  private saveDC: number | undefined;
  private saveAbility: string = "DEX";
  private halfOnSave: boolean = false;
  private previewEl!: HTMLElement;

  constructor(app: App) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.addClass("bestiary-attack-builder");
    contentEl.createEl("h3", { text: "Attack Builder" });

    // Attack type
    const typeRow = contentEl.createDiv({ cls: "bestiary-field" });
    typeRow.createEl("label", { text: "Attack Type" });
    const typeSelect = typeRow.createEl("select");
    for (const [val, lbl] of [["m","Melee"],["r","Ranged"],["mr","Melee or Ranged"]]) {
      typeSelect.createEl("option", { value: val, text: lbl });
    }
    typeSelect.value = this.attackType;
    typeSelect.addEventListener("change", () => {
      this.attackType = typeSelect.value;
      this.updatePreview();
    });

    // Hit bonus
    const hitRow = contentEl.createDiv({ cls: "bestiary-field" });
    hitRow.createEl("label", { text: "Hit Bonus" });
    const hitInput = hitRow.createEl("input", { type: "number", value: "0" });
    hitInput.addEventListener("input", () => {
      this.hitBonus = parseInt(hitInput.value) || 0;
      this.updatePreview();
    });

    // Reach/Range
    const reachRow = contentEl.createDiv({ cls: "bestiary-field" });
    reachRow.createEl("label", { text: "Reach / Range" });
    const reachInput = reachRow.createEl("input", { type: "text", value: this.reach });
    reachInput.placeholder = "e.g. 5 ft. or 60/120 ft.";
    reachInput.addEventListener("input", () => {
      this.reach = reachInput.value;
      this.updatePreview();
    });

    // Damage rows
    contentEl.createDiv({ cls: "bestiary-section-header", text: "Damage" });
    const damageRows = contentEl.createDiv({ cls: "damage-rows" });
    this.renderDamageRows(damageRows);

    const addDmgBtn = contentEl.createEl("button", { cls: "bestiary-add-btn", text: "+ Add damage" });
    addDmgBtn.addEventListener("click", () => {
      this.damages.push({ dice: "1d6", type: "Bludgeoning" });
      this.renderDamageRows(damageRows);
      this.updatePreview();
    });

    // Save DC (optional)
    contentEl.createDiv({ cls: "bestiary-section-header", text: "Save (optional)" });
    const saveRow = contentEl.createDiv({ cls: "bestiary-row-2" });

    const dcField = saveRow.createDiv({ cls: "bestiary-field" });
    dcField.createEl("label", { text: "DC" });
    const dcInput = dcField.createEl("input", { type: "number", placeholder: "—" });
    dcInput.addEventListener("input", () => {
      const v = parseInt(dcInput.value);
      this.saveDC = isNaN(v) ? undefined : v;
      this.updatePreview();
    });

    const abilityField = saveRow.createDiv({ cls: "bestiary-field" });
    abilityField.createEl("label", { text: "Ability" });
    const abilitySelect = abilityField.createEl("select");
    for (const ab of ["STR","DEX","CON","INT","WIS","CHA"]) {
      abilitySelect.createEl("option", { value: ab, text: ab });
    }
    abilitySelect.value = this.saveAbility;
    abilitySelect.addEventListener("change", () => {
      this.saveAbility = abilitySelect.value;
      this.updatePreview();
    });

    const halfRow = contentEl.createDiv({ cls: "bestiary-field" });
    const halfLabel = halfRow.createEl("label");
    const halfCheck = halfLabel.createEl("input", { type: "checkbox" });
    halfLabel.appendText(" Half damage on successful save");
    halfCheck.addEventListener("change", () => {
      this.halfOnSave = halfCheck.checked;
      this.updatePreview();
    });

    // Preview
    contentEl.createDiv({ cls: "bestiary-section-header", text: "Preview" });
    this.previewEl = contentEl.createDiv({ cls: "preview-box" });
    this.updatePreview();

    // Actions
    const actions = contentEl.createDiv({ cls: "modal-actions" });
    const cancelBtn = actions.createEl("button", { text: "Cancel" });
    cancelBtn.addEventListener("click", () => this.close());

    const insertBtn = actions.createEl("button", { text: "Insert", cls: "mod-cta" });
    insertBtn.addEventListener("click", () => {
      const ta = getFocusedTextarea();
      if (ta) {
        insertTagAtCursor(ta, this.buildString());
      }
      this.close();
    });
  }

  private renderDamageRows(container: HTMLElement): void {
    container.empty();
    this.damages.forEach((dmg, idx) => {
      const row = container.createDiv({ cls: "damage-row" });

      const diceInput = row.createEl("input", { type: "text", value: dmg.dice, placeholder: "2d6" });
      diceInput.addEventListener("input", () => {
        this.damages[idx].dice = diceInput.value;
        this.updatePreview();
      });

      const typeInput = row.createEl("input", { type: "text", value: dmg.type, placeholder: "Slashing" });
      typeInput.addEventListener("input", () => {
        this.damages[idx].type = typeInput.value;
        this.updatePreview();
      });

      if (this.damages.length > 1) {
        const delBtn = row.createEl("button", { cls: "bestiary-entry-delete-btn", text: "✕" });
        delBtn.addEventListener("click", () => {
          this.damages.splice(idx, 1);
          this.renderDamageRows(container);
          this.updatePreview();
        });
      }
    });
  }

  private buildString(): string {
    const atkTag = this.attackType === "mr" ? "{@atkr m,r}" : `{@atk ${this.attackType}}`;
    const sign = this.hitBonus >= 0 ? `+${this.hitBonus}` : String(this.hitBonus);
    const reachLabel = this.attackType === "m" ? `reach ${this.reach}` : `range ${this.reach}`;

    let damageStr = "";
    for (let i = 0; i < this.damages.length; i++) {
      const d = this.damages[i];
      if (i === 0) {
        // First damage includes {@h}
        damageStr = `{@h}${this.calcAvg(d.dice)} ({@damage ${d.dice}}) ${d.type} damage`;
      } else {
        damageStr += ` plus ${this.calcAvg(d.dice)} ({@damage ${d.dice}}) ${d.type} damage`;
      }
    }

    let result = `${atkTag} {@hit ${sign}}, ${reachLabel}. ${damageStr}.`;

    if (this.saveDC !== undefined) {
      result += ` The target must make a DC ${this.saveDC} {@dc ${this.saveDC}} ${this.saveAbility} saving throw`;
      if (this.halfOnSave) {
        result += ` or take half damage on a success`;
      }
      result += `.`;
    }

    return result;
  }

  private calcAvg(dice: string): number {
    const m = dice.match(/^(\d+)d(\d+)(?:\s*([+-]\s*\d+))?$/);
    if (!m) return 0;
    const count = parseInt(m[1]);
    const sides = parseInt(m[2]);
    const bonus = m[3] ? parseInt(m[3].replace(/\s/g, "")) : 0;
    return Math.floor(count * (sides + 1) / 2) + bonus;
  }

  private updatePreview(): void {
    if (this.previewEl) {
      this.previewEl.setText(this.buildString());
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
