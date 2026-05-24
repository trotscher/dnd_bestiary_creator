import { App, FuzzySuggestModal } from "obsidian";
import type { FuzzyMatch, TFolder } from "obsidian";

/**
 * Folder picker modal — fuzzy-searches vault folders and returns the chosen path.
 * Always includes the plugin's own Bestiary folder as the first (pinned) suggestion.
 */
export class FolderPickerModal extends FuzzySuggestModal<string> {
  private onChoose: (path: string) => void;
  private pinned: string[];

  constructor(app: App, onChoose: (path: string) => void, pinned: string[] = []) {
    super(app);
    this.onChoose = onChoose;
    this.pinned = pinned;
    this.setPlaceholder("Type to search vault folders…");
  }

  getItems(): string[] {
    const vaultFolders = this.app.vault
      .getAllFolders()
      .map((f: TFolder) => f.path)
      .filter((p: string) => !this.pinned.includes(p));

    return [...this.pinned, ...vaultFolders];
  }

  getItemText(path: string): string {
    return path;
  }

  renderSuggestion(match: FuzzyMatch<string>, el: HTMLElement): void {
    el.createDiv({ text: match.item });
    if (this.pinned.includes(match.item)) {
      el.createDiv({
        cls: "suggestion-note",
        text: "recommended — inside plugin folder",
      });
    }
  }

  onChooseItem(path: string): void {
    this.onChoose(path);
  }
}
