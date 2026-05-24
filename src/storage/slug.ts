/** Convert a monster name + source into a stable slug for keying. */
export function toSlug(name: string, source: string): string {
  const n = (name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const s = (source ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${s}__${n}`;
}
