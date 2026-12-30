"use client";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { pinUrl, type Pin } from "@/lib/pins";
import type { Garment, Look } from "@/lib/types";

export function BlobImage({ blob, alt, className }: { blob: Blob; alt: string; className?: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={alt} className={className} draggable={false} /> : null;
}

/** An Unsplash photo that keeps its space while loading. */
export function Photo({ pin, alt, sizes = "50vw", eager, ratio }: { pin: Pin; alt?: string; sizes?: string; eager?: boolean; ratio?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="photo" style={{ aspectRatio: ratio ?? `1 / ${pin.aspect}` }}>
      {failed ? <span className="photo-failed">{pin.title}</span> : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={pinUrl(pin, 700)} srcSet={[400, 700, 1100, 1600].map((w) => `${pinUrl(pin, w)} ${w}w`).join(", ")} sizes={sizes}
          alt={alt ?? pin.alt} loading={eager ? "eager" : "lazy"} onError={() => setFailed(true)} draggable={false} />
      )}
    </span>
  );
}

/** Clothes laid out together, like a stylist's board. */
export function Board({ items, label }: { items: Garment[]; label?: string }) {
  const has = (c: Garment["category"]) => items.some((g) => g.category === c);
  const shape = has("Dress") ? "dress" : has("Jacket") ? "layered" : "pair";
  return (
    <span className="board" data-shape={shape} role={label ? "img" : undefined} aria-label={label}>
      {items.map((g) => <span key={g.id} className="board-item" data-category={g.category}><BlobImage blob={g.image} alt="" /></span>)}
    </span>
  );
}

export function LookCover({ look, garments }: { look: Look; garments: Map<string, Garment> }) {
  const items = look.garmentIds.map((id) => garments.get(id)).filter((g): g is Garment => Boolean(g));
  if (look.aiPreview) return <span className="photo tall worn-look"><BlobImage blob={look.aiPreview} alt="" /></span>;
  if (items.length) return <Board items={items} />;
  return <span className="board" />;
}

export function Chips<T extends string>({ label, options, value, onChange, scroll }: {
  label: string; options: readonly T[]; value: string; onChange: (v: NoInfer<T>) => void; scroll?: boolean;
}) {
  return (
    <div className={`chips ${scroll ? "scroll" : ""}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" className="chip" aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  );
}

export function MultiChips<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly T[]; value: T[]; onChange: (v: T[]) => void;
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" className="chip" aria-pressed={value.includes(o)}
          onClick={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])}>{o}</button>
      ))}
    </div>
  );
}

export function Dialog({ title, onClose, children, size }: { title: string; onClose(): void; children: ReactNode; size?: "small" }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>("[data-focus]")?.focus(); // otherwise the Close button gets it
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} className={`dialog ${size ?? ""}`} aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog-body">
        <header><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button></header>
        {children}
      </div>
    </dialog>
  );
}
