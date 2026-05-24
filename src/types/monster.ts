/** 5etools-compatible Monster type definitions */

export type SizeCode = "T" | "S" | "M" | "L" | "H" | "G";

export type AlignmentCode =
  | "L" | "N" | "C"   // Law axis
  | "G" | "U" | "E"   // Good axis
  | "A"               // Any
  | "NX" | "NY";      // Neutral (axis-neutral shorthand)

export interface MonsterType {
  type: string;
  tags?: string[];
  swarmSize?: SizeCode;
}

export interface ACEntry {
  ac: number;
  from?: string[];
  condition?: string;
}

export interface HP {
  average: number;
  formula: string;
  special?: string;
}

export interface Speed {
  walk?: number | { number: number; condition: string };
  fly?: number | { number: number; condition?: string };
  swim?: number;
  burrow?: number;
  climb?: number;
  canHover?: boolean;
}

export interface SkillMap {
  [skill: string]: string; // e.g. "Perception": "+6"
}

export interface SaveMap {
  [ability: string]: string; // e.g. "str": "+5"
}

export interface DamageImmunity {
  immune: string[];
  note?: string;
  cond?: boolean;
}

export interface ConditionImmunity {
  conditionImmune: string[];
  note?: string;
  cond?: boolean;
}

export interface SpellcastingEntry {
  name: string;
  type?: "spellcastingStatblock";
  headerEntries?: string[];
  footerEntries?: string[];
  ability?: string;
  displayAs?: "action" | "trait";
  will?: string[];
  daily?: { [key: string]: string[] }; // "1", "1e", "2", "2e", "3", "3e"
  weekly?: { [key: string]: string[] };
  monthly?: { [key: string]: string[] };
  spells?: {
    [level: string]: {
      spells: string[];
      slots?: number;
      lower?: number;
    };
  };
  rest?: { [key: string]: string[] };
  ritual?: string[];
}

export interface EntryBlock {
  name: string;
  entries: string[];
}

export interface LegendaryGroup {
  name: string;
  source: string;
}

export interface CopyModEntry {
  mode: string;
  [key: string]: unknown;
}

export interface CopyBlock {
  name: string;
  source: string;
  pantheon?: string;
  shortName?: string;
  _mod?: { [key: string]: unknown };
  _preserve?: { [key: string]: boolean };
  _root?: boolean;
}

export interface Monster {
  name: string;
  source: string;
  page?: number;
  otherSources?: Array<{ source: string; page?: number }>;
  size?: SizeCode[];
  type?: string | MonsterType;
  alignment?: AlignmentCode[];
  ac?: number | ACEntry[];
  hp?: HP;
  speed?: Speed;
  str?: number;
  dex?: number;
  con?: number;
  int?: number;
  wis?: number;
  cha?: number;
  save?: SaveMap;
  skill?: SkillMap;
  senses?: string[];
  passive?: number;
  languages?: string;
  cr?: string | { cr: string; lair?: string; coven?: string };
  vulnerable?: Array<string | { vulnerable: string[]; note?: string; cond?: boolean }>;
  resist?: Array<string | { resist: string[]; note?: string; cond?: boolean }>;
  immune?: Array<string | DamageImmunity>;
  conditionImmune?: Array<string | ConditionImmunity>;
  trait?: EntryBlock[];
  action?: EntryBlock[];
  bonus?: EntryBlock[];
  reaction?: EntryBlock[];
  legendary?: EntryBlock[];
  legendaryHeader?: string[];
  legendaryActions?: number;
  mythic?: EntryBlock[];
  mythicHeader?: string[];
  legendaryGroup?: LegendaryGroup;
  spellcasting?: SpellcastingEntry[];
  environment?: string[];
  treasure?: string[];
  hasToken?: boolean;
  hasFluff?: boolean;
  hasFluffImages?: boolean;
  variant?: unknown[];
  referenceSources?: string[];
  isNpc?: boolean;
  familiar?: boolean;
  _copy?: CopyBlock;
  [key: string]: unknown; // preserve unknown fields
}
