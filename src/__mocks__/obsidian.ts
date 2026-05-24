/**
 * Minimal Obsidian API stubs for use in unit tests.
 * Only the interfaces actually used by src/storage/* are defined here.
 */

export interface DataAdapter {
  read(path: string): Promise<string>;
  write(path: string, data: string): Promise<void>;
  remove(path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  mkdir(path: string): Promise<void>;
  list(path: string): Promise<{ files: string[]; folders: string[] }>;
}
