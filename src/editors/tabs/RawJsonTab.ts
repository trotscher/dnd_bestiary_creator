import type { Monster } from "../../types/monster";
import type { MonsterFluff } from "../../types/fluff";

export class RawJsonTab {
  constructor(container: HTMLElement, monster: Monster, fluff?: MonsterFluff) {
    container.addClass("bestiary-raw-json-tab");

    const copyBtn = container.createEl("button", { text: "📋 Copy monster JSON", cls: "copy-btn" });
    copyBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(JSON.stringify(monster, null, 2));
      copyBtn.setText("✓ Copied!");
      setTimeout(() => copyBtn.setText("📋 Copy monster JSON"), 2000);
    });

    container.createEl("pre", { text: JSON.stringify(monster, null, 2) });

    if (fluff) {
      container.createDiv({ cls: "bestiary-section-header", text: "Fluff JSON" });

      const copyFluffBtn = container.createEl("button", { text: "📋 Copy fluff JSON", cls: "copy-btn" });
      copyFluffBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(JSON.stringify(fluff, null, 2));
        copyFluffBtn.setText("✓ Copied!");
        setTimeout(() => copyFluffBtn.setText("📋 Copy fluff JSON"), 2000);
      });

      container.createEl("pre", { text: JSON.stringify(fluff, null, 2) });
    }
  }
}
