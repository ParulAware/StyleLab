import { dayKey } from "./planner";
import type { Category, Garment } from "./types";

/** One item per category, and a dress replaces a top and bottom (and the other way round). */
export function addToOutfit(outfit: Garment[], g: Garment): Garment[] {
  const clashes = (c: Category) =>
    c === g.category ||
    (g.category === "Dress" && (c === "Top" || c === "Bottom")) ||
    ((g.category === "Top" || g.category === "Bottom") && c === "Dress");
  return [...outfit.filter((o) => !clashes(o.category)), g];
}

const ORDER: Category[] = ["Dress", "Bottom", "Top", "Jacket", "Shoes", "Accessory"];
export const inOrder = (outfit: Garment[]) => [...outfit].sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));

/**
 * A name for "this person in this outfit", so the same picture is never generated twice.
 * The picture size is part of it for the user's own clothes, because they can be edited.
 */
export const resultKey = (person: string, outfit: Garment[]) =>
  [person, ...inOrder(outfit).map((g) => (g.sample ? g.id : `${g.id}.${g.image.size}`))].join("__");

/** Results that may be saved into the project: built-in model, sample clothes only. */
export const SHAREABLE_KEY = /^[a-z]{2,12}(__s-[a-z-]{2,40}){1,6}$/;

export interface Item { name: string; category: Category; aspect: number }

/** Describes an item for the AI. It can't tell a skirt's length from a flat photo, so that's spelled out. */
export function describeItem({ name, category, aspect }: Item) {
  const n = name.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().slice(0, 60) || category.toLowerCase();
  if (category === "Jacket") return `${n}, worn open as the outer layer`;
  if (category === "Shoes") return `${n} on the feet`;
  if (category === "Accessory") return /\b(cap|hat|beanie|beret)\b/.test(n) ? `${n} on the head` : /\b(bag|tote|purse|clutch)\b/.test(n) ? `${n}, held in one hand` : `${n}, worn naturally`;
  if (/\bmaxi\b/.test(n)) return `${n}, ankle length`;
  if (/\bmidi\b/.test(n)) return `${n}, mid-calf length`;
  if (/\b(skirt|dress)\b/.test(n) && !/\bmini\b/.test(n) && aspect > 1.2) return `${n}, knee length`;
  return n;
}

/** The instruction for the AI. Image 1 is the person and the clothes follow in the same order. */
export function tryOnPrompt(items: Item[], isModel: boolean) {
  const has = (...c: Category[]) => items.some((i) => c.includes(i.category));
  const list = items.map((i, n) => `image ${n + 2}: ${describeItem(i)}`).join("; ");
  const base = isModel
    ? [
        has("Dress") || (has("Top") && has("Bottom")) ? "Replace the beige top and beige shorts completely."
          : has("Top") ? "Replace the beige top and keep the beige shorts." : has("Bottom") ? "Replace the beige shorts and keep the beige top." : "Keep the beige top and shorts.",
        has("Shoes") ? "" : "Keep the feet bare.",
        "Keep the plain white background.",
      ]
    : ["Remove the clothes that these items replace and keep everything else.", "Keep the background unchanged."];
  return ["Virtual try-on photo. Dress the person from image 1 in exactly these items:", `${list}.`,
    "Match the exact colour, pattern, length and shape of each item.", ...base,
    "Keep the face, hair, skin tone, body shape and pose unchanged. Full body from head to toe, realistic photo."].filter(Boolean).join(" ");
}

export const today = () => dayKey(new Date());
