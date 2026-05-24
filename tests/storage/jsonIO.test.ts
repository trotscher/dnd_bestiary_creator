import { describe, it, expect, vi, beforeEach } from "vitest";
import { readJSON, writeJSON, ensureFolder } from "../../src/storage/jsonIO";
import type { DataAdapter } from "../../src/__mocks__/obsidian";

// ---------------------------------------------------------------------------
// In-memory DataAdapter mock factory
// ---------------------------------------------------------------------------

function makeAdapter(initial: Record<string, string> = {}): DataAdapter & {
  write: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
  mkdir: ReturnType<typeof vi.fn>;
} {
  const fs = new Map(Object.entries(initial));

  return {
    read: vi.fn(async (p: string) => {
      if (!fs.has(p)) throw new Error(`File not found: ${p}`);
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
    list: vi.fn(async (p: string) => ({
      files: [...fs.keys()].filter(k => k.startsWith(p + "/") && !k.slice(p.length + 1).includes("/")),
      folders: [],
    })),
  };
}

// ---------------------------------------------------------------------------
// readJSON()
// ---------------------------------------------------------------------------

describe("readJSON", () => {
  it("parses a valid JSON file and returns the typed object", async () => {
    const adapter = makeAdapter({ "test.json": '{"monster":[]}' });
    const result = await readJSON<{ monster: unknown[] }>(adapter, "test.json");
    expect(result).toEqual({ monster: [] });
  });

  it("returns null when the file does not exist", async () => {
    const adapter = makeAdapter();
    const result = await readJSON(adapter, "missing.json");
    expect(result).toBeNull();
  });

  it("returns null when the file contains malformed JSON", async () => {
    const adapter = makeAdapter({ "bad.json": "{not valid json" });
    const result = await readJSON(adapter, "bad.json");
    expect(result).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// writeJSON()
// ---------------------------------------------------------------------------

describe("writeJSON", () => {
  it("writes pretty-printed JSON (2-space indent) to the given path", async () => {
    const adapter = makeAdapter();
    const data = { monster: [{ name: "Goblin" }] };
    await writeJSON(adapter, "bestiary.json", data);

    const writeCalls = (adapter.write as ReturnType<typeof vi.fn>).mock.calls;
    // One of the write calls must be to the final path with correct content
    const finalWrite = writeCalls.find((c: string[]) => c[0] === "bestiary.json");
    expect(finalWrite).toBeDefined();
    expect(JSON.parse(finalWrite![1])).toEqual(data);
    // Must be indented with 2 spaces
    expect(finalWrite![1]).toContain("  ");
  });

  it("writes to a .tmp path first, then the real path", async () => {
    const adapter = makeAdapter();
    await writeJSON(adapter, "bestiary.json", { monster: [] });

    const writeCalls = (adapter.write as ReturnType<typeof vi.fn>).mock.calls.map((c: string[]) => c[0]);
    const tmpIndex = writeCalls.indexOf("bestiary.json.tmp");
    const finalIndex = writeCalls.indexOf("bestiary.json");
    expect(tmpIndex).toBeGreaterThanOrEqual(0);
    expect(finalIndex).toBeGreaterThanOrEqual(0);
    // tmp must be written before the final file
    expect(tmpIndex).toBeLessThan(finalIndex);
  });

  it("attempts to remove the .tmp file after writing the final file", async () => {
    const adapter = makeAdapter();
    await writeJSON(adapter, "bestiary.json", {});

    const removeCalls = (adapter.remove as ReturnType<typeof vi.fn>).mock.calls.map((c: string[]) => c[0]);
    expect(removeCalls).toContain("bestiary.json.tmp");
  });

  it("does not throw when the original file does not exist yet (first write)", async () => {
    const adapter = makeAdapter();
    await expect(writeJSON(adapter, "new.json", { x: 1 })).resolves.not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// ensureFolder()
// ---------------------------------------------------------------------------

describe("ensureFolder", () => {
  it("calls mkdir when the folder does not exist", async () => {
    const adapter = makeAdapter();
    await ensureFolder(adapter, "Bestiary");
    expect((adapter.mkdir as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);
    expect((adapter.mkdir as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBe("Bestiary");
  });

  it("does NOT call mkdir when the folder already exists", async () => {
    const adapter = makeAdapter({ "Bestiary/": "" });
    // exists() returns true for any key that starts with "Bestiary" — simulate by seeding the key
    // Override exists to return true for the folder
    (adapter.exists as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    await ensureFolder(adapter, "Bestiary");
    expect((adapter.mkdir as ReturnType<typeof vi.fn>).mock.calls.length).toBe(0);
  });
});
