"use client";
import { modelUrl, type Model } from "@/lib/models";

export function ModelPhoto({ model, alt }: { model: Model; alt?: string }) {
  return (
    <span className="model-photo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={modelUrl(model)} alt={alt ?? model.alt} draggable={false} />
    </span>
  );
}
