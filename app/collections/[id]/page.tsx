"use client";
import { ArrowLeft, Check, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { countText } from "@/components/collection-cover";
import { useStore } from "@/components/store";
import { Dialog, LookCover, Photo } from "@/components/ui";
import { pinById, type Pin } from "@/lib/pins";

export default function CollectionPage() {
  const { ready, collections, looks, garmentMap, saveCollection, deleteCollection, say } = useStore();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [mode, setMode] = useState<"add" | "rename">();
  const [name, setName] = useState("");
  const c = collections.find((x) => x.id === id);

  if (!ready) return <main className="page" aria-busy="true" />;
  if (!c) return <main className="page"><div className="empty"><h1>Collection not found</h1><p>It may have been deleted.</p><Link className="btn" href="/collections">All collections</Link></div></main>;
  const mine = looks.filter((l) => c.lookIds.includes(l.id));
  const pins = c.pinIds.map((x) => pinById.get(x)).filter((x): x is Pin => Boolean(x));

  return (
    <main className="page">
      <Link className="back" href="/collections"><ArrowLeft size={17} aria-hidden /> Collections</Link>
      <div className="title-row"><div><h1>{c.name}</h1><p className="note">{countText(c)}</p></div>
        <div className="row"><button className="btn primary" onClick={() => setMode("add")}>Add looks</button><button className="btn" onClick={() => { setName(c.name); setMode("rename"); }}>Rename</button>
          <button className="btn quiet" onClick={async () => { if (confirm(`Delete "${c.name}"? The looks in it stay in My looks.`)) { router.push("/collections"); await deleteCollection(c.id); say("Collection deleted"); } }}>Delete</button></div>
      </div>
      {mine.length + pins.length ? (
        <div className="masonry feed mixed">
          {mine.map((l) => (
            <figure key={l.id} className="pin"><Link className="pin-open" href={`/looks?open=${l.id}`}><LookCover look={l} garments={garmentMap} /></Link>
              <button className="pin-save" aria-label={`Remove ${l.name}`} onClick={() => saveCollection({ ...c, lookIds: c.lookIds.filter((x) => x !== l.id) })}><X size={17} /></button><figcaption>{l.name}</figcaption></figure>
          ))}
          {pins.map((x) => (
            <figure key={x.id} className="pin"><Link className="pin-open" href={`/explore?pin=${x.id}`}><Photo pin={x} sizes="(max-width: 860px) 50vw, 300px" /></Link>
              <button className="pin-save" aria-label={`Remove ${x.title}`} onClick={() => saveCollection({ ...c, pinIds: c.pinIds.filter((y) => y !== x.id) })}><X size={17} /></button><figcaption>{x.title}</figcaption></figure>
          ))}
        </div>
      ) : <div className="empty"><h2>Nothing here yet</h2><p>Add looks you&apos;ve saved, or find photos in Explore.</p><div className="row"><button className="btn primary" onClick={() => setMode("add")}>Add looks</button><Link className="btn" href="/explore">Explore</Link></div></div>}

      {mode === "add" && (
        <Dialog title="Add looks" onClose={() => setMode(undefined)}>
          {looks.length ? (
            <div className="looks compact">
              {looks.map((l) => {
                const on = c.lookIds.includes(l.id);
                return <button key={l.id} className="look-pick" aria-pressed={on} onClick={() => saveCollection({ ...c, lookIds: on ? c.lookIds.filter((x) => x !== l.id) : [l.id, ...c.lookIds] })}><LookCover look={l} garments={garmentMap} />{on && <Check size={18} aria-hidden />}<span>{l.name}</span></button>;
              })}
            </div>
          ) : <p>You haven&apos;t saved any looks yet.</p>}
          <button className="btn primary" onClick={() => setMode(undefined)}>Done</button>
        </Dialog>
      )}
      {mode === "rename" && (
        <Dialog title="Rename collection" size="small" onClose={() => setMode(undefined)}>
          <form className="fields" onSubmit={async (e) => { e.preventDefault(); if (name.trim()) { await saveCollection({ ...c, name: name.trim() }); setMode(undefined); } }}>
            <label>Name<input data-focus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label><button className="btn primary">Save name</button>
          </form>
        </Dialog>
      )}
    </main>
  );
}
