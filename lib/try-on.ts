import { db } from "./db";
import { onWhite, preparePhoto } from "./image";
import { modelById, modelUrl } from "./models";
import { inOrder, resultKey, SHAREABLE_KEY } from "./outfit";
import type { BodyPhoto, Garment } from "./types";

export type Person = { kind: "model"; id: string } | { kind: "me"; photo: BodyPhoto };
const keyFor = (p: Person, outfit: Garment[]) => resultKey(p.kind === "model" ? p.id : `me-${p.photo.id}`, outfit);

let shipped: Promise<Set<string>> | undefined;
/** Results that came with the project, so the public site shows real try-ons without a token. */
const shippedResults = () =>
  (shipped ??= fetch("/tryons/index.json", { cache: "no-store" }).then((r) => r.json()).then((l: string[]) => new Set(l)).catch(() => new Set<string>()));

export interface ReadyMade { key: string; person: string; items: Garment[] }
/** Try-ons that came with the project, for visitors who can't make new ones. Skips any whose clothes were removed. */
export async function readyMade(closet: Map<string, Garment>): Promise<ReadyMade[]> {
  return [...(await shippedResults())].flatMap((key) => {
    const [person, ...ids] = key.split("__"), items = ids.map((id) => closet.get(id));
    return modelById.has(person) && items.every((g) => g !== undefined) ? [{ key, person, items }] : [];
  });
}

/** The finished picture, if this exact outfit was already made. */
export async function findResult(person: Person, outfit: Garment[]): Promise<Blob | undefined> {
  const key = keyFor(person, outfit);
  const mine = await (await db()).get("tryons", key);
  if (mine) return mine;
  if (!(await shippedResults()).has(key)) return undefined;
  const res = await fetch(`/tryons/${key}.webp`);
  return res.ok ? res.blob() : undefined;
}

/** Puts the whole outfit on in one go. A new seed gives a different attempt. */
export async function dress(person: Person, outfit: Garment[], seed = 42): Promise<Blob> {
  const items = inOrder(outfit), key = keyFor(person, outfit), body = new FormData();
  body.set("person", person.kind === "me" ? person.photo.image : await fetch(modelUrl(modelById.get(person.id)!)).then((r) => r.blob()));
  body.set("aspect", String(person.kind === "me" ? person.photo.aspect : 1.5));
  body.set("model", String(person.kind === "model"));
  body.set("items", JSON.stringify(items.map(({ name, category, aspect }) => ({ name, category, aspect }))));
  body.set("seed", String(seed));
  for (const g of items) body.append("garment", await onWhite(g.image));
  if (SHAREABLE_KEY.test(key)) body.set("key", key);
  const res = await fetch("/api/ai-try-on", { method: "POST", body });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "The AI took too long. Try again.");
  const picture = (await preparePhoto(await res.blob(), 1600, 0.93)).image;
  await (await db()).put("tryons", picture, key);
  return picture;
}
