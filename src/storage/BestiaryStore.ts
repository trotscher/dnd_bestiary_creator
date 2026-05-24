import type { DataAdapter } from "obsidian";
import type { Monster } from "../types/monster";
import type { MonsterFluff } from "../types/fluff";
import { toSlug } from "./slug";
import { readJSON, writeJSON, ensureFolder } from "./jsonIO";

interface MonsterRecord {
  known: Monster;
  extra: Record<string, unknown>;
}

interface FluffRecord {
  known: MonsterFluff;
  extra: Record<string, unknown>;
}

interface SourceData {
  monsters: MonsterRecord[];
  fluff: FluffRecord[];
}

const KNOWN_MONSTER_KEYS = new Set<string>([
  "name","source","page","otherSources","size","type","alignment","ac","hp","speed",
  "str","dex","con","int","wis","cha","save","skill","senses","passive","languages","cr",
  "vulnerable","resist","immune","conditionImmune","trait","action","bonus","reaction",
  "legendary","legendaryHeader","legendaryActions","mythic","mythicHeader","legendaryGroup",
  "spellcasting","environment","treasure","hasToken","hasFluff","hasFluffImages",
  "variant","referenceSources","isNpc","familiar","_copy",
]);

const KNOWN_FLUFF_KEYS = new Set<string>([
  "name","source","entries","images","_copy",
]);

function splitMonster(raw: Record<string, unknown>): MonsterRecord {
  const known: Record<string, unknown> = {};
  const extra: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (KNOWN_MONSTER_KEYS.has(k)) known[k] = v;
    else extra[k] = v;
  }
  return { known: known as Monster, extra };
}

function splitFluff(raw: Record<string, unknown>): FluffRecord {
  const known: Record<string, unknown> = {};
  const extra: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (KNOWN_FLUFF_KEYS.has(k)) known[k] = v;
    else extra[k] = v;
  }
  return { known: known as MonsterFluff, extra };
}

function mergeMonster(rec: MonsterRecord): Record<string, unknown> {
  return { ...rec.extra, ...rec.known } as Record<string, unknown>;
}

function mergeFluff(rec: FluffRecord): Record<string, unknown> {
  return { ...rec.extra, ...rec.known } as Record<string, unknown>;
}

export class BestiaryStore {
  private adapter: DataAdapter;
  private bestiaryFolder: string;
  private sources: Map<string, SourceData> = new Map();

  constructor(adapter: DataAdapter, bestiaryFolder: string) {
    this.adapter = adapter;
    this.bestiaryFolder = bestiaryFolder;
  }

  /** Load all bestiary-*.json + fluff-bestiary-*.json files from the folder. */
  async loadAll(): Promise<void> {
    this.sources.clear();
    await ensureFolder(this.adapter, this.bestiaryFolder);

    const listing = await this.adapter.list(this.bestiaryFolder);
    const monsterFiles = listing.files.filter(
      f => /bestiary-[^/\\]+\.json$/.test(f) && !f.includes("fluff-"),
    );

    for (const mFile of monsterFiles) {
      const match = mFile.match(/bestiary-([^/\\]+)\.json$/);
      if (!match) continue;
      const src = match[1].toUpperCase();

      const monsterData = await readJSON<{ monster: Record<string, unknown>[] }>(this.adapter, mFile);
      const fluffPath = mFile.replace(/bestiary-/, "fluff-bestiary-");
      const fluffData = await readJSON<{ monsterFluff: Record<string, unknown>[] }>(this.adapter, fluffPath);

      this.sources.set(src, {
        monsters: (monsterData?.monster ?? []).map(splitMonster),
        fluff: (fluffData?.monsterFluff ?? []).map(splitFluff),
      });
    }
  }

  /** All source codes currently loaded. */
  get sourceCodes(): string[] {
    return [...this.sources.keys()];
  }

  /** All monsters across all sources. */
  allMonsters(): Monster[] {
    const out: Monster[] = [];
    for (const sd of this.sources.values()) {
      for (const rec of sd.monsters) out.push(rec.known);
    }
    return out;
  }

  /** All monsters for a specific source. */
  monstersForSource(source: string): Monster[] {
    return this.sources.get(source.toUpperCase())?.monsters.map(r => r.known) ?? [];
  }

  getMonster(source: string, name: string): Monster | undefined {
    const slug = toSlug(name, source);
    return this.sources.get(source.toUpperCase())?.monsters.find(
      r => toSlug(r.known.name, r.known.source) === slug,
    )?.known;
  }

  getFluff(source: string, name: string): MonsterFluff | undefined {
    const slug = toSlug(name, source);
    return this.sources.get(source.toUpperCase())?.fluff.find(
      r => toSlug(r.known.name, r.known.source) === slug,
    )?.known;
  }

  /** Insert or replace a monster (and optionally its fluff) then persist. */
  async upsertMonster(monster: Monster, fluff?: MonsterFluff): Promise<void> {
    const src = (monster.source ?? "").toUpperCase();
    if (!this.sources.has(src)) {
      this.sources.set(src, { monsters: [], fluff: [] });
    }
    const sd = this.sources.get(src)!;
    const slug = toSlug(monster.name, monster.source);

    const existingIdx = sd.monsters.findIndex(
      r => toSlug(r.known.name, r.known.source) === slug,
    );
    const newRecord = splitMonster(monster as unknown as Record<string, unknown>);
    if (existingIdx >= 0) {
      // Preserve extra fields from existing record
      newRecord.extra = { ...sd.monsters[existingIdx].extra, ...newRecord.extra };
      sd.monsters[existingIdx] = newRecord;
    } else {
      sd.monsters.push(newRecord);
    }

    if (fluff !== undefined) {
      const fluffSlug = toSlug(fluff.name, fluff.source);
      const existingFluffIdx = sd.fluff.findIndex(
        r => toSlug(r.known.name, r.known.source) === fluffSlug,
      );
      const newFluffRecord = splitFluff(fluff as unknown as Record<string, unknown>);
      if (existingFluffIdx >= 0) {
        newFluffRecord.extra = { ...sd.fluff[existingFluffIdx].extra, ...newFluffRecord.extra };
        sd.fluff[existingFluffIdx] = newFluffRecord;
      } else {
        sd.fluff.push(newFluffRecord);
      }
    }

    await this.writeSource(src);
  }

  async deleteMonster(source: string, name: string): Promise<void> {
    const src = source.toUpperCase();
    const sd = this.sources.get(src);
    if (!sd) return;
    const slug = toSlug(name, source);
    sd.monsters = sd.monsters.filter(r => toSlug(r.known.name, r.known.source) !== slug);
    sd.fluff = sd.fluff.filter(r => toSlug(r.known.name, r.known.source) !== slug);
    await this.writeSource(src);
  }

  private async writeSource(source: string): Promise<void> {
    const src = source.toUpperCase();
    const sd = this.sources.get(src);
    if (!sd) return;

    await ensureFolder(this.adapter, this.bestiaryFolder);

    const srcLower = src.toLowerCase();
    const mPath = `${this.bestiaryFolder}/bestiary-${srcLower}.json`;
    const fPath = `${this.bestiaryFolder}/fluff-bestiary-${srcLower}.json`;

    await writeJSON(this.adapter, mPath, { monster: sd.monsters.map(mergeMonster) });
    await writeJSON(this.adapter, fPath, { monsterFluff: sd.fluff.map(mergeFluff) });
  }

  /** Create a new source entry (monster + fluff files) without any monsters yet. */
  async initSource(source: string): Promise<void> {
    const src = source.toUpperCase();
    if (!this.sources.has(src)) {
      this.sources.set(src, { monsters: [], fluff: [] });
    }
    await this.writeSource(src);
  }
}
