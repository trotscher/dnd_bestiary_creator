/** 5etools {@tag} definitions and insert helpers */

export interface TagDefinition {
  tag: string;
  label: string;
  template: string;      // The string to insert; {|} marks cursor position
  description: string;
}

export const TAG_DEFINITIONS: TagDefinition[] = [
  {
    tag: "atk",
    label: "{@atk m}",
    template: "{@atk m}",
    description: "Melee Attack action tag",
  },
  {
    tag: "atkr",
    label: "{@atkr m}",
    template: "{@atkr m}",
    description: "Melee or Ranged Attack (combined)",
  },
  {
    tag: "atk-r",
    label: "{@atk r}",
    template: "{@atk r}",
    description: "Ranged Attack action tag",
  },
  {
    tag: "hit",
    label: "{@hit}",
    template: "{@hit {|}}",
    description: "Attack hit bonus",
  },
  {
    tag: "h",
    label: "{@h}",
    template: "{@h}",
    description: "Hit punctuation marker",
  },
  {
    tag: "damage",
    label: "{@damage}",
    template: "{@damage {|}}",
    description: "Damage dice expression",
  },
  {
    tag: "dc",
    label: "{@dc}",
    template: "{@dc {|}}",
    description: "Save DC",
  },
  {
    tag: "spell",
    label: "{@spell}",
    template: "{@spell {|}|XPHB}",
    description: "Spell reference",
  },
  {
    tag: "condition",
    label: "{@condition}",
    template: "{@condition {|}}",
    description: "Condition reference",
  },
  {
    tag: "creature",
    label: "{@creature}",
    template: "{@creature {|}|XMM}",
    description: "Creature reference",
  },
  {
    tag: "item",
    label: "{@item}",
    template: "{@item {|}|XDMG}",
    description: "Item reference",
  },
  {
    tag: "variantrule",
    label: "{@variantrule}",
    template: "{@variantrule {|}|XPHB}",
    description: "Variant rule reference",
  },
  {
    tag: "recharge",
    label: "{@recharge}",
    template: "{@recharge {|}}",
    description: "Recharge (e.g. 5 = recharges on 5-6)",
  },
  {
    tag: "i",
    label: "{@i}",
    template: "{@i {|}}",
    description: "Italic text",
  },
  {
    tag: "b",
    label: "{@b}",
    template: "{@b {|}}",
    description: "Bold text",
  },
];

/**
 * Insert a tag template into a textarea at the current cursor position.
 * The {|} in the template marks where the cursor should land after insertion.
 */
export function insertTagAtCursor(textarea: HTMLTextAreaElement, template: string): void {
  const cursorPos = textarea.selectionStart ?? textarea.value.length;
  const before = textarea.value.substring(0, cursorPos);
  const after = textarea.value.substring(textarea.selectionEnd ?? cursorPos);

  const hasCursorMark = template.includes("{|}");
  const cleanTemplate = template.replace("{|}", "");
  const newValue = before + cleanTemplate + after;
  textarea.value = newValue;

  const newCursorPos = hasCursorMark
    ? cursorPos + template.indexOf("{|}")
    : cursorPos + cleanTemplate.length;

  textarea.focus();
  textarea.setSelectionRange(newCursorPos, newCursorPos);

  // Dispatch input event so any listeners update
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}
