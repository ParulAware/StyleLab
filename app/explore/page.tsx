"use client";
import { Bookmark, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CollectDialog } from "@/components/collect";
import { useStore } from "@/components/store";
import { BlobImage, Chips, Dialog, Photo } from "@/components/ui";
import { pinById, pinLink, recreate, searchPins, type Pin } from "@/lib/pins";
import { AESTHETICS } from "@/lib/types";

export default function Explore() {
  const { ready, collections, garments } = useStore();
  const [query, setQuery] = useState("");
  const [style, setStyle] = useState("All");
  const [open, setOpen] = useState<Pin>();
  const [saving, setSaving] = useState<string>();

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    setQuery(q.get("q") ?? "");
    setOpen(pinById.get(q.get("pin") ?? ""));
  }, []);

  const pins = searchPins(query, style);
  const saved = (id: string) => collections.some((c) => c.pinIds.includes(id));
  const matches = open ? recreate(open, garments) : [];

  if (!ready) return <main className="page" aria-busy="true" />;
  return (
    <main className="page">
      <div className="title-row"><h1>Explore</h1>
        <label className="search big"><Search size={19} aria-hidden /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “pink party” or “camel coat”" aria-label="Search inspiration" /></label>
      </div>
      <div className="filters"><Chips scroll label="Aesthetic" options={["All", ...AESTHETICS]} value={style} onChange={setStyle} /></div>
      {pins.length ? (
        <div className="masonry feed">
          {pins.map((x) => (
            <figure key={x.id} className="pin">
              <button className="pin-open" onClick={() => setOpen(x)} aria-label={`Open ${x.title}`}><Photo pin={x} sizes="(max-width: 860px) 50vw, 300px" /></button>
              <button className="pin-save" aria-pressed={saved(x.id)} aria-label={`Save ${x.title}`} onClick={() => setSaving(x.id)}><Bookmark size={18} strokeWidth={1.8} fill={saved(x.id) ? "currentColor" : "none"} /></button>
              <figcaption>{x.title}</figcaption>
            </figure>
          ))}
        </div>
      ) : <div className="empty"><h2>No photos match that</h2><p>Try a colour, a season or an occasion, or clear the search.</p><button className="btn" onClick={() => { setQuery(""); setStyle("All"); }}>Clear search</button></div>}

      {open && (
        <Dialog title={open.title} onClose={() => setOpen(undefined)}>
          <div className="detail">
            <div className="stack"><Photo pin={open} sizes="(max-width: 860px) 100vw, 420px" />
              <p className="note">Photo by <a href={pinLink(open)} target="_blank" rel="noreferrer">{open.by}</a> on Unsplash</p></div>
            <div className="stack">
              <div className="tags">{open.styles.map((s) => <button key={s} className="tag" onClick={() => { setStyle(s); setQuery(""); setOpen(undefined); }}>{s}</button>)}</div>
              <button className="btn" onClick={() => setSaving(open.id)}><Bookmark size={17} aria-hidden fill={saved(open.id) ? "currentColor" : "none"} /> {saved(open.id) ? "Saved" : "Save to a collection"}</button>
              <h3>Recreate it from your closet</h3>
              {matches.length ? (
                <>
                  <ul className="item-list">{matches.map((g) => <li key={g.id}><BlobImage blob={g.image} alt="" /><span>{g.name}</span></li>)}</ul>
                  <Link className="btn primary" href={`/try-on?items=${matches.map((g) => g.id).join(",")}`}>Try {matches.length === 1 ? "it" : "them"} on</Link>
                </>
              ) : <p className="note">Nothing you own is close to this yet.</p>}
            </div>
          </div>
        </Dialog>
      )}
      {saving && <CollectDialog kind="pin" id={saving} onClose={() => setSaving(undefined)} />}
    </main>
  );
}
