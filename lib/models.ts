/** People to try clothes on, in plain base layers so any outfit can go on top. */
export interface Model { id: string; label: string; alt: string }

export const MODELS: Model[] = [
  { id: "maya", label: "Curvy", alt: "Curvy model with long wavy brown hair" },
  { id: "nia", label: "Plus size", alt: "Plus-size model with curly black hair" },
  { id: "ruby", label: "Petite", alt: "Petite model with a short auburn bob" },
];
export const modelById = new Map(MODELS.map((m) => [m.id, m]));
export const modelUrl = (m: Pick<Model, "id">) => `/models/people/${m.id}.jpg`;
