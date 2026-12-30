import { db } from "./db";

const STORES = ["garments", "looks", "collections", "photo", "profile", "tryons"] as const;
type Entry = { key: string; value: unknown };

const toText = (blob: Blob) => new Promise<string>((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result));
  r.onerror = () => no(r.error);
  r.readAsDataURL(blob);
});

/** Pictures can't go in a JSON file as they are, so each becomes { $picture: "data:…" }. */
export async function pack(value: unknown): Promise<unknown> {
  if (value instanceof Blob) return { $picture: await toText(value) };
  if (Array.isArray(value)) return Promise.all(value.map(pack));
  if (value && typeof value === "object") return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await pack(v)])));
  return value;
}
export function unpack(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(unpack);
  if (!value || typeof value !== "object") return value;
  const picture = (value as { $picture?: unknown }).$picture;
  if (typeof picture === "string") {
    const [, type, data] = /^data:(image\/[\w.+-]+);base64,(.*)$/s.exec(picture) ?? [];
    if (!type) throw new Error("This backup has a damaged picture.");
    return new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type });
  }
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, unpack(v)]));
}

/** Everything in the closet as one file, to move it to another device. */
export async function makeBackup() {
  const d = await db(), stores: Record<string, unknown> = {};
  for (const s of STORES) {
    const [keys, values] = await Promise.all([d.getAllKeys(s), d.getAll(s)]);
    stores[s] = await pack(keys.map((key, i) => ({ key, value: values[i] })));
  }
  return new Blob([JSON.stringify({ app: "stylelab", version: 1, stores })], { type: "application/json" });
}

/** Replaces what's on this device. The whole file is read first, so a bad one changes nothing. */
export async function restoreBackup(file: Blob) {
  let data: { app?: string; version?: number; stores?: Record<string, Entry[]> };
  try { data = JSON.parse(await file.text()); } catch { throw new Error("That file isn't a StyleLab backup."); }
  if (data?.app !== "stylelab" || data.version !== 1 || !STORES.every((s) => Array.isArray(data.stores?.[s]))) throw new Error("That file isn't a StyleLab backup.");
  const all = STORES.map((s) => [s, unpack(data.stores![s]) as Entry[]] as const);
  const tx = (await db()).transaction(STORES, "readwrite");
  for (const [s, entries] of all) {
    const store = tx.objectStore(s);
    store.clear();
    for (const { key, value } of entries) {
      if (store.keyPath) store.put(value as never);
      else store.put(value as never, key);
    }
  }
  await tx.done;
}
