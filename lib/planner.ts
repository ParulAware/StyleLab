import type { Look, Occasion } from "./types";

export type Plan = Record<string, string>; // yyyy-mm-dd → look id

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Seven days, starting with the given one. */
export const weekFrom = (start: Date) => Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));

const WEEKDAY: Occasion[] = ["College", "Office", "Casual"], WEEKEND: Occasion[] = ["Casual", "Date Night", "Party", "Vacation"];

/** Fills only the empty days. Avoids repeating a look, or the same clothes two days running. */
export function planWeek(looks: Look[], days: Date[], plan: Plan): Plan {
  const next = { ...plan };
  const known = new Map(looks.map((l) => [l.id, l]));
  days.forEach((day, i) => {
    if (known.has(next[dayKey(day)]) || !looks.length) return;
    const suits = day.getDay() % 6 === 0 ? WEEKEND : WEEKDAY;
    const near = [i - 1, i + 1].flatMap((n) => (days[n] ? (known.get(next[dayKey(days[n])])?.garmentIds ?? []) : []));
    const score = (l: Look) =>
      -10 * days.filter((d) => next[dayKey(d)] === l.id).length
      - 3 * l.garmentIds.filter((g) => near.includes(g)).length
      + (suits.includes(l.occasion) ? 2 : 0) + (l.favourite ? 1 : 0);
    next[dayKey(day)] = [...looks].sort((a, b) => score(b) - score(a))[0].id;
  });
  return next;
}
