import type { Monster } from "../../types/monster";
import { EntryListEditor } from "../components/EntryListEditor";
import { createTagToolbar } from "../TagToolbar";
import { App } from "obsidian";
import { AttackBuilderModal } from "../AttackBuilder";

export class ActionsTab {
  private monster: Monster;
  private readonly: boolean;
  private onChange: (m: Monster) => void;
  private app: App;

  constructor(container: HTMLElement, monster: Monster, readonly: boolean, onChange: (m: Monster) => void, app: App) {
    this.monster = monster;
    this.readonly = readonly;
    this.onChange = onChange;
    this.app = app;
    this.render(container);
  }

  private update(patch: Partial<Monster>): void {
    Object.assign(this.monster, patch);
    this.onChange(this.monster);
  }

  private render(container: HTMLElement): void {
    container.empty();

    if (!this.readonly) {
      // Tag toolbar + Attack Builder button
      const toolbarRow = container.createDiv({ cls: "bestiary-field" });
      toolbarRow.createEl("label", { text: "Tag Toolbar (inserts into focused text area)" });
      const tbContainer = toolbarRow.createDiv();
      createTagToolbar(tbContainer);

      const attackBtn = toolbarRow.createEl("button", {
        text: "⚔ Attack Builder",
        cls: "mod-cta",
      });
      attackBtn.style.marginTop = "6px";
      attackBtn.addEventListener("click", () => {
        new AttackBuilderModal(this.app).open();
      });
    }

    new EntryListEditor({
      container,
      label: "Traits",
      values: this.monster.trait ?? [],
      readonly: this.readonly,
      onChange: vals => this.update({ trait: vals }),
    });

    new EntryListEditor({
      container,
      label: "Actions",
      values: this.monster.action ?? [],
      readonly: this.readonly,
      onChange: vals => this.update({ action: vals }),
    });

    new EntryListEditor({
      container,
      label: "Bonus Actions",
      values: this.monster.bonus ?? [],
      readonly: this.readonly,
      onChange: vals => this.update({ bonus: vals }),
    });

    new EntryListEditor({
      container,
      label: "Reactions",
      values: this.monster.reaction ?? [],
      readonly: this.readonly,
      onChange: vals => this.update({ reaction: vals }),
    });
  }
}
