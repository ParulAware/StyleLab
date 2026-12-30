"use client";
import { pinById } from "@/lib/pins";
import type { Collection } from "@/lib/types";
import { useStore } from "./store";
import { LookCover, Photo } from "./ui";

export function CollectionCover({ collection: c }: { collection: Collection }) {
  const { looks, garmentMap } = useStore();
  const pin = pinById.get(c.coverPin ?? "") ?? pinById.get(c.pinIds[0]);
  if (pin) return <Photo pin={pin} alt="" ratio="4 / 5" sizes="(max-width: 860px) 50vw, 340px" />;
  const look = looks.find((l) => c.lookIds.includes(l.id));
  return look ? <LookCover look={look} garments={garmentMap} /> : <span className="board" />;
}
export const countText = (c: Collection) => {
  const parts = [c.lookIds.length && `${c.lookIds.length} ${c.lookIds.length === 1 ? "look" : "looks"}`, c.pinIds.length && `${c.pinIds.length} ${c.pinIds.length === 1 ? "photo" : "photos"}`].filter(Boolean);
  return parts.join(", ") || "Empty";
};
