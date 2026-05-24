import { App, PluginSettingTab, Setting } from "obsidian";
import type { BestiaryPlugin } from "./main";
import { FolderPickerModal } from "./modals/FolderPickerModal";

export interface BestiarySettings {
  bestiaryFolder: string;
  defaultSource: string;
  imageFolder: string;
}

const PLUGIN_ID = "dnd-bestiary-creator";

export const DEFAULT_SETTINGS: BestiarySettings = {
  bestiaryFolder: `.obsidian/plugins/${PLUGIN_ID}/Bestiary`,
  defaultSource: "HB",
  imageFolder: `.obsidian/plugins/${PLUGIN_ID}/Bestiary/img`,
};

export class BestiarySettingTab extends PluginSettingTab {
  plugin: BestiaryPlugin;

  constructor(app: App, plugin: BestiaryPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "D&D Bestiary Creator" });

    // ── Bestiary folder ──
    this.addFolderSetting({
      name: "Bestiary folder",
      desc: "Where bestiary JSON files are stored. Defaults to inside the plugin folder so files travel with the plugin.",
      get: () => this.plugin.settings.bestiaryFolder,
      set: async (value) => {
        this.plugin.settings.bestiaryFolder = value;
        await this.plugin.saveSettings();
        await this.plugin.reloadStore();
      },
    });

    // ── Image folder ──
    this.addFolderSetting({
      name: "Image folder",
      desc: "Where fluff images are stored.",
      get: () => this.plugin.settings.imageFolder,
      set: async (value) => {
        this.plugin.settings.imageFolder = value;
        await this.plugin.saveSettings();
      },
    });

    // ── Default source ──
    new Setting(containerEl)
      .setName("Default source code")
      .setDesc(
        "Short code stamped on new monsters (e.g. HB for Homebrew). " +
        "Used as the source field in 5etools JSON.",
      )
      .addText(text =>
        text
          .setPlaceholder("HB")
          .setValue(this.plugin.settings.defaultSource)
          .onChange(async (value) => {
            this.plugin.settings.defaultSource = (value || "HB").toUpperCase();
            await this.plugin.saveSettings();
          }),
      );
  }

  private addFolderSetting(opts: {
    name: string;
    desc: string;
    get: () => string;
    set: (value: string) => Promise<void>;
  }): void {
    // Keep a reference so the Browse button can push back into the text field
    let textInput: HTMLInputElement;

    const setting = new Setting(this.containerEl)
      .setName(opts.name)
      .setDesc(opts.desc)
      .addText(text => {
        text.setValue(opts.get());
        textInput = text.inputEl;
        text.onChange(async (value) => {
          await opts.set(value);
        });
      })
      .addButton(btn => {
        btn
          .setIcon("folder-open")
          .setTooltip("Browse vault folders")
          .onClick(() => {
            new FolderPickerModal(
              this.app,
              (chosen) => {
                textInput.value = chosen;
                // Trigger the onChange handler
                textInput.dispatchEvent(new Event("input", { bubbles: true }));
                opts.set(chosen);
              },
              [DEFAULT_SETTINGS.bestiaryFolder, DEFAULT_SETTINGS.imageFolder],
            ).open();
          });
      });

    // Style the text input to fill available space
    setting.controlEl.querySelector("input")?.setAttribute("style", "flex:1; min-width: 260px;");
  }
}
