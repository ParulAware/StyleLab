import { harmony, hexToHsl, isNeutral } from "./colour";
import type { Garment } from "./types";

/** Every top with every bottom, plus each dress. */
export function outfitCount(closet: Garment[]) {
  const n = (c: Garment["category"]) => closet.filter((g) => g.category === c).length;
  return n("Top") * n("Bottom") + n("Dress");
}

/** Neutrals from light to dark, then colours around the wheel. */
export function byColour(closet: Garment[]) {
  const key = (g: Garment) => { const c = hexToHsl(g.colour); return isNeutral(c) ? 1 - c.l : 10 + ((c.h + 20) % 360); };
  return [...closet].sort((a, b) => key(a) - key(b));
}

const canPair = (a: Garment, b: Garment) => {
  if (a.id === b.id || a.category === b.category) return false;
  const pair = [a.category, b.category];
  return !(pair.includes("Dress") && (pair.includes("Top") || pair.includes("Bottom")));
};
const pairs = (a: Garment, b: Garment) => canPair(a, b) && harmony(a.colour, b.colour) >= 0.8 && a.occasions.some((o) => b.occasions.includes(o));

/** The clothes that go with the most other clothes. Shoes and accessories go with nearly everything, so they're left out. */
export function mostVersatile(closet: Garment[], count: number) {
  return closet
    .filter((g) => ["Top", "Bottom", "Dress", "Jacket"].includes(g.category))
    .map((garment) => ({ garment, goesWith: closet.filter((o) => pairs(garment, o)).length }))
    .sort((a, b) => b.goesWith - a.goesWith)
    .slice(0, count);
}

/** Pieces that would finish an outfit: right kinds of item, matching colours, same occasions. */
export function goesWellWith(outfit: Garment[], closet: Garment[], count: number) {
  const has = (...c: Garment["category"][]) => outfit.some((o) => c.includes(o.category));
  const wanted = closet.filter((g) => {
    if (has(g.category)) return false;
    if (g.category === "Dress") return !has("Top", "Bottom");
    return !((g.category === "Top" || g.category === "Bottom") && has("Dress"));
  });
  const share = (g: Garment, f: (o: Garment) => boolean) => outfit.filter(f).length / outfit.length;
  const score = (g: Garment) =>
    outfit.reduce((t, o) => t + harmony(o.colour, g.colour), 0) / outfit.length
    + 0.8 * share(g, (o) => o.occasions.some((x) => g.occasions.includes(x)))
    + 0.4 * share(g, (o) => o.styles.some((x) => g.styles.includes(x)))
    + 0.3 * share(g, (o) => Math.abs(o.warmth - g.warmth) <= 1);
  const used = new Map<string, number>(), limit = 2;
  return wanted.map((g) => ({ g, s: score(g) })).sort((a, b) => b.s - a.s).map((x) => x.g)
    .filter((g) => { const n = used.get(g.category) ?? 0; used.set(g.category, n + 1); return n < limit; })
    .slice(0, count);
}
