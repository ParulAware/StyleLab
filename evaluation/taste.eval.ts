/**
 * Does the stylist get better as someone rates outfits?   npm run evaluate
 *
 * Real ratings don't exist yet, so this uses simulated people. To keep it fair:
 *  - people don't follow the model's own formula. They have a favourite colour, a favourite style and a
 *    preference for dresses or separates, and they change their mind 10% of the time;
 *  - the app only ever learns from outfits it chose to show, as in real use;
 *  - scores come from outfits that are never shown for rating.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { hexToRgb } from "@/lib/colour";
import { sampleDetails } from "@/lib/samples";
import { suggest, variety, type Suggestion } from "@/lib/stylist";
import { addRating, outfitKey, trainTaste, type Rating } from "@/lib/taste";
import { AESTHETICS, OCCASIONS, type Garment } from "@/lib/types";

const PEOPLE = 300, ROUNDS = 8, SHOWN = 6;

function randomFrom(seed: number) { // mulberry32
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;

/** Chance that a liked outfit is ranked above one that isn't. 0.5 is guessing. */
function auc(scored: { s: number; liked: boolean }[]) {
  const yes = scored.filter((x) => x.liked), no = scored.filter((x) => !x.liked);
  let wins = 0;
  for (const a of yes) for (const b of no) wins += a.s > b.s ? 1 : a.s === b.s ? 0.5 : 0;
  return wins / (yes.length * no.length);
}

it("learns simulated tastes", () => {
  const closet = sampleDetails() as Garment[];
  const result = Array.from({ length: ROUNDS + 1 }, (_, r) => ({ ratings: r * SHOWN, auc: [] as number[], top6: [] as number[] }));
  let likedShare = 0;

  for (let p = 0; p < PEOPLE; p++) {
    const random = randomFrom(p + 1), pick = <T,>(l: readonly T[]) => l[Math.floor(random() * l.length)];
    const request = { occasion: pick(OCCASIONS), temperature: 20, rain: false, today: "2026-01-01" };
    const favourite = hexToRgb(pick(closet).colour), style = pick(AESTHETICS), dresses = random() < 0.5 ? 0.35 : -0.35;
    const enjoys = (items: Garment[]) => {
      const clothes = items.filter((i) => i.category !== "Shoes");
      const colour = Math.max(...clothes.map((i) => Math.exp(-(hexToRgb(i.colour).reduce((t, v, k) => t + (v - favourite[k]) ** 2, 0)) / (2 * 55 ** 2))));
      return colour + 0.8 * mean(clothes.map((i) => (i.styles.includes(style) ? 1 : 0))) + (clothes.some((i) => i.category === "Dress") ? dresses : 0);
    };

    // The person likes the best 40% of everything their closet can make.
    const all = suggest(closet, request), line = all.map((s) => enjoys(s.items)).sort((a, b) => b - a)[Math.floor(all.length * 0.4)];
    const likes = (s: Suggestion) => enjoys(s.items) > line;
    const hidden = new Set(all.filter(() => random() < 0.4).map((s) => outfitKey(s.items)));
    likedShare += all.filter((s) => hidden.has(outfitKey(s.items)) && likes(s)).length / hidden.size / PEOPLE;

    let ratings: Rating[] = [];
    for (let round = 0; round <= ROUNDS; round++) {
      const ranked = suggest(closet, { ...request, taste: trainTaste(ratings) });
      const test = ranked.filter((s) => hidden.has(outfitKey(s.items)));
      result[round].auc.push(auc(test.map((s) => ({ s: s.score, liked: likes(s) }))));
      result[round].top6.push(mean(variety(test, SHOWN).map((s) => (likes(s) ? 1 : 0))));
      const seen = new Set(ratings.map((r) => r.key));
      for (const s of variety(ranked.filter((s) => !hidden.has(outfitKey(s.items)) && !seen.has(outfitKey(s.items))), SHOWN))
        ratings = addRating(ratings, s.items, random() < 0.1 ? !likes(s) : likes(s));
    }
  }

  const rows = result.map((r) => ({ ratings: r.ratings, auc: +mean(r.auc).toFixed(3), liked_in_top_6: +mean(r.top6).toFixed(3) }));
  console.log(`${PEOPLE} simulated people. By chance, ${(likedShare * 100).toFixed(0)}% of outfits would be liked.`);
  console.table(rows);
  mkdirSync("evaluation", { recursive: true });
  writeFileSync("evaluation/results.json", JSON.stringify({ people: PEOPLE, chance: +likedShare.toFixed(3), rows }, null, 2) + "\n");
  expect(rows.at(-1)!.auc).toBeGreaterThan(rows[0].auc + 0.05);
}, 600_000);
