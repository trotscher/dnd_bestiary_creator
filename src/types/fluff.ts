/** 5etools-compatible MonsterFluff type definitions */

export interface ImageHrefInternal {
  type: "internal";
  path: string;
}

export interface ImageHrefExternal {
  type: "external";
  url: string;
}

export interface FluffImage {
  type: "image";
  href: ImageHrefInternal | ImageHrefExternal;
  credit?: string;
  title?: string;
  width?: number;
  height?: number;
  altText?: string;
}

export type EntryType =
  | string
  | EntrySection
  | EntryList
  | EntryTable
  | EntryInset
  | EntryQuote
  | EntryEntries
  | EntryItem;

export interface EntrySection {
  type: "section";
  name?: string;
  entries: EntryType[];
}

export interface EntryEntries {
  type: "entries";
  name?: string;
  entries: EntryType[];
}

export interface EntryItem {
  type: "item";
  name?: string;
  entry?: string;
  entries?: EntryType[];
}

export interface EntryList {
  type: "list";
  style?: string;
  items: EntryType[];
}

export interface EntryTableCell {
  type?: "cell";
  roll?: { exact?: number; min?: number; max?: number; pad?: boolean };
  entry?: EntryType;
}

export interface EntryTableRow {
  type: "row";
  row: Array<EntryType | EntryTableCell>;
  style?: string;
}

export interface EntryTable {
  type: "table";
  caption?: string;
  colLabels?: string[];
  colStyles?: string[];
  rows: Array<EntryTableRow | EntryType[]>;
}

export interface EntryInset {
  type: "inset" | "insetReadaloud";
  name?: string;
  entries: EntryType[];
  source?: string;
  page?: number;
}

export interface EntryQuote {
  type: "quote";
  entries: EntryType[];
  by?: string;
  from?: string;
}

export interface FluffCopyBlock {
  name: string;
  source: string;
  _mod?: { [key: string]: unknown };
}

export interface MonsterFluff {
  name: string;
  source: string;
  entries?: EntryType[];
  images?: FluffImage[];
  _copy?: FluffCopyBlock;
  [key: string]: unknown; // preserve unknown fields
}
