/**
 * Render a 5etools entry string (which may contain {@tag} markup) into an
 * HTMLElement, replacing tags with styled <span> elements.
 */
import { parseTags } from "./tags";

/**
 * Appends the rendered content of `text` (including {@tag} markup) into
 * `container`. Plain text is appended as text nodes; tags become <span>s.
 */
export function renderEntry(container: HTMLElement, text: string): void {
  const tags = parseTags(text);
  let lastEnd = 0;

  for (const tag of tags) {
    // Plain text before this tag
    if (tag.start > lastEnd) {
      container.appendChild(document.createTextNode(text.substring(lastEnd, tag.start)));
    }

    const { html, cls } = formatTag(tag.tag, tag.args);
    if (html !== null) {
      const span = document.createElement("span");
      span.className = `bestiary-tag bestiary-tag-${tag.tag}${cls ? " " + cls : ""}`;
      span.innerHTML = html;
      container.appendChild(span);
    }
    // If html is null (e.g. {@h}), we skip (emit nothing)

    lastEnd = tag.end;
  }

  // Remaining text after the last tag
  if (lastEnd < text.length) {
    container.appendChild(document.createTextNode(text.substring(lastEnd)));
  }
}

/** Returns the HTML content and optional extra CSS class for a tag. */
function formatTag(tag: string, args: string): { html: string | null; cls: string } {
  const firstSeg = args.split("|")[0].trim();

  switch (tag) {
    case "h":
      return { html: null, cls: "" };          // pure marker, render nothing
    case "damage":
      return { html: escHtml(firstSeg), cls: "is-damage" };
    case "hit":
      return { html: escHtml(firstSeg), cls: "is-hit" };
    case "dc":
      return { html: `DC ${escHtml(firstSeg)}`, cls: "is-dc" };
    case "atk":
    case "atkr":
      return { html: escHtml(firstSeg), cls: "is-atk" };
    case "recharge":
      return { html: `(Recharge ${escHtml(firstSeg)})`, cls: "is-recharge" };
    case "i":
      return { html: `<em>${escHtml(firstSeg)}</em>`, cls: "" };
    case "b":
      return { html: `<strong>${escHtml(firstSeg)}</strong>`, cls: "" };
    case "spell":
    case "condition":
    case "creature":
    case "item":
    case "variantrule":
    case "skill":
    case "action":
    case "sense":
      return { html: escHtml(firstSeg), cls: `is-${tag}` };
    default:
      // Unknown tag — graceful fallback: show first segment
      return { html: escHtml(firstSeg), cls: "" };
  }
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
