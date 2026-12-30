import { harmony, hexToHsl, isNeutral } from "./colour";
import { AESTHETICS, type Garment } from "./types";

/**
 * Learns what someone likes from "Love it" and "Not for me".
 *
 * Every outfit becomes a short list of numbers between 0 and 1, and a logistic regression learns a
 * weight for each. It's small enough to retrain from scratch in the browser after every rating.
 */
export interface Rating { key: string; x: number[]; liked: boolean }
export interface TasteModel { weights: number[]; bias: number; ratings: number }

type Piece = Pick<Garment, "id" | "category" | "colour" | "styles" | "warmth">;

export const FEATURES = [
  "neutral colours", "pinks and reds", "oranges, yellows and browns", "greens", "blues", "purples",
  "light colours", "dark colours", "vivid colours", "matching colours", "strong contrast",
  "dresses", "skirts and trousers with a top", "layers", "warmer fabrics",
  ...AESTHETICS.map((a) => `${a} style`),
] as const;

const mean = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0);

/** Turns an outfit into numbers, in the same order as FEATURES. */
export function describeOutfit(items: Piece[]): number[] {
  const main = items.filter((i) => i.category !== "Shoes" && i.category !== "Accessory" && i.category !== "Bag");
  const clothes = main.length ? main : items;
  const colours = clothes.map((i) => hexToHsl(i.colour));
  const hue = (from: number, to: number) => mean(colours.map((c) => (!isNeutral(c) && (from < to ? c.h >= from && c.h < to : c.h >= from || c.h < to) ? 1 : 0)));
  const light = colours.map((c) => c.l);
  const pairs = clothes.flatMap((a, i) => clothes.slice(i + 1).map((b) => harmony(a.colour, b.colour)));
  const has = (c: Garment["category"]) => (items.some((i) => i.category === c) ? 1 : 0);
  return [
    mean(colours.map((c) => (isNeutral(c) ? 1 : 0))),
    hue(320, 15), hue(15, 65), hue(65, 170), hue(170, 260), hue(260, 320),
    mean(light.map((l) => Math.max(0, (l - 0.5) * 2))), mean(light.map((l) => Math.max(0, (0.5 - l) * 2))), mean(colours.map((c) => c.s)),
    pairs.length ? mean(pairs) : 0.5, Math.max(...light) - Math.min(...light),
    has("Dress"), has("Top") && has("Bottom"), has("Jacket"), (mean(clothes.map((i) => i.warmth)) - 1) / 2,
    ...AESTHETICS.map((a) => mean(clothes.map((i) => (i.styles.includes(a) ? 1 : 0)))),
  ];
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Logistic regression by gradient descent. The L2 penalty keeps a few ratings from causing wild swings. */
export function trainTaste(ratings: Rating[], { steps = 300, rate = 0.8, l2 = 0.04 } = {}): TasteModel {
  const usable = ratings.filter((r) => r.x.length === FEATURES.length);
  const weights: number[] = new Array(FEATURES.length).fill(0);
  let bias = 0;
  for (let s = 0; s < steps && usable.length; s++) {
    const slope: number[] = new Array(weights.length).fill(0);
    let biasSlope = 0;
    for (const { x, liked } of usable) {
      const error = sigmoid(bias + x.reduce((t, v, i) => t + v * weights[i], 0)) - (liked ? 1 : 0);
      x.forEach((v, i) => { slope[i] += error * v; });
      biasSlope += error;
    }
    for (let i = 0; i < weights.length; i++) weights[i] -= rate * (slope[i] / usable.length + l2 * weights[i]);
    bias -= rate * (biasSlope / usable.length);
  }
  return { weights, bias, ratings: usable.length };
}

/** Chance, 0 to 1, that this outfit would be liked. */
export const predictLike = (m: TasteModel, items: Piece[]) => sigmoid(m.bias + describeOutfit(items).reduce((t, v, i) => t + v * m.weights[i], 0));

/** How much to trust the model over the styling rules. Grows with ratings, up to 70%. */
export const trust = (m: TasteModel) => (0.7 * m.ratings) / (m.ratings + 8);

/** What it has learned, in words, strongest first. */
export function learned(m: TasteModel, count = 3) {
  const ranked = m.weights.map((w, i) => ({ name: FEATURES[i] as string, w })).sort((a, b) => b.w - a.w);
  const least = 0.12;
  return {
    likes: ranked.filter((f) => f.w > least).slice(0, count).map((f) => f.name),
    dislikes: ranked.filter((f) => f.w < -least).slice(-count).reverse().map((f) => f.name),
  };
}

export const outfitKey = (items: Pick<Garment, "id">[]) => items.map((i) => i.id).sort().join();
/** A new rating for the same outfit replaces the old one. Only the latest 300 are kept. */
export const addRating = (list: Rating[], items: Piece[], liked: boolean): Rating[] => {
  const key = outfitKey(items);
  return [...list.filter((r) => r.key !== key), { key, x: describeOutfit(items), liked }].slice(-300);
};
