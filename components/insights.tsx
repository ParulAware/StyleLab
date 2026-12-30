"use client";
import Link from "next/link";
import { byColour, mostVersatile, outfitCount } from "@/lib/insights";
import type { Garment } from "@/lib/types";
import { BlobImage } from "./ui";

function Row({ title, note, items }: { title: string; note: string; items: { garment: Garment; detail?: string }[] }) {
  return (
    <section className="insight">
      <div><h2>{title}</h2><p className="note">{note}</p></div>
      <div className="insight-row">
        {items.map(({ garment: g, detail }) => (
          <Link key={g.id} className="piece" href={`/try-on?items=${g.id}`}><span className="piece-img"><BlobImage blob={g.image} alt="" /></span><span className="piece-name">{g.name}</span>{detail && <span className="piece-worn">{detail}</span>}</Link>
        ))}
      </div>
    </section>
  );
}

export function Insights({ garments }: { garments: Garment[] }) {
  const outfits = outfitCount(garments);
  const loved = garments.filter((g) => g.worn.length).sort((a, b) => b.worn.length - a.worn.length).slice(0, 4);
  const waiting = garments.filter((g) => !g.worn.length).slice(0, 4);
  const versatile = mostVersatile(garments, 4).filter((v) => v.goesWith > 0);
  const unworn = garments.filter((g) => !g.worn.length).length;
  return (
    <div className="insights">
      <p className="insight-lead">{garments.length} {garments.length === 1 ? "piece" : "pieces"}, {outfits.toLocaleString()} {outfits === 1 ? "outfit" : "outfits"}<span>Every top with every bottom, plus each dress, before shoes and layers.</span></p>
      <section>
        <h2>Your palette</h2>
        <div className="palette" role="img" aria-label="The colours in your closet, neutrals first">{byColour(garments).map((g) => <span key={g.id} title={g.name} style={{ background: g.colour }} />)}</div>
      </section>
      {versatile.length > 0 && <Row title="Hardest working" note="These go with the most other things you own." items={versatile.map((v) => ({ garment: v.garment, detail: `Goes with ${v.goesWith}` }))} />}
      {loved.length > 0 && <Row title="Most worn" note="Your real favourites." items={loved.map((g) => ({ garment: g, detail: g.worn.length === 1 ? "Worn once" : `Worn ${g.worn.length} times` }))} />}
      {waiting.length > 0 && <Row title="Waiting for a first wear" note={`${unworn} of ${garments.length} not worn yet. Choose one and style it.`} items={waiting.map((g) => ({ garment: g }))} />}
    </div>
  );
}
