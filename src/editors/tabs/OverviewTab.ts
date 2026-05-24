import type { Monster } from "../../types/monster";
import { TextField } from "../components/TextField";
import { SelectField } from "../components/SelectField";
import { ChipList } from "../components/ChipList";

// ── Size ──────────────────────────────────────────────────────────────────────

const SIZE_OPTIONS = [
  { value: "T", label: "Tiny" },
  { value: "S", label: "Small" },
  { value: "M", label: "Medium" },
  { value: "L", label: "Large" },
  { value: "H", label: "Huge" },
  { value: "G", label: "Gargantuan" },
];

const SIZE_LABEL: Record<string, string> = Object.fromEntries(
  SIZE_OPTIONS.map(o => [o.value, o.label]),
);

function sizeDisplay(codes: string[]): string {
  if (!codes.length) return "—";
  return codes.map(c => SIZE_LABEL[c] ?? c).join(" or ");
}

// ── Alignment ─────────────────────────────────────────────────────────────────

interface AlignmentOption {
  key: string;        // sorted codes joined — used as <select> value
  codes: string[];
  label: string;
}

const ALIGNMENT_OPTIONS: AlignmentOption[] = [
  { codes: ["L", "G"],       label: "Lawful Good" },
  { codes: ["N", "G"],       label: "Neutral Good" },
  { codes: ["C", "G"],       label: "Chaotic Good" },
  { codes: ["L", "N"],       label: "Lawful Neutral" },
  { codes: ["N"],            label: "True Neutral" },
  { codes: ["C", "N"],       label: "Chaotic Neutral" },
  { codes: ["L", "E"],       label: "Lawful Evil" },
  { codes: ["N", "E"],       label: "Neutral Evil" },
  { codes: ["C", "E"],       label: "Chaotic Evil" },
  { codes: ["U"],            label: "Unaligned" },
  { codes: ["A"],            label: "Any Alignment" },
  { codes: ["NX", "NY"],     label: "Neutral (any)" },
].map(o => ({ ...o, key: [...o.codes].sort().join(",") }));

function alignKey(codes: string[]): string {
  return [...codes].sort().join(",");
}

function alignDisplay(codes: string[]): string {
  if (!codes.length) return "—";
  const key = alignKey(codes);
  return ALIGNMENT_OPTIONS.find(o => o.key === key)?.label ?? codes.join(" / ");
}

// ── CR ───────────────────────────────────────────────────────────────────────

const CR_OPTIONS = [
  { value: "0", label: "0" },
  { value: "1/8", label: "1/8" },
  { value: "1/4", label: "1/4" },
  { value: "1/2", label: "1/2" },
  ...Array.from({ length: 30 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
];

// ─────────────────────────────────────────────────────────────────────────────

export class OverviewTab {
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

    // ── Name + Source ──
    const row1 = container.createDiv({ cls: "bestiary-row-2" });
    new TextField({
      container: row1,
      label: "Name",
      value: this.monster.name ?? "",
      readonly: this.readonly,
      onChange: v => this.update({ name: v }),
    });
    new TextField({
      container: row1,
      label: "Source",
      value: this.monster.source ?? "",
      readonly: this.readonly,
      onChange: v => this.update({ source: v }),
    });

    // ── Page ──
    const pageField = container.createDiv({ cls: "bestiary-field" });
    pageField.createEl("label", { text: "Page" });
    if (this.readonly) {
      pageField.createDiv({ cls: "field-view", text: this.monster.page !== undefined ? String(this.monster.page) : "—" });
    } else {
      const pageInput = pageField.createEl("input", {
        type: "number",
        value: this.monster.page !== undefined ? String(this.monster.page) : "",
        placeholder: "—",
      });
      pageInput.addEventListener("input", () => {
        const v = parseInt(pageInput.value);
        this.update({ page: isNaN(v) ? undefined : v });
      });
    }

    // ── Size (dropdown) ──
    const sizeValues = (this.monster.size ?? []) as string[];
    const currentSize = sizeValues[0] ?? "";   // primary size code

    if (this.readonly) {
      const sizeField = container.createDiv({ cls: "bestiary-field" });
      sizeField.createEl("label", { text: "Size" });
      sizeField.createDiv({ cls: "field-view", text: sizeDisplay(sizeValues) });
    } else {
      new SelectField({
        container,
        label: "Size",
        options: [{ value: "", label: "— unset —" }, ...SIZE_OPTIONS],
        value: currentSize,
        readonly: false,
        onChange: v => this.update({ size: v ? [v] as Monster["size"] : [] }),
      });
    }

    // ── Type ──
    const typeStr = typeof this.monster.type === "string"
      ? this.monster.type
      : this.monster.type?.type ?? "";

    new TextField({
      container,
      label: "Type",
      value: typeStr,
      placeholder: "e.g. humanoid, undead, beast",
      readonly: this.readonly,
      onChange: v => this.update({ type: v }),
    });

    // ── Alignment (dropdown) ──
    const alignValues = (this.monster.alignment ?? []) as string[];
    const currentAlignKey = alignKey(alignValues);

    if (this.readonly) {
      const alignField = container.createDiv({ cls: "bestiary-field" });
      alignField.createEl("label", { text: "Alignment" });
      alignField.createDiv({ cls: "field-view", text: alignDisplay(alignValues) });
    } else {
      new SelectField({
        container,
        label: "Alignment",
        options: [
          { value: "", label: "— unset —" },
          ...ALIGNMENT_OPTIONS.map(o => ({ value: o.key, label: o.label })),
        ],
        value: currentAlignKey,
        readonly: false,
        onChange: v => {
          const opt = ALIGNMENT_OPTIONS.find(o => o.key === v);
          this.update({ alignment: (opt ? opt.codes : []) as Monster["alignment"] });
        },
      });
    }

    // ── CR ──
    const crStr = typeof this.monster.cr === "string"
      ? this.monster.cr
      : this.monster.cr?.cr ?? "";

    new SelectField({
      container,
      label: "Challenge Rating (CR)",
      options: [{ value: "", label: "— unset —" }, ...CR_OPTIONS],
      value: crStr,
      readonly: this.readonly,
      onChange: v => this.update({ cr: v || undefined }),
    });

    // ── Environment ──
    new ChipList({
      container,
      label: "Environment",
      values: this.monster.environment ?? [],
      placeholder: "arctic, forest, underdark…",
      readonly: this.readonly,
      onChange: vals => this.update({ environment: vals }),
    });

    // ── Treasure ──
    new ChipList({
      container,
      label: "Treasure",
      values: this.monster.treasure ?? [],
      placeholder: "individual, hoard…",
      readonly: this.readonly,
      onChange: vals => this.update({ treasure: vals }),
    });
  }
}
