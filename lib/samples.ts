import type { Aesthetic, Category, Collection, Garment, Look, Occasion, Warmth } from "./types";

/**
 * A real wardrobe to look around with before adding your own.
 * Photos: github.com/alexeygrigorev/clothing-dataset-small, free for any use. Backgrounds removed.
 */
type Row = [file: string, name: string, category: Category, colour: string, warmth: Warmth, aspect: number, occasions: Occasion[], styles: Aesthetic[]];
const M: Aesthetic = "Minimal Chic", O: Aesthetic = "Old Money", Q: Aesthetic = "Coquette", S: Aesthetic = "Street Style", C: Aesthetic = "Casual";

const ROWS: Row[] = [
  ["black-puff-dress", "Black puff-sleeve dress", "Dress", "#28292c", 2, 1.325, ["Party", "Date Night", "Office"], [M, Q]],
  ["rose-shirt-dress", "Rose shirt dress", "Dress", "#a9717d", 2, 1.265, ["Date Night", "Casual", "College"], [Q, M]],
  ["plum-dress", "Plum fitted dress", "Dress", "#631546", 2, 1.502, ["Office", "Party", "Date Night"], [O]],
  ["ivory-floral-dress", "Ivory floral dress", "Dress", "#d9d3d6", 1, 1.383, ["Vacation", "Casual", "Date Night"], [Q, C]],
  ["ditsy-midi-dress", "Ditsy print midi dress", "Dress", "#382f28", 2, 1.176, ["College", "Casual", "Date Night"], [O, Q]],
  ["floral-maxi-dress", "Midnight floral maxi", "Dress", "#524b5f", 1, 1.459, ["Vacation", "Party"], [Q, C]],
  ["brown-roll-neck", "Chocolate roll neck", "Top", "#483024", 3, 0.954, ["Casual", "College", "Office"], [O, M]],
  ["black-roll-neck", "Black roll neck", "Top", "#151618", 3, 1.046, ["Office", "College", "Date Night"], [M, O]],
  ["striped-shirt", "Cream striped shirt", "Top", "#e5ddcb", 2, 1.178, ["Office", "College", "Casual"], [O, M]],
  ["navy-satin-blouse", "Navy satin blouse", "Top", "#364376", 2, 1.156, ["Office", "Party", "Date Night"], [O]],
  ["printed-blouse", "Black printed blouse", "Top", "#20252e", 2, 0.977, ["Office", "Date Night", "Party"], [M, Q]],
  ["breton-tee", "Breton tee", "Top", "#81818e", 1, 1.12, ["Casual", "College", "Vacation"], [C, M]],
  ["berry-tee", "Berry tee", "Top", "#7c1e4b", 1, 1.009, ["Casual", "College"], [C, S]],
  ["black-blazer", "Black blazer", "Jacket", "#11131c", 2, 0.831, ["Office", "Party", "Date Night", "College"], [M, O, S]],
  ["leather-jacket", "Brown leather jacket", "Jacket", "#313031", 3, 0.845, ["Casual", "Party", "Date Night"], [S]],
  ["black-peacoat", "Black peacoat", "Jacket", "#111419", 3, 0.835, ["Office", "College", "Date Night"], [O, M]],
  ["quilted-jacket", "Quilted jacket", "Jacket", "#17191d", 3, 0.891, ["Casual", "College"], [O, C]],
  ["long-puffer", "Olive long puffer", "Jacket", "#665f58", 3, 1.178, ["Casual", "College"], [S, C]],
  ["bootcut-jeans", "Dark bootcut jeans", "Bottom", "#1a212a", 2, 1.402, ["Casual", "College", "Date Night"], [C, S, M]],
  ["checked-trousers", "Checked trousers", "Bottom", "#4d4743", 2, 1.723, ["Office", "College"], [O, S]],
  ["pink-trousers", "Rose trousers", "Bottom", "#c48d97", 2, 1.645, ["Casual", "College", "Date Night"], [Q, C]],
  ["green-trousers", "Bottle green trousers", "Bottom", "#122a2a", 2, 1.423, ["Office", "College"], [O, M]],
  ["wide-trousers", "Blue wide-leg trousers", "Bottom", "#354671", 1, 1.26, ["Vacation", "Casual", "Office"], [M, C]],
  ["tartan-skirt", "Red tartan skirt", "Bottom", "#5b262d", 3, 1.321, ["College", "Party", "Date Night"], [O, Q]],
  ["zip-skirt", "Black zip pencil skirt", "Bottom", "#25242b", 2, 1.471, ["Party", "Office", "Date Night"], [M, S]],
  ["brown-midi-skirt", "Brown A-line midi", "Bottom", "#503c2b", 2, 0.945, ["Office", "College", "Casual"], [O, M]],
  ["tulle-skirt", "Blush tulle skirt", "Bottom", "#c4aeab", 1, 1.046, ["Party", "Date Night"], [Q]],
  ["denim-maxi-skirt", "Denim maxi skirt", "Bottom", "#6b7b92", 2, 1.123, ["Casual", "College", "Vacation"], [S, C]],
  ["mustard-skirt", "Mustard pleated skirt", "Bottom", "#9e7c39", 1, 0.767, ["College", "Vacation", "Casual"], [C, O]],
  ["green-heels", "Emerald suede heels", "Shoes", "#3c5a36", 1, 1.588, ["Party", "Date Night", "Office"], [O, S]],
  ["suede-boots", "Suede ankle boots", "Shoes", "#242021", 3, 1.117, ["Casual", "College", "Office", "Date Night"], [M, S]],
  ["brown-mary-janes", "Brown Mary Janes", "Shoes", "#3b2616", 2, 1.054, ["College", "Casual", "Office"], [O, Q]],
  ["chelsea-boots", "Black Chelsea boots", "Shoes", "#232321", 3, 1.622, ["Casual", "College", "Office"], [M, S]],
  ["strappy-heels", "Strappy nude heels", "Shoes", "#7c6b55", 1, 1.522, ["Party", "Date Night", "Vacation"], [Q, M]],
  ["leopard-flats", "Leopard ballet flats", "Shoes", "#5a4a38", 1, 0.769, ["Casual", "Vacation", "College"], [S, Q]],
  ["rose-cap", "Dusty rose cap", "Accessory", "#b99b95", 1, 1.092, ["Casual", "Vacation"], [S, C]],
  ["cream-beanie", "Cream beanie", "Accessory", "#dcdcdc", 3, 0.868, ["Casual", "College"], [C, Q]],
  ["tweed-cap", "Tweed baker boy cap", "Accessory", "#5e5755", 3, 1.081, ["Casual", "College"], [O, S]],
];

/** The sample closet without its pictures, for tests and evaluation. */
export const sampleDetails = () => ROWS.map(([file, name, category, colour, warmth, aspect, occasions, styles]) => ({ id: `s-${file}`, name, category, colour, warmth, aspect, occasions, styles, worn: [] as string[], createdAt: 0 }));

export async function sampleGarments(): Promise<Garment[]> {
  return Promise.all(ROWS.map(async ([file, name, category, colour, warmth, aspect, occasions, styles], i) => {
    const res = await fetch(`/closet/${file}.webp`);
    if (!res.ok) throw new Error(`Sample picture missing: ${file}`);
    return { id: `s-${file}`, name, category, colour, warmth, aspect, occasions, styles, image: await res.blob(), worn: [], sample: true, createdAt: 1000 - i };
  }));
}

const look = (id: string, name: string, occasion: Occasion, items: string[], favourite: boolean, n: number): Look =>
  ({ id: `s-look-${id}`, name, occasion, garmentIds: items.map((i) => `s-${i}`), favourite, sample: true, createdAt: 1000 - n });

export const sampleLooks = (): Look[] => [
  look("library", "Library girl", "College", ["brown-roll-neck", "tartan-skirt", "brown-mary-janes", "tweed-cap"], true, 0),
  look("dinner", "Dinner at eight", "Date Night", ["rose-shirt-dress", "strappy-heels"], false, 1),
  look("monday", "Monday, but better", "Office", ["striped-shirt", "checked-trousers", "black-blazer", "suede-boots"], true, 2),
  look("riviera", "Three days by the sea", "Vacation", ["breton-tee", "wide-trousers", "leopard-flats"], false, 3),
  look("tulle", "Tulle after dark", "Party", ["black-roll-neck", "tulle-skirt", "green-heels"], false, 4),
];

export const startingCollections = (withSamples: boolean): Collection[] => {
  const c = (id: string, name: string, coverPin: string, looks: string[], pinIds: string[], n: number): Collection =>
    ({ id, name, coverPin, lookIds: withSamples ? looks.map((l) => `s-look-${l}`) : [], pinIds, createdAt: 1000 - n });
  return [
    c("summer", "Summer Looks", "sg_gRhbYXhc", ["riviera"], ["mJmxnpJTr8w", "oZPl_VoqTTw"], 0),
    c("winter", "Winter Fits", "AhBR8UGvsGU", ["monday"], ["FZCubrqYZ-0", "vj-_S20w04o"], 1),
    c("college", "College", "bR9x1aY1uqE", ["library"], ["kN2R9ZEoUAo"], 2),
    c("party", "Party", "0huyyKJ2Iog", ["tulle"], ["qUp0UsT89BY"], 3),
    c("vacation", "Vacation", "YxzLJpy47Nc", ["riviera"], ["2tR1Cobdpas"], 4),
    c("date", "Date Night", "x_-RxRtf1lc", ["dinner"], ["k2btiivnV3Q"], 5),
  ];
};
