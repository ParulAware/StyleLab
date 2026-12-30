import { describe, expect, it } from "vitest";
import { pack, unpack } from "@/lib/backup";
import { mainColour, removeBackground, visibleBox, type Pixels } from "@/lib/cutout";
import { harmony } from "@/lib/colour";
import { moodFit, suggest, variety, warmthFor } from "@/lib/stylist";
import { addToOutfit, inOrder, resultKey, SHAREABLE_KEY, tryOnPrompt } from "@/lib/outfit";
import { byColour, goesWellWith, mostVersatile, outfitCount } from "@/lib/insights";
import { dayKey, planWeek, weekFrom } from "@/lib/planner";
import { PINS, pinById, recreate, searchPins } from "@/lib/pins";
import { keepMainShapes } from "@/lib/segment";
import { sampleDetails, sampleLooks, startingCollections } from "@/lib/samples";
import { addRating, describeOutfit, FEATURES, learned, predictLike, trainTaste, trust, type Rating } from "@/lib/taste";
import type { Category, Garment, Look, Occasion, Warmth } from "@/lib/types";

/** White 20×20 picture with a red square that has a white patch in the middle. */
function redSquare(): Pixels {
  const data = new Uint8ClampedArray(20 * 20 * 4).fill(255);
  for (let y = 5; y < 15; y++)
    for (let x = 5; x < 15; x++) {
      if (x >= 9 && x <= 10 && y >= 9 && y <= 10) continue;
      data.set([200, 30, 40, 255], (y * 20 + x) * 4);
    }
  return { data, width: 20, height: 20 };
}
const alpha = (p: Pixels, x: number, y: number) => p.data[(y * p.width + x) * 4 + 3];

const item = (id: string, category: Category, colour = "#222222", warmth: Warmth = 2, occasions: Occasion[] = ["Casual"], worn: string[] = []): Garment =>
  ({ id, name: id, category, colour, warmth, occasions, styles: [], worn, image: new Blob(), aspect: 1, createdAt: 0 });
const req = { occasion: "Casual" as Occasion, temperature: 21, rain: false, today: "2026-12-30" };

describe("background removal", () => {
  it("clears the background but keeps same-coloured details inside the garment", () => {
    const out = removeBackground(redSquare());
    expect(alpha(out, 0, 0)).toBe(0);
    expect(alpha(out, 7, 7)).toBe(255);
    expect(alpha(out, 9, 9)).toBe(255);
  });
  it("finds the garment's box and main colour", () => {
    const out = removeBackground(redSquare());
    expect(visibleBox(out)).toEqual({ x: 5, y: 5, w: 10, h: 10 });
    expect(mainColour(out).map(Math.round)).toEqual([200, 30, 40]);
  });
});

describe("stylist", () => {
  it("rates neutrals and close hues above clashes", () => {
    expect(harmony("#ffffff", "#c81e28")).toBeGreaterThan(harmony("#c81e28", "#1ec83c"));
  });
  it("maps temperature to clothing weight", () => {
    expect([32, 20, 8].map(warmthFor)).toEqual([1, 2, 3]);
  });
  it("suggests nothing when a full outfit isn't possible", () => {
    expect(suggest([item("t", "Top"), item("s", "Shoes")], req)).toEqual([]);
  });
  it("prefers clothes tagged for the occasion", () => {
    const closet = [item("party", "Dress", "#222222", 2, ["Party"]), item("casual", "Dress")];
    expect(suggest(closet, req)[0].items[0].id).toBe("casual");
    expect(suggest(closet, { ...req, occasion: "Party" })[0].items[0].id).toBe("party");
  });
  it("respects the chosen aesthetic and mood", () => {
    const old = { ...item("old", "Dress"), styles: ["Old Money" as const] }, soft = { ...item("soft", "Dress"), styles: ["Coquette" as const] };
    expect(suggest([old, soft], { ...req, aesthetics: ["Coquette"] })[0].items[0].id).toBe("soft");
    expect(moodFit("#c45c7c", "Romantic")).toBeGreaterThan(moodFit("#222222", "Romantic"));
    expect(moodFit("#222222", "Confident")).toBeGreaterThan(moodFit("#e8dcc4", "Confident"));
  });
  it("shows different clothes in each suggestion", () => {
    const closet = ["a", "b", "c"].map((x) => item(x, "Dress")).concat(item("s1", "Shoes"), item("s2", "Shoes"));
    expect(new Set(variety(suggest(closet, req), 3).map((s) => s.items[0].id)).size).toBe(3);
  });
  it("adds a jacket only when it's cold", () => {
    const closet = [item("d", "Dress"), item("j", "Jacket")];
    const has = (t: number) => suggest(closet, { ...req, temperature: t })[0].items.some((i) => i.id === "j");
    expect([has(10), has(30)]).toEqual([true, false]);
  });
  it("rests clothes worn recently", () => {
    const closet = [item("yesterday", "Dress", "#222222", 2, ["Casual"], ["2026-12-29"]), item("rested", "Dress")];
    expect(suggest(closet, req)[0].items[0].id).toBe("rested");
  });
});

describe("outfit rules", () => {
  const all = [item("top", "Top"), item("top2", "Top"), item("jeans", "Bottom"), item("dress", "Dress"), item("shoes", "Shoes"), item("coat", "Jacket")];
  const get = (id: string) => all.find((g) => g.id === id)!;
  const wear = (...ids: string[]) => ids.map(get).reduce(addToOutfit, [] as Garment[]);
  const names = (l: Garment[]) => l.map((g) => g.id);

  it("keeps one item per category", () => expect(names(wear("top", "top2"))).toEqual(["top2"]));
  it("swaps a top and bottom for a dress, and back", () => {
    expect(names(wear("shoes", "top", "jeans", "dress"))).toEqual(["shoes", "dress"]);
    expect(names(wear("dress", "top"))).toEqual(["top"]);
  });
  it("gives the same outfit the same name, whatever order it was picked in", () => {
    expect(names(inOrder(wear("coat", "shoes", "top", "jeans")))).toEqual(["jeans", "top", "coat", "shoes"]);
    expect(resultKey("nia", wear("shoes", "top"))).toBe(resultKey("nia", wear("top", "shoes")));
    expect(resultKey("nia", wear("top"))).not.toBe(resultKey("maya", wear("top")));
  });
  it("only publishes results without anything personal in them", () => {
    const sample = { ...item("s-plum-dress", "Dress"), sample: true };
    expect(SHAREABLE_KEY.test(resultKey("nia", [sample]))).toBe(true);
    expect(SHAREABLE_KEY.test(resultKey("me-1a2b3c4d", [sample]))).toBe(false);
    expect(SHAREABLE_KEY.test(resultKey("nia", [item("5f0c", "Dress")]))).toBe(false);
    expect(SHAREABLE_KEY.test("nia__s-x/../../secret")).toBe(false);
  });
  it("tells the AI what each picture is and what to keep", () => {
    const p = tryOnPrompt([{ name: "Red tartan skirt", category: "Bottom", aspect: 1.32 }, { name: "Tweed cap", category: "Accessory", aspect: 1 }], true);
    expect(p).toContain("image 2: red tartan skirt, knee length; image 3: tweed cap on the head");
    expect(p).toContain("keep the beige top");
    expect(p).toContain("Keep the feet bare");
    expect(tryOnPrompt([{ name: "Boots", category: "Shoes", aspect: 1 }], false)).not.toContain("beige");
  });
});

describe("finding the subject", () => {
  const mask = (w: number, on: (x: number, y: number) => boolean) => Uint8ClampedArray.from({ length: w * w }, (_, p) => (on(p % w, Math.floor(p / w)) ? 255 : 0));
  it("drops specks but keeps both shoes", () => {
    const out = keepMainShapes(mask(40, (x, y) => (y > 5 && y < 30 && ((x > 4 && x < 14) || (x > 22 && x < 32))) || (x === 38 && y === 38)), 40);
    expect([out[10 * 40 + 8], out[10 * 40 + 26], out[38 * 40 + 38]]).toEqual([255, 255, 0]);
  });
});

describe("inspiration", () => {
  it("searches by colour, occasion and aesthetic together", () => {
    expect(searchPins("pink party", "Coquette").length).toBeGreaterThan(1);
    expect(searchPins("pink party", "Coquette").every((x) => x.styles.includes("Coquette"))).toBe(true);
    expect(searchPins("spaceship", "All")).toEqual([]);
  });
  it("recreates a photo only from clothes that are close in colour", () => {
    const pin = pinById.get("zi5QQl26vaM")!;
    const got = recreate(pin, [item("black", "Jacket", "#151515"), item("white", "Jacket", "#ffffff"), item("cream", "Bottom", "#f0e8d8")]);
    expect(got.map((g) => g.id)).toEqual(["black"]);
  });
  it("has no broken links between collections, looks and photos", () => {
    expect(new Set(PINS.map((x) => x.id)).size).toBe(PINS.length);
    const looks = new Set(sampleLooks().map((l) => l.id));
    for (const c of startingCollections(true)) {
      expect(pinById.has(c.coverPin!)).toBe(true);
      expect(c.pinIds.every((x) => pinById.has(x))).toBe(true);
      expect(c.lookIds.every((x) => looks.has(x))).toBe(true);
    }
  });
});

describe("planning the week", () => {
  const days = weekFrom(new Date(2026, 11, 28)); // a Monday
  const look = (id: string, occasion: Occasion, garmentIds: string[]): Look => ({ id, name: id, occasion, garmentIds, favourite: false, createdAt: 0 });
  const looks = [look("lecture", "College", ["a"]), look("desk", "Office", ["b"]), look("dinner", "Date Night", ["c"]), look("market", "Casual", ["d"]), look("dance", "Party", ["e"])];
  it("crosses into the new year correctly", () => expect(days.map(dayKey).slice(3, 5)).toEqual(["2026-12-31", "2027-01-01"]));
  it("fills empty days, keeps chosen ones and never repeats two days running", () => {
    const plan = planWeek(looks, days, { "2026-12-29": "dance" }), ids = days.map((d) => plan[dayKey(d)]);
    expect(ids[1]).toBe("dance");
    expect(ids.every(Boolean)).toBe(true);
    expect(ids.every((id, i) => id !== ids[i + 1])).toBe(true);
    expect(new Set(ids).size).toBe(5);
    expect(["lecture", "desk", "market"]).toContain(ids[0]);
  });
  it("replaces a look that was deleted, and copes with none", () => {
    expect(planWeek(looks, days, { "2026-12-28": "gone" })["2026-12-28"]).not.toBe("gone");
    expect(planWeek([], days, {})).toEqual({});
  });
});

describe("closet insights", () => {
  const closet = [item("t1", "Top"), item("t2", "Top", "#ffffff"), item("b", "Bottom", "#c02020"), item("d", "Dress", "#111111"), item("s", "Shoes", "#111111")];
  it("counts outfits", () => expect(outfitCount(closet)).toBe(3));
  it("puts neutrals before colours", () => expect(byColour([closet[2], closet[1], closet[3]]).map((g) => g.id)).toEqual(["t2", "d", "b"]));
  it("ranks clothing by how much it goes with", () => expect(mostVersatile(closet, 9).map((v) => v.garment.id)).not.toContain("s"));
  it("only suggests what's missing", () => {
    const kinds = (o: Garment[]) => new Set(goesWellWith(o, closet, 9).map((g) => g.category));
    expect(kinds([closet[0]])).toEqual(new Set(["Bottom", "Shoes"]));
    expect(kinds([closet[3]])).toEqual(new Set(["Shoes"]));
  });
});

describe("learning someone's taste", () => {
  const closet = sampleDetails() as Garment[], get = (id: string) => closet.find((g) => g.id === `s-${id}`)!;
  const pink = [["rose-shirt-dress"], ["black-puff-dress", "leather-jacket"], ["pink-trousers", "striped-shirt"], ["berry-tee", "tulle-skirt"]].map((l) => l.map(get));
  const dark = [["ditsy-midi-dress"], ["black-roll-neck", "bootcut-jeans"], ["navy-satin-blouse", "green-trousers"], ["black-roll-neck", "zip-skirt"]].map((l) => l.map(get));
  const model = trainTaste([...[pink[0], pink[2], pink[3]].reduce((r, o) => addRating(r, o, true), [] as Rating[]), ...dark.reduce((r, o) => addRating(r, o, false), [] as Rating[])]);

  it("describes every outfit with numbers from 0 to 1", () => {
    for (const o of [...pink, ...dark]) {
      const x = describeOutfit(o);
      expect(x.length).toBe(FEATURES.length);
      expect(x.every((v) => v >= 0 && v <= 1)).toBe(true);
    }
  });
  it("prefers outfits like the loved ones, even unseen ones", () => {
    expect(predictLike(model, [get("plum-dress")])).toBeGreaterThan(predictLike(model, [get("printed-blouse"), get("checked-trousers")]));
    expect(learned(model).likes).toContain("pinks and reds");
  });
  it("has no opinion before any ratings, and earns trust slowly", () => {
    const none = trainTaste([]);
    expect(predictLike(none, pink[0])).toBe(0.5);
    expect(trust(none)).toBe(0);
    expect(trust(model)).toBeLessThan(0.7);
  });
  it("keeps only the latest opinion of an outfit", () => {
    const list = addRating(addRating([], pink[0], true), pink[0], false);
    expect(list.map((r) => r.liked)).toEqual([false]);
  });
});

describe("moving a closet", () => {
  it("refuses a file whose picture isn't a picture", () => {
    expect(() => unpack({ image: { $picture: "data:text/html;base64,PGI+" } })).toThrow("damaged");
    expect(() => unpack({ image: { $picture: "https://example.com/a.png" } })).toThrow("damaged");
  });
  it("keeps ordinary values exactly", async () => {
    const value = { a: [1, "two", null, { b: true }], worn: ["2026-12-30"] };
    expect(unpack(JSON.parse(JSON.stringify(await pack(value))))).toEqual(value);
  });
});
