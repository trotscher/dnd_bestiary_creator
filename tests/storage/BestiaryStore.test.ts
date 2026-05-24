import { describe, it, expect, vi, beforeEach } from "vitest";
import { BestiaryStore } from "../../src/storage/BestiaryStore";
import type { Monster } from "../../src/types/monster";
import type { MonsterFluff } from "../../src/types/fluff";
import type { DataAdapter } from "../../src/__mocks__/obsidian";

// ---------------------------------------------------------------------------
// In-memory DataAdapter mock factory
// ---------------------------------------------------------------------------

function makeAdapter(initial: Record<string, string> = {}) {
  const fs = new Map(Object.entries(initial));

  const adapter: DataAdapter = {
    read: vi.fn(async (p: string) => {
      if (!fs.has(p)) throw new Error(`Not found: ${p}`);
      return fs.get(p)!;
    }),
    write: vi.fn(async (p: string, data: string) => {
      fs.set(p, data);
    }),
    remove: vi.fn(async (p: string) => {
      fs.delete(p);
    }),
    exists: vi.fn(async (p: string) => fs.has(p)),
    mkdir: vi.fn(async () => {}),
    list: vi.fn(async (dir: string) => {
      const prefix = dir + "/";
      const files = [...fs.keys()].filter(k =>
        k.startsWith(prefix) && !k.slice(prefix.length).includes("/"),
      );
      return { files, folders: [] };
    }),
  };

  return { adapter, fs };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function goblin(): Monster {
  return { name: "Goblin", source: "HB" } as Monster;
}

function goblinFluff(): MonsterFluff {
  return { name: "Goblin", source: "HB", entries: ["Small and sneaky."] };
}

function bestiaryJSON(monsters: unknown[]) {
  return JSON.stringify({ monster: monsters }, null, 2);
}

function fluffJSON(fluff: unknown[]) {
  return JSON.stringify({ monsterFluff: fluff }, null, 2);
}

// ---------------------------------------------------------------------------
// loadAll()
// ---------------------------------------------------------------------------

describe("BestiaryStore.loadAll()", () => {
  it("loads monsters from a bestiary-*.json file", async () => {
    const { adapter } = makeAdapter({
      "Bestiary/bestiary-hb.json": bestiaryJSON([{ name: "Goblin", source: "HB" }]),
    });
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.loadAll();
    expect(store.allMonsters()).toHaveLength(1);
    expect(store.allMonsters()[0].name).toBe("Goblin");
  });

  it("loads fluff from a fluff-bestiary-*.json file", async () => {
    const { adapter } = makeAdapter({
      "Bestiary/bestiary-hb.json": bestiaryJSON([{ name: "Goblin", source: "HB" }]),
      "Bestiary/fluff-bestiary-hb.json": fluffJSON([{ name: "Goblin", source: "HB", entries: ["text"] }]),
    });
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.loadAll();
    const fluff = store.getFluff("HB", "Goblin");
    expect(fluff).toBeDefined();
    expect(fluff!.entries).toEqual(["text"]);
  });

  it("handles a missing fluff file gracefully (no crash)", async () => {
    const { adapter } = makeAdapter({
      "Bestiary/bestiary-hb.json": bestiaryJSON([{ name: "Goblin", source: "HB" }]),
    });
    const store = new BestiaryStore(adapter, "Bestiary");
    await expect(store.loadAll()).resolves.not.toThrow();
    expect(store.allMonsters()).toHaveLength(1);
  });

  it("does not include fluff-bestiary-*.json files as monster sources", async () => {
    const { adapter } = makeAdapter({
      "Bestiary/bestiary-hb.json": bestiaryJSON([{ name: "Goblin", source: "HB" }]),
      "Bestiary/fluff-bestiary-hb.json": fluffJSON([{ name: "Goblin", source: "HB" }]),
    });
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.loadAll();
    // Only "HB" should be a source code, not a duplicate from the fluff file
    expect(store.sourceCodes).toEqual(["HB"]);
  });

  it("loads monsters from multiple source files", async () => {
    const { adapter } = makeAdapter({
      "Bestiary/bestiary-hb.json": bestiaryJSON([{ name: "Goblin", source: "HB" }]),
      "Bestiary/bestiary-mm.json": bestiaryJSON([{ name: "Dragon", source: "MM" }]),
    });
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.loadAll();
    expect(store.allMonsters()).toHaveLength(2);
    expect(store.sourceCodes.sort()).toEqual(["HB", "MM"]);
  });

  it("clears previous data on reload", async () => {
    const { adapter } = makeAdapter({
      "Bestiary/bestiary-hb.json": bestiaryJSON([{ name: "Goblin", source: "HB" }]),
    });
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.loadAll();
    expect(store.allMonsters()).toHaveLength(1);

    // Remove file and reload → store should be empty
    (adapter.list as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ files: [], folders: [] });
    await store.loadAll();
    expect(store.allMonsters()).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// allMonsters() / monstersForSource() / getMonster()
// ---------------------------------------------------------------------------

describe("BestiaryStore query methods", () => {
  async function storeWithTwoSources() {
    const { adapter } = makeAdapter({
      "Bestiary/bestiary-hb.json": bestiaryJSON([
        { name: "Goblin", source: "HB" },
        { name: "Hobgoblin", source: "HB" },
      ]),
      "Bestiary/bestiary-mm.json": bestiaryJSON([{ name: "Dragon", source: "MM" }]),
    });
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.loadAll();
    return store;
  }

  it("allMonsters() returns all monsters across all sources", async () => {
    const store = await storeWithTwoSources();
    expect(store.allMonsters()).toHaveLength(3);
  });

  it("monstersForSource() returns only monsters for that source", async () => {
    const store = await storeWithTwoSources();
    expect(store.monstersForSource("HB")).toHaveLength(2);
    expect(store.monstersForSource("MM")).toHaveLength(1);
  });

  it("monstersForSource() is case-insensitive", async () => {
    const store = await storeWithTwoSources();
    expect(store.monstersForSource("hb")).toHaveLength(2);
  });

  it("monstersForSource() returns [] for an unknown source", async () => {
    const store = await storeWithTwoSources();
    expect(store.monstersForSource("XY")).toHaveLength(0);
  });

  it("getMonster() finds a monster by name and source", async () => {
    const store = await storeWithTwoSources();
    const m = store.getMonster("HB", "Goblin");
    expect(m).toBeDefined();
    expect(m!.name).toBe("Goblin");
  });

  it("getMonster() returns undefined for a non-existent monster", async () => {
    const store = await storeWithTwoSources();
    expect(store.getMonster("HB", "Beholder")).toBeUndefined();
  });

  it("getMonster() uses slug matching (case-insensitive)", async () => {
    const store = await storeWithTwoSources();
    const m = store.getMonster("hb", "goblin");
    expect(m).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// upsertMonster()
// ---------------------------------------------------------------------------

describe("BestiaryStore.upsertMonster()", () => {
  it("adds a new monster to the store", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.upsertMonster(goblin());
    expect(store.allMonsters()).toHaveLength(1);
    expect(store.allMonsters()[0].name).toBe("Goblin");
  });

  it("replaces an existing monster with the same name+source", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.upsertMonster(goblin());
    await store.upsertMonster({ name: "Goblin", source: "HB", str: 8 } as Monster);
    expect(store.allMonsters()).toHaveLength(1);
    expect(store.allMonsters()[0].str).toBe(8);
  });

  it("persists the monster by writing to the adapter", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.upsertMonster(goblin());
    expect((adapter.write as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(0);
  });

  it("preserves unknown/extra fields when updating an existing monster", async () => {
    // Simulate loading a file that has a custom field not in the schema
    const { adapter, fs } = makeAdapter({
      "Bestiary/bestiary-hb.json": bestiaryJSON([
        { name: "Goblin", source: "HB", customProp: "my-value" },
      ]),
    });
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.loadAll();

    // Update without the custom field
    await store.upsertMonster({ name: "Goblin", source: "HB", str: 10 } as Monster);

    // Read what was written to disk
    const writeCalls = (adapter.write as ReturnType<typeof vi.fn>).mock.calls;
    const bestiary = writeCalls.find((c: string[]) => c[0] === "Bestiary/bestiary-hb.json");
    const written = JSON.parse(bestiary![1]);
    expect(written.monster[0].customProp).toBe("my-value");
  });

  it("adds fluff when provided", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.upsertMonster(goblin(), goblinFluff());
    expect(store.getFluff("HB", "Goblin")).toBeDefined();
  });

  it("does not overwrite existing fluff when none is provided in upsert", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.upsertMonster(goblin(), goblinFluff());
    await store.upsertMonster(goblin()); // no fluff this time
    expect(store.getFluff("HB", "Goblin")).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// deleteMonster()
// ---------------------------------------------------------------------------

describe("BestiaryStore.deleteMonster()", () => {
  it("removes the monster from the store", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.upsertMonster(goblin());
    await store.deleteMonster("HB", "Goblin");
    expect(store.allMonsters()).toHaveLength(0);
  });

  it("removes the associated fluff entry", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.upsertMonster(goblin(), goblinFluff());
    await store.deleteMonster("HB", "Goblin");
    expect(store.getFluff("HB", "Goblin")).toBeUndefined();
  });

  it("is a no-op when the source does not exist", async () => {
    const { adapter } = makeAdapter();
    const store = new BestiaryStore(adapter, "Bestiary");
    await expect(store.deleteMonster("NONEXISTENT", "Goblin")).resolves.not.toThrow();
  });

  it("does not affect other monsters in the same source", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.upsertMonster(goblin());
    await store.upsertMonster({ name: "Hobgoblin", source: "HB" } as Monster);
    await store.deleteMonster("HB", "Goblin");
    expect(store.allMonsters()).toHaveLength(1);
    expect(store.allMonsters()[0].name).toBe("Hobgoblin");
  });
});

// ---------------------------------------------------------------------------
// initSource()
// ---------------------------------------------------------------------------

describe("BestiaryStore.initSource()", () => {
  it("creates empty bestiary and fluff files for a new source", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.initSource("HB");

    const writeCalls = (adapter.write as ReturnType<typeof vi.fn>).mock.calls.map((c: string[]) => c[0]);
    expect(writeCalls).toContain("Bestiary/bestiary-hb.json");
    expect(writeCalls).toContain("Bestiary/fluff-bestiary-hb.json");
  });

  it("writes an empty monster array to the bestiary file", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.initSource("HB");

    const writeCalls = (adapter.write as ReturnType<typeof vi.fn>).mock.calls;
    const bCall = writeCalls.find((c: string[]) => c[0] === "Bestiary/bestiary-hb.json");
    const written = JSON.parse(bCall![1]);
    expect(written).toEqual({ monster: [] });
  });

  it("does not reset monsters if source already exists in memory", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.upsertMonster(goblin());         // populates HB source
    await store.initSource("HB");               // should NOT wipe it
    expect(store.monstersForSource("HB")).toHaveLength(1);
  });

  it("is case-insensitive (initSource('hb') behaves same as 'HB')", async () => {
    const { adapter } = makeAdapter();
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.initSource("hb");
    expect(store.sourceCodes).toContain("HB");
  });
});

// ---------------------------------------------------------------------------
// Round-trip: unknown field preservation
// ---------------------------------------------------------------------------

describe("Round-trip: unknown field preservation", () => {
  it("preserves unknown fields through load → upsert → write cycle", async () => {
    const { adapter } = makeAdapter({
      "Bestiary/bestiary-hb.json": bestiaryJSON([
        { name: "Goblin", source: "HB", _myCustomTool: { foo: "bar" }, str: 8 },
      ]),
    });
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.loadAll();

    // Update a known field only
    await store.upsertMonster({ name: "Goblin", source: "HB", str: 10 } as Monster);

    // Inspect the written JSON
    const writeCalls = (adapter.write as ReturnType<typeof vi.fn>).mock.calls;
    const bCall = writeCalls.find((c: string[]) => c[0] === "Bestiary/bestiary-hb.json");
    const written = JSON.parse(bCall![1]);
    const gob = written.monster[0];

    expect(gob._myCustomTool).toEqual({ foo: "bar" }); // preserved
    expect(gob.str).toBe(10);                           // updated
    expect(gob.name).toBe("Goblin");                    // unchanged
  });

  it("preserves unknown fluff fields through load → upsert → write cycle", async () => {
    const { adapter } = makeAdapter({
      "Bestiary/bestiary-hb.json": bestiaryJSON([{ name: "Goblin", source: "HB" }]),
      "Bestiary/fluff-bestiary-hb.json": fluffJSON([
        { name: "Goblin", source: "HB", entries: ["text"], _customFluffField: "keep-me" },
      ]),
    });
    const store = new BestiaryStore(adapter, "Bestiary");
    await store.loadAll();

    // Upsert with updated fluff (without the custom field)
    await store.upsertMonster(goblin(), { name: "Goblin", source: "HB", entries: ["updated"] });

    const writeCalls = (adapter.write as ReturnType<typeof vi.fn>).mock.calls;
    const fCall = writeCalls.find((c: string[]) => c[0] === "Bestiary/fluff-bestiary-hb.json");
    const written = JSON.parse(fCall![1]);
    const fluff = written.monsterFluff[0];

    expect(fluff._customFluffField).toBe("keep-me"); // preserved
    expect(fluff.entries).toEqual(["updated"]);       // updated
  });
});
