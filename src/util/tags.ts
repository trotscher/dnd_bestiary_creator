/** Utilities for parsing and manipulating {@tag} markup in entry strings. */

const TAG_PATTERN = /\{@(\w+)([^}]*)}/g;

export interface ParsedTag {
  full: string;
  tag: string;
  args: string;
  start: number;
  end: number;
}

/** Extract all {@tag} occurrences from a string with their positions. */
export function parseTags(text: string): ParsedTag[] {
  const results: ParsedTag[] = [];
  let match: RegExpExecArray | null;
  TAG_PATTERN.lastIndex = 0;
  while ((match = TAG_PATTERN.exec(text)) !== null) {
    results.push({
      full: match[0],
      tag: match[1],
      args: match[2].trim(),
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  return results;
}

/** Strip all {@tag} markup from a string, leaving plain text. */
export function stripTags(text: string): string {
  return text.replace(TAG_PATTERN, (_full, _tag, args) => args.split("|")[0].trim());
}

/** Return true if the text appears to be a complete attack line with the required tags. */
export function isCompleteAttackLine(text: string): boolean {
  const hasAtk = /\{@atk[r]?\s/.test(text);
  const hasHit = /\{@hit\s/.test(text);
  const hasH = /\{@h\}/.test(text);
  const hasDamage = /\{@damage\s/.test(text);
  return hasAtk && hasHit && hasH && hasDamage;
}
