/**
 * Tag toolbar — a row of buttons that insert {@tag} markup
 * into the last-focused textarea.
 */
import { TAG_DEFINITIONS, insertTagAtCursor } from "../types/tags";
import { getFocusedTextarea } from "../util/focusedTextarea";

export function createTagToolbar(container: HTMLElement): HTMLElement {
  const toolbar = container.createDiv({ cls: "bestiary-tag-toolbar" });

  for (const def of TAG_DEFINITIONS) {
    const btn = toolbar.createEl("button", { text: def.label, title: def.description });
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const ta = getFocusedTextarea();
      if (ta) {
        insertTagAtCursor(ta, def.template);
      }
    });
  }

  return toolbar;
}
