import { harmony, hexToHsl, isNeutral } from "./colour";
import { learned, predictLike, trust, type TasteModel } from "./taste";
import type { Aesthetic, Garment, Mood, Occasion, Warmth } from "./types";

export interface Request {
  occasion: Occasion;
  temperature: number;
  rain: boolean;
  today: string;
  mood?: Mood;
  aesthetics?: Aesthetic[]; // any of these is a match
  taste?: TasteModel;
}
export interface Suggestion { items: Garment[]; score: number; reasons: string[] }

export const warmthFor = (t: number): Warmth => (t >= 26 ? 1 : t >= 17 ? 2 : 3);

const daysBetween = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;
const average = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0);

/** How well one colour suits a mood, 0 to 1. */
export function moodFit(hex: string, mood: Mood) {
  const c = hexToHsl(hex), neutral = isNeutral(c);
  switch (mood) {
    case "Relaxed": return neutral ? 1 : 1 - c.s * 0.8;
    case "Confident": return c.l < 0.3 ? 1 : neutral ? 0.6 : 0.4;
    case "Romantic": return !neutral && (c.h >= 285 || c.h <= 20) ? 1 : c.l > 0.65 ? 0.6 : 0.25;
    case "Bold": return neutral ? 0.2 : Math.min(1, 0.35 + c.s);
  }
}

function score(items: Garment[], req: Request): Suggestion {
  const need = warmthFor(req.temperature);
  const reasons: string[] = [];
  const clothes = items.filter((i) => ["Top", "Bottom", "Dress", "Jacket"].includes(i.category));

  const pairs: number[] = [];
  items.forEach((a, i) => items.slice(i + 1).forEach((b) => pairs.push(harmony(a.colour, b.colour))));
  const colour = pairs.length ? average(pairs) : 0.7;

  const occasion = average(items.map((i) => (i.occasions.includes(req.occasion) ? 1 : 0)));
  if (occasion === 1) reasons.push(`Every piece works for ${req.occasion.toLowerCase()}`);

  const style = req.aesthetics?.length ? average(clothes.map((i) => (i.styles.some((s) => req.aesthetics!.includes(s)) ? 1 : 0))) : undefined;
  if (style === 1) reasons.push(req.aesthetics!.length === 1 ? `All ${req.aesthetics![0]}` : "Matches your favourite aesthetics");

  // The best piece counts most: one romantic item sets the mood of an outfit.
  const fits = req.mood ? clothes.map((i) => moodFit(i.colour, req.mood!)) : [];
  const mood = fits.length ? Math.max(...fits) * 0.6 + average(fits) * 0.4 : undefined;
  if (mood !== undefined && mood >= 0.8) reasons.push(`Colours that feel ${req.mood!.toLowerCase()}`);

  const weather = average(clothes.map((i) => 1 - Math.abs(i.warmth - need) / 2));
  if (weather >= 0.8) reasons.push(`Right weight for ${Math.round(req.temperature)}°C`);
  if (colour >= 0.85 && items.length > 1) reasons.push("The colours go together");

  const fresh = average(items.map((i) => (i.worn.some((d) => daysBetween(d, req.today) < 4) ? 0 : 1)));

  // Parts that weren't asked for are left out, and the rest share the full score.
  const parts: [number | undefined, number][] = [[occasion, 0.28], [colour, 0.22], [weather, 0.2], [style, 0.2], [mood, 0.15], [fresh, 0.08]];
  const used = parts.filter((p): p is [number, number] => p[0] !== undefined);
  const rules = used.reduce((t, [v, w]) => t + v * w, 0) / used.reduce((t, [, w]) => t + w, 0);
  if (!req.taste?.ratings) return { items, reasons, score: rules };

  const like = predictLike(req.taste, items), t = trust(req.taste);
  if (like >= 0.6 && learned(req.taste).likes.length) reasons.unshift("Close to outfits you've loved");
  return { items, reasons, score: (1 - t) * rules + t * like };
}

/** Best outfits first. Only ever uses clothes that are in the closet. */
export function suggest(closet: Garment[], req: Request): Suggestion[] {
  const of = (c: Garment["category"]) => closet.filter((g) => g.category === c);
  const bases: Garment[][] = [
    ...of("Dress").map((d) => [d]),
    ...of("Top").flatMap((t) => of("Bottom").map((b) => [t, b])),
  ];
  /** The outfit with each of the best few options added. */
  const withBest = (items: Garment[], options: Garment[], count: number) =>
    options.length
      ? options.map((o) => [...items, o]).sort((a, b) => score(b, req).score - score(a, req).score).slice(0, count)
      : [items];

  const need = warmthFor(req.temperature);
  return bases
    .flatMap((base) => withBest(base, of("Shoes"), 3))
    .flatMap((items) => (need === 3 || (need === 2 && req.rain) ? withBest(items, of("Jacket"), 4) : [items]))
    .flatMap((items) => withBest(items, of("Bag"), 2))
    .map((items) => score(items, req))
    .sort((a, b) => b.score - a.score);
}

/** The top suggestions, avoiding the same clothes over and over. Shoes and jackets may repeat a little more. */
export function variety(list: Suggestion[], count: number): Suggestion[] {
  const picked: Suggestion[] = [], used = new Map<string, number>();
  const isMain = (i: Garment) => i.category === "Dress" || i.category === "Top" || i.category === "Bottom";
  for (const limit of [1, 2, Infinity])
    for (const s of list) {
      if (picked.length >= count) return picked;
      if (picked.includes(s) || s.items.some((i) => (used.get(i.id) ?? 0) >= (isMain(i) ? limit : limit + 1))) continue;
      picked.push(s);
      s.items.forEach((i) => used.set(i.id, (used.get(i.id) ?? 0) + 1));
    }
  return picked;
}
