export const CATEGORIES = ["Top", "Bottom", "Dress", "Jacket", "Shoes", "Bag", "Accessory"] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<Category, string> = {
  Top: "Tops", Bottom: "Bottoms", Dress: "Dresses", Jacket: "Jackets", Shoes: "Shoes", Bag: "Bags", Accessory: "Accessories",
};

export const OCCASIONS = ["Casual", "College", "Office", "Party", "Date Night", "Vacation"] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const AESTHETICS = ["Minimal Chic", "Old Money", "Coquette", "Street Style", "Casual"] as const;
export type Aesthetic = (typeof AESTHETICS)[number];

export const MOODS = ["Relaxed", "Confident", "Romantic", "Bold"] as const;
export type Mood = (typeof MOODS)[number];

/** 1 = hot days, 2 = mild, 3 = cold */
export type Warmth = 1 | 2 | 3;

export interface Garment {
  id: string;
  name: string;
  category: Category;
  colour: string; // hex
  warmth: Warmth;
  occasions: Occasion[];
  styles: Aesthetic[];
  image: Blob;
  aspect: number; // height / width
  worn: string[]; // yyyy-mm-dd
  sample?: boolean;
  createdAt: number;
}

export interface Look {
  id: string;
  name: string;
  occasion: Occasion;
  garmentIds: string[];
  /** The outfit on a person, made by the AI model. */
  aiPreview?: Blob;
  favourite: boolean;
  sample?: boolean;
  createdAt: number;
}

export interface Collection {
  id: string;
  name: string;
  coverPin?: string;
  lookIds: string[];
  pinIds: string[];
  createdAt: number;
}

export interface BodyPhoto { id: string; image: Blob; aspect: number }

export interface Profile {
  /** Outfits rated in the stylist, as numbers the taste model learns from. */
  ratings: { key: string; x: number[]; liked: boolean }[];
  name: string;
  avatar?: Blob;
  aesthetics: Aesthetic[];
  city: string;
  temperature: number;
  rain: boolean;
  /** Who to dress: a built-in model's id, or "me". */
  person: string;
  /** Looks chosen for coming days: yyyy-mm-dd to look id. */
  plan: Record<string, string>;
}
export const NEW_PROFILE: Profile = { name: "", aesthetics: [], city: "", temperature: 24, rain: false, person: "maya", plan: {}, ratings: [] };
