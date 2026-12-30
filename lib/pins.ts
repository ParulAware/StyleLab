import { colourGap } from "./colour";
import type { Aesthetic, Category, Garment, Occasion } from "./types";

/**
 * Inspiration photos from Unsplash, loaded from Unsplash's own servers.
 * Licence: https://unsplash.com/license
 */
export interface Pin {
  id: string; // Unsplash photo id, also used in the link back
  file: string;
  by: string;
  aspect: number; // height / width
  title: string;
  alt: string;
  styles: Aesthetic[];
  occasions: Occasion[];
  season: "Summer" | "Winter" | "Any";
  words: string; // extra search words
  /** What to look for in the user's closet to recreate it. */
  pieces: { category: Category; colour: string }[];
}

const p = (id: string, file: string, by: string, aspect: number, title: string, alt: string, styles: Aesthetic[], occasions: Occasion[],
  season: Pin["season"], words: string, pieces: [Category, string][]): Pin =>
  ({ id, file, by, aspect, title, alt, styles, occasions, season, words, pieces: pieces.map(([category, colour]) => ({ category, colour })) });

export const PINS: Pin[] = [
  p("K0DxxljcRv0", "1571513800374-df1bbe650e56", "Aiony Haust", 1.5, "Ivory tailoring", "Woman in an ivory blazer holding a dried flower", ["Minimal Chic", "Old Money"], ["Office", "Date Night"], "Any", "blazer cream beige gold suit", [["Jacket", "#d8c49a"], ["Top", "#e8dcc4"], ["Bottom", "#d8c49a"]]),
  p("oZPl_VoqTTw", "1669573929590-4806c8ffd3e6", "Andrey K", 1.5, "Porch florals", "Woman in a long pink printed dress on a white porch", ["Coquette", "Casual"], ["Casual", "Vacation"], "Summer", "pink maxi dress floral", [["Dress", "#c45c9c"], ["Shoes", "#f0ece4"]]),
  p("vj-_S20w04o", "1618244972963-dbee1a7edc95", "The AW Creative Digital Marketing", 1.5, "Camel over sage", "Woman with a camel coat over a sage knit set", ["Old Money", "Minimal Chic"], ["Office", "College"], "Winter", "coat green knit skirt brown", [["Jacket", "#b98250"], ["Top", "#7c7a5c"], ["Bottom", "#7c7a5c"]]),
  p("CCx6Fz_CmOI", "1539109136881-3be0616acf4b", "Alexi Romano", 1.5, "Blue on blue", "Woman in a pale blue coat outside Milan Cathedral", ["Street Style"], ["Vacation", "Casual"], "Winter", "coat scarf pink bag boots layers milan", [["Jacket", "#7f9cc4"], ["Bottom", "#4a6a90"], ["Shoes", "#e8e8e8"], ["Bag", "#c99090"]]),
  p("luT3kSMXwRA", "1779406978943-59f2a0cebee4", "ola szkolda", 1.5, "Cloud of tulle", "Woman in a pale pink tulle dress on a hill", ["Coquette"], ["Party", "Date Night"], "Summer", "pink dress romantic soft", [["Bottom", "#e6c9c8"], ["Top", "#f0e0dc"]]),
  p("TOwnnE3u-6I", "1779406273900-a1b06ffafb10", "ola szkolda", 1.5, "One long black line", "Woman in a black roll neck dress with a gold belt", ["Minimal Chic", "Old Money"], ["Office", "Date Night", "Party"], "Winter", "black dress boots gold belt", [["Dress", "#1c1a1c"], ["Shoes", "#1c1a1c"]]),
  p("sg_gRhbYXhc", "1542295669297-4d352b042bca", "Oleg Ivanov", 1.5, "Red ditsy slip", "Smiling woman in a red floral dress", ["Casual", "Coquette"], ["Casual", "Vacation"], "Summer", "red dress floral sun", [["Dress", "#c0392f"]]),
  p("HlVjI5WmoQY", "1613915617430-8ab0fd7c6baf", "Chyntia Juls", 1.25, "Borrowed blazer", "Black and white photo of a woman in an oversized blazer", ["Minimal Chic", "Street Style"], ["Office", "Party"], "Any", "grey black trousers monochrome crop", [["Jacket", "#6c6c6c"], ["Top", "#1a1a1a"], ["Bottom", "#1a1a1a"]]),
  p("tcVH_BwHtrc", "1598532163257-ae3c6b2524b6", "Irene Kredenets", 1.25, "The woven tote", "Brown woven leather bag with a gold chain", ["Old Money", "Minimal Chic"], ["Office", "Casual"], "Any", "bag brown leather tan accessory", [["Bag", "#8c4a2c"]]),
  p("x_-RxRtf1lc", "1754299257780-71fd1f741cf2", "Marcin Sajur", 1.5, "Garden party", "Woman in a pink floral ruffled dress and pink sunglasses", ["Coquette"], ["Party", "Date Night", "Vacation"], "Summer", "pink rose ruffle dress basket bag", [["Dress", "#d9a0a4"], ["Bag", "#b08a58"]]),
  p("RSc2fWHs12o", "1684283377169-e3dcfec7790c", "Ali Pazani", 1.25, "Off-duty puffer", "Woman in sunglasses, a polo and a patterned puffer", ["Street Style"], ["Casual", "College"], "Winter", "puffer jacket green polo white sporty", [["Jacket", "#5a5c60"], ["Top", "#dcdcd4"], ["Bottom", "#1f4a40"]]),
  p("5KZc_2tsayo", "1653875842174-429c1b467548", "Renata K. Needham", 1.44, "Courtyard neutrals", "Woman in a hat, white blouse and camel coat", ["Old Money"], ["Office", "Vacation", "Date Night"], "Any", "beige hat white blouse trousers coat", [["Jacket", "#b48c64"], ["Top", "#f4f2f0"], ["Bottom", "#cdb6a4"], ["Accessory", "#5c3c2c"]]),
  p("2tR1Cobdpas", "1712212996332-e1a85040f649", "Polina Kuzovkova", 1.5, "By the water", "Woman in a floral dress walking in the sea", ["Casual"], ["Vacation"], "Summer", "beach floral dress yellow", [["Dress", "#c0b090"]]),
  p("bR9x1aY1uqE", "1709920694639-81d640bc472f", "Amirhossein Soltani", 1.5, "Cable and denim", "Woman in a black cable knit sitting on steps", ["Minimal Chic", "Casual"], ["College", "Casual"], "Winter", "black knit jumper jeans sweater", [["Top", "#1b1c1f"], ["Bottom", "#22242a"]]),
  p("0huyyKJ2Iog", "1578432156830-0ca0d7913b7f", "Olena Bohovyk", 1.5, "Green, louder", "Woman in a bright green blazer and dark sunglasses", ["Street Style"], ["Party", "Date Night"], "Any", "green blazer leopard sunglasses satin", [["Jacket", "#5a8a30"], ["Shoes", "#5a4a34"]]),
  p("mJmxnpJTr8w", "1582738509941-360b28c941ea", "Graca Assane", 1.51, "Golden hour stripes", "Woman in a striped strapless maxi dress at sunset", ["Casual"], ["Vacation"], "Summer", "stripe maxi dress hat beach white", [["Dress", "#d8c4c0"], ["Accessory", "#d8b890"]]),
  p("OVS3rqXq9gg", "1601762603339-fd61e28b698a", "Alireza Dolati", 1.5, "Slate trench", "Woman in a grey belted trench coat", ["Minimal Chic"], ["Office"], "Winter", "grey coat belt", [["Jacket", "#666c76"]]),
  p("k2btiivnV3Q", "1614339804578-8e82dd7f3174", "Adalia Botha", 1.49, "Tied at the back", "Back view of a woman in a pink printed dress", ["Coquette", "Casual"], ["Date Night", "Casual"], "Summer", "pink dress bow low back", [["Dress", "#d08aa0"]]),
  p("GrUNiwBsAGg", "1589351189946-b8eb5e170ba6", "Ilya Mirnyy", 1.5, "Shirt, half on", "Woman with a white shirt off the shoulders and black trousers", ["Street Style", "Minimal Chic"], ["Casual", "College"], "Any", "white shirt black trousers sunglasses", [["Top", "#eceae6"], ["Bottom", "#1a1a1c"]]),
  p("AhBR8UGvsGU", "1539533018447-63fcce2678e3", "Bundo Kim", 1.5, "The wrap coat", "Woman in a belted camel coat and black roll neck", ["Old Money", "Minimal Chic"], ["Office", "College", "Date Night"], "Winter", "camel coat black roll neck brown", [["Jacket", "#a9743c"], ["Top", "#17171a"], ["Bottom", "#17171a"]]),
  p("YxzLJpy47Nc", "1717835558722-c823016e6c57", "Miikka Luotio", 1.5, "Lemon light", "Woman in a flowing yellow dress in an archway", ["Casual"], ["Vacation", "Date Night"], "Summer", "yellow dress city break", [["Bottom", "#c89a30"], ["Bag", "#1c1c1c"]]),
  p("qUp0UsT89BY", "1580478491436-fd6a937acc9e", "Nicolas Ladino Silva", 1.51, "Oxblood and check", "Person in a burgundy blazer, checked trousers and black gloves", ["Street Style", "Old Money"], ["Party"], "Winter", "red burgundy blazer checked trousers gloves", [["Jacket", "#5c1420"], ["Bottom", "#6a5a44"]]),
  p("zi5QQl26vaM", "1654512697681-8434b50096dd", "Ivan Kazlouskij", 1.25, "The black suit", "Woman in a black suit sitting on a stool", ["Minimal Chic"], ["Office", "Party"], "Any", "black blazer trousers suit", [["Jacket", "#1a1816"], ["Bottom", "#1a1816"]]),
  p("P1CPu_4lo5E", "1609741873312-7ce5ae7c56b4", "Олег Мороз", 1.5, "Rose gown", "Woman in a long pink off-shoulder gown", ["Coquette"], ["Party"], "Summer", "pink gown long dress romantic", [["Dress", "#e4a8b8"]]),
  p("kN2R9ZEoUAo", "1601324389523-cb9bd3853025", "Vicky Hladynets", 1.5, "Saturday blazer", "Woman in a checked blazer walking in the city", ["Casual", "Street Style"], ["Casual", "College"], "Any", "checked blazer white tee grey", [["Jacket", "#8c8088"], ["Top", "#f0f0f0"]]),
  p("FZCubrqYZ-0", "1611747582190-feff22542ba1", "Vladimir Yelizarov", 1.33, "Winter white", "Woman in a white coat, hat and boots in the snow", ["Old Money", "Coquette"], ["Party", "Vacation"], "Winter", "white coat hat snow boots", [["Jacket", "#f2f2f4"], ["Accessory", "#f0f0f0"], ["Shoes", "#f0f0f0"]]),
  p("2UTk-Nip5aM", "1590330297626-d7aff25a0431", "Mike Von", 1.5, "Track set, white trainers", "Woman in a dark track set and white trainers", ["Street Style", "Casual"], ["Casual", "College"], "Any", "tracksuit black trainers sneakers sporty", [["Top", "#1c1e1e"], ["Bottom", "#1c1e1e"], ["Shoes", "#f0f0f0"]]),
  p("o65-HVetXJ4", "1664187284276-2f3254cdc7dc", "Joseph Bobadilla", 1.5, "Little black bag", "Small black leather handbag in strong sunlight", ["Minimal Chic", "Old Money"], ["Office", "Date Night"], "Any", "bag black leather accessory", [["Bag", "#17171a"]]),
  p("RvYwaBjo83M", "1616847220575-31b062a4cd05", "Vic Domic", 1.5, "Baker boy", "Woman in a long dark coat, cap and white trainers", ["Street Style"], ["Casual", "College"], "Winter", "coat cap hat black trainers", [["Jacket", "#3a3a40"], ["Top", "#17171a"], ["Accessory", "#2a2a30"]]),
  p("nRLKP9saBLQ", "1595155242986-634d2185ab55", "Alexander Jawfox", 1.25, "After dark", "Woman in a dramatic pink dress on black", ["Coquette"], ["Party"], "Any", "pink fuchsia dress evening", [["Dress", "#b02c60"]]),
  p("DsKcWDk6NEU", "1618333452884-5c8d211ed2ad", "The AW Creative Digital Marketing", 1.5, "Coat weather", "Woman in a camel coat leaning on a white column", ["Old Money"], ["Office", "Date Night"], "Winter", "camel coat green knit heels brown", [["Jacket", "#a8723c"], ["Top", "#7e8068"], ["Bottom", "#7e8068"], ["Shoes", "#c09870"]]),
];

export const pinById = new Map(PINS.map((x) => [x.id, x]));
export const pinUrl = (pin: Pick<Pin, "file">, width: number) => `https://images.unsplash.com/photo-${pin.file}?auto=format&fit=max&q=78&w=${width}`;
export const pinLink = (pin: Pick<Pin, "id">) => `https://unsplash.com/photos/${pin.id}?utm_source=stylelab&utm_medium=referral`;

/** Every word typed has to match something about the photo. */
export function searchPins(query: string, style: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return PINS.filter((x) => {
    if (style !== "All" && !x.styles.includes(style as Aesthetic)) return false;
    const text = [x.title, x.alt, x.words, x.season, ...x.styles, ...x.occasions].join(" ").toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

/** The closest thing in the closet for each piece in the photo, if it's close enough. */
export function recreate(pin: Pin, closet: Garment[]): Garment[] {
  return pin.pieces.flatMap(({ category, colour }) => {
    const best = closet.filter((g) => g.category === category).sort((a, b) => colourGap(a.colour, colour) - colourGap(b.colour, colour))[0];
    return best && colourGap(best.colour, colour) < 0.3 ? [best] : [];
  });
}
