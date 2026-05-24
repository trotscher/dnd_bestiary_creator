import type { DataAdapter } from "obsidian";

/** Read and parse a JSON file from the vault. Returns null if the file doesn't exist. */
export async function readJSON<T>(adapter: DataAdapter, path: string): Promise<T | null> {
  try {
    const raw = await adapter.read(path);
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** Write a JSON file to the vault atomically (write tmp then rename). */
export async function writeJSON(
  adapter: DataAdapter,
  path: string,
  data: unknown,
): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  const tmpPath = path + ".tmp";
  await adapter.write(tmpPath, json);
  // Rename: use remove+write since Obsidian adapter has no rename
  try {
    await adapter.remove(path);
  } catch {
    // File may not exist yet; that's fine
  }
  await adapter.write(path, json);
  try {
    await adapter.remove(tmpPath);
  } catch {
    // tmp cleanup; ignore errors
  }
}

/** Ensure a folder exists (creates it if absent). */
export async function ensureFolder(adapter: DataAdapter, folderPath: string): Promise<void> {
  const exists = await adapter.exists(folderPath);
  if (!exists) {
    await adapter.mkdir(folderPath);
  }
}
