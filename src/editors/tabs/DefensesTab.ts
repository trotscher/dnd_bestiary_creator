import type { Monster } from "../../types/monster";
import { ConditionList } from "../components/ConditionList";
import { ChipList } from "../components/ChipList";

export class DefensesTab {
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

    // ── AC ──
    container.createDiv({ cls: "bestiary-section-header", text: "Armor Class" });
    const acField = container.createDiv({ cls: "bestiary-field" });
    acField.createEl("label", { text: this.readonly ? "AC" : "AC (number or JSON array)" });
    const acRaw = typeof this.monster.ac === "number"
      ? String(this.monster.ac)
      : this.monster.ac !== undefined ? JSON.stringify(this.monster.ac) : "";

    if (this.readonly) {
      acField.createDiv({ cls: "field-view", text: formatAcDisplay(this.monster.ac) });
    } else {
      const acInput = acField.createEl("input", { type: "text", value: acRaw, placeholder: 'e.g. 15 or [{"ac":15,"from":["plate armor"]}]' });
      acInput.addEventListener("change", () => {
        const raw = acInput.value.trim();
        if (raw === "") { this.update({ ac: undefined }); return; }
        const num = Number(raw);
        if (!isNaN(num)) {
          this.update({ ac: num });
        } else {
          try { this.update({ ac: JSON.parse(raw) }); } catch { /* leave as-is */ }
        }
      });
    }

    // ── HP ──
    container.createDiv({ cls: "bestiary-section-header", text: "Hit Points" });
    const hpRow = container.createDiv({ cls: "bestiary-row-2" });

    const hpAvgField = hpRow.createDiv({ cls: "bestiary-field" });
    hpAvgField.createEl("label", { text: "Average HP" });
    if (this.readonly) {
      hpAvgField.createDiv({ cls: "field-view", text: this.monster.hp?.average !== undefined ? String(this.monster.hp.average) : "—" });
    } else {
      const avgInput = hpAvgField.createEl("input", { type: "number", value: this.monster.hp?.average !== undefined ? String(this.monster.hp.average) : "" });
      avgInput.addEventListener("input", () => {
        const v = parseInt(avgInput.value);
        this.update({ hp: { ...this.monster.hp, average: isNaN(v) ? 0 : v, formula: this.monster.hp?.formula ?? "" } });
      });
    }

    const hpFormField = hpRow.createDiv({ cls: "bestiary-field" });
    hpFormField.createEl("label", { text: "Formula" });
    if (this.readonly) {
      hpFormField.createDiv({ cls: "field-view", text: this.monster.hp?.formula || "—" });
    } else {
      const formInput = hpFormField.createEl("input", { type: "text", value: this.monster.hp?.formula ?? "", placeholder: "e.g. 5d8 + 10" });
      formInput.addEventListener("input", () => {
        this.update({ hp: { ...this.monster.hp, formula: formInput.value, average: this.monster.hp?.average ?? 0 } });
      });
    }

    // ── Speed ──
    container.createDiv({ cls: "bestiary-section-header", text: "Speed" });
    const speedKeys: Array<keyof NonNullable<Monster["speed"]>> = ["walk", "fly", "swim", "burrow", "climb"];
    const speedGrid = container.createDiv({ cls: "bestiary-row-3" });

    for (const key of speedKeys) {
      const field = speedGrid.createDiv({ cls: "bestiary-field" });
      field.createEl("label", { text: key.charAt(0).toUpperCase() + key.slice(1) });
      const spd = this.monster.speed?.[key];
      const spdNum = typeof spd === "number" ? spd : (spd as { number: number } | undefined)?.number;
      const displayVal = spdNum !== undefined ? String(spdNum) : "";

      if (this.readonly) {
        field.createDiv({ cls: "field-view", text: displayVal || "—" });
      } else {
        const inp = field.createEl("input", { type: "number", value: displayVal, placeholder: "0" });
        inp.addEventListener("input", () => {
          const v = parseInt(inp.value);
          const newSpeed = { ...(this.monster.speed ?? {}) };
          if (isNaN(v) || inp.value === "") {
            delete newSpeed[key];
          } else {
            (newSpeed as Record<string, unknown>)[key] = v;
          }
          this.update({ speed: newSpeed });
        });
      }
    }

    // Can Hover (boolean)
    const hoverField = speedGrid.createDiv({ cls: "bestiary-field" });
    hoverField.createEl("label", { text: "Can Hover" });
    if (this.readonly) {
      hoverField.createDiv({ cls: "field-view", text: this.monster.speed?.canHover ? "Yes" : "No" });
    } else {
      const hoverLabel = hoverField.createEl("label");
      const hoverCheck = hoverLabel.createEl("input", { type: "checkbox" });
      if (this.monster.speed?.canHover) hoverCheck.checked = true;
      hoverLabel.appendText(" Hover");
      hoverCheck.addEventListener("change", () => {
        this.update({ speed: { ...(this.monster.speed ?? {}), canHover: hoverCheck.checked || undefined } });
      });
    }

    // ── Damage Interactions ──
    container.createDiv({ cls: "bestiary-section-header", text: "Damage Interactions" });

    new ConditionList({
      container,
      label: "Immunities",
      values: (this.monster.immune ?? []) as Array<string | Record<string, unknown>>,
      readonly: this.readonly,
      onChange: vals => this.update({ immune: vals as Monster["immune"] }),
    });

    new ConditionList({
      container,
      label: "Resistances",
      values: (this.monster.resist ?? []) as Array<string | Record<string, unknown>>,
      readonly: this.readonly,
      onChange: vals => this.update({ resist: vals as Monster["resist"] }),
    });

    new ConditionList({
      container,
      label: "Vulnerabilities",
      values: (this.monster.vulnerable ?? []) as Array<string | Record<string, unknown>>,
      readonly: this.readonly,
      onChange: vals => this.update({ vulnerable: vals as Monster["vulnerable"] }),
    });

    new ConditionList({
      container,
      label: "Condition Immunities",
      values: (this.monster.conditionImmune ?? []) as Array<string | Record<string, unknown>>,
      readonly: this.readonly,
      onChange: vals => this.update({ conditionImmune: vals as Monster["conditionImmune"] }),
    });
  }
}

/** Format an AC value (number or array of AC objects) for human-readable display. */
function formatAcDisplay(ac: Monster["ac"]): string {
  if (ac === undefined) return "—";
  if (typeof ac === "number") return String(ac);
  if (Array.isArray(ac)) {
    return (ac as Array<{ ac?: number; from?: string[]; condition?: string; note?: string }>)
      .map(entry => {
        const parts: string[] = [String(entry.ac ?? "?")];
        if (entry.from?.length) parts.push(`(${entry.from.join(", ")})`);
        if (entry.condition) parts.push(`[${entry.condition}]`);
        if (entry.note) parts.push(`— ${entry.note}`);
        return parts.join(" ");
      })
      .join(", ");
  }
  return String(ac);
}
