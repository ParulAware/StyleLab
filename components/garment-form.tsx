"use client";
import { ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { prepareGarment } from "@/lib/image";
import { AESTHETICS, CATEGORIES, OCCASIONS, type Aesthetic, type Category, type Garment, type Occasion, type Warmth } from "@/lib/types";
import { useStore } from "./store";
import { BlobImage, Chips, Dialog, MultiChips } from "./ui";

const WARMTH = ["Hot days", "Mild days", "Cold days"] as const;

export function GarmentForm({ garment, onClose }: { garment?: Garment; onClose(): void }) {
  const { saveGarment, say } = useStore();
  const [file, setFile] = useState<File>();
  const [cut, setCut] = useState(true);
  const [busy, setBusy] = useState(false);
  const [picture, setPicture] = useState<{ image: Blob; aspect: number } | undefined>(garment);
  const [name, setName] = useState(garment?.name ?? "");
  const [category, setCategory] = useState<Category>(garment?.category ?? "Top");
  const [colour, setColour] = useState(garment?.colour ?? "#c9a0a4");
  const [warmth, setWarmth] = useState<Warmth>(garment?.warmth ?? 2);
  const [occasions, setOccasions] = useState<Occasion[]>(garment?.occasions ?? ["Casual"]);
  const [styles, setStyles] = useState<Aesthetic[]>(garment?.styles ?? []);
  const [error, setError] = useState("");
  const run = useRef(0);

  useEffect(() => {
    if (!file) return;
    const id = ++run.current;
    setBusy(true);
    setError("");
    prepareGarment(file, cut).then((p) => {
      if (id !== run.current) return;
      if (!p) return setError("No clothing was found in that photo. Try another, or keep the background.");
      setPicture(p);
      setColour(p.colour);
    }).catch((e: Error) => { if (id === run.current) setError(e.message); })
      .finally(() => { if (id === run.current) setBusy(false); });
  }, [file, cut]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!picture) return setError("Choose a photo first.");
    if (!name.trim()) return setError("Give it a name.");
    if (!occasions.length) return setError("Pick at least one occasion.");
    try {
      await saveGarment({
        id: garment?.id ?? crypto.randomUUID(), name: name.trim(), category, colour, warmth, occasions, styles,
        image: picture.image, aspect: picture.aspect, worn: garment?.worn ?? [], sample: garment?.sample,
        createdAt: garment?.createdAt ?? Date.now(),
      });
      say(garment ? "Changes saved" : "Added to your closet");
      onClose();
    } catch {
      setError("It couldn't be saved. Your browser may be out of storage.");
    }
  }

  return (
    <Dialog title={garment ? "Edit item" : "Add clothes"} onClose={onClose}>
      <form onSubmit={save} className="garment-form">
        <div className="stack">
          <label className="drop" aria-busy={busy}>
            {picture ? <BlobImage blob={picture.image} alt="Preview" /> : <span><ImagePlus strokeWidth={1.3} size={34} aria-hidden />Choose a photo<small>Lay one item flat, or hang it up, with nothing else in the picture</small></span>}
            <input type="file" accept="image/*" aria-label="Photo of the item"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); if (!name) setName(f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ")); } }} />
          </label>
          <p className="note" role="status">{busy ? "Preparing your photo…" : picture ? "Tap the picture to change it" : ""}</p>
          {file && <label className="check"><input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} /> Remove background</label>}
        </div>
        <div className="fields">
          <label>Name<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>
          <div><span className="label">Type</span><Chips label="Type" options={CATEGORIES} value={category} onChange={setCategory} /></div>
          <div><span className="label">Good for</span><MultiChips label="Good for" options={OCCASIONS} value={occasions} onChange={setOccasions} /></div>
          <div><span className="label">Aesthetic</span><MultiChips label="Aesthetic" options={AESTHETICS} value={styles} onChange={setStyles} /></div>
          <div><span className="label">Wear it on</span><Chips label="Wear it on" options={WARMTH} value={WARMTH[warmth - 1]} onChange={(w) => setWarmth((WARMTH.indexOf(w) + 1) as Warmth)} /></div>
          <label className="colour">Main colour<input type="color" value={colour} onChange={(e) => setColour(e.target.value)} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>{garment ? "Save changes" : "Add to closet"}</button>
        </div>
      </form>
    </Dialog>
  );
}
