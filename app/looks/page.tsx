"use client";
import { BookOpen, CalendarDays, Heart } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CollectDialog } from "@/components/collect";
import { LookbookDialog } from "@/components/lookbook";
import { useStore } from "@/components/store";
import { BlobImage, Board, Chips, Dialog, LookCover } from "@/components/ui";
import { today } from "@/lib/outfit";
import { OCCASIONS, type Garment } from "@/lib/types";

export default function Looks() {
  const { ready, looks, garmentMap, collections, saveLook, deleteLook, wearToday, say } = useStore();
  const [filter, setFilter] = useState("All");
  const [openId, setOpenId] = useState<string>();
  const [view, setView] = useState("");
  const [collecting, setCollecting] = useState<string>();
  const [cover, setCover] = useState(false);
  useEffect(() => { setOpenId(new URLSearchParams(location.search).get("open") ?? undefined); }, []);

  const open = looks.find((l) => l.id === openId);
  const shown = looks.filter((l) => filter === "All" || (filter === "Favourites" ? l.favourite : l.occasion === filter));
  const items = open?.garmentIds.map((id) => garmentMap.get(id)).filter((g): g is Garment => Boolean(g)) ?? [];
  const wornToday = items.length > 0 && items.every((g) => g.worn.includes(today()));
  const pictures: Record<string, Blob | undefined> = { "Try-on": open?.aiPreview };
  const views = [...Object.keys(pictures).filter((k) => pictures[k]), "Pieces"];
  const current = views.includes(view) ? view : views[0];

  if (!ready) return <main className="page" aria-busy="true" />;
  return (
    <main className="page">
      <div className="title-row"><h1>My looks</h1><div className="row"><Link className="btn" href="/planner"><CalendarDays size={17} strokeWidth={1.6} aria-hidden /> Plan your week</Link><Link className="btn primary" href="/try-on">New look</Link></div></div>
      {!looks.length ? (
        <div className="empty"><h2>No looks saved yet</h2><p>Put an outfit together and save it here.</p><Link className="btn primary" href="/try-on">Try something on</Link></div>
      ) : (
        <>
          <div className="filters"><Chips scroll label="Show" options={["All", "Favourites", ...OCCASIONS]} value={filter} onChange={setFilter} /></div>
          {shown.length ? (
            <div className="looks">
              {shown.map((l) => (
                <article key={l.id} className="look">
                  <button className="look-open" onClick={() => { setOpenId(l.id); setView(""); }} aria-label={`Open ${l.name}`}><LookCover look={l} garments={garmentMap} /></button>
                  <button className="heart" aria-pressed={l.favourite} aria-label={`Favourite ${l.name}`} onClick={() => saveLook({ ...l, favourite: !l.favourite })}><Heart size={19} strokeWidth={1.7} fill={l.favourite ? "currentColor" : "none"} /></button>
                  <h2>{l.name}</h2><p>{l.occasion}</p>
                </article>
              ))}
            </div>
          ) : <div className="empty"><p>No looks here yet.</p></div>}
        </>
      )}
      {open && !collecting && !cover && (
        <Dialog title={open.name} onClose={() => setOpenId(undefined)}>
          <div className="detail">
            <div className="stack">
              {current === "Pieces" ? <Board items={items} label={open.name} /> : <span className="photo tall"><BlobImage blob={pictures[current]!} alt={open.name} /></span>}
              {views.length > 1 && <Chips label="Picture" options={views} value={current} onChange={setView} />}
            </div>
            <div className="stack">
              <ul className="item-list">{items.map((g) => <li key={g.id}><BlobImage blob={g.image} alt="" /><span>{g.name}</span></li>)}</ul>
              {items.length < open.garmentIds.length && <p className="note">Some of these clothes are no longer in your closet.</p>}
              <p className="note">{open.occasion}{collections.some((c) => c.lookIds.includes(open.id)) && `. Collection: ${collections.filter((c) => c.lookIds.includes(open.id)).map((c) => c.name).join(", ")}`}</p>
              <div className="row">
                <Link className="btn primary" href={`/try-on?look=${open.id}`}>Open in try-on</Link>
                <button className="btn" disabled={!items.length || wornToday} onClick={() => wearToday(items)}>{wornToday ? "Worn today" : "Wear today"}</button>
                <button className="btn" disabled={!items.length} onClick={() => setCover(true)}><BookOpen size={17} strokeWidth={1.6} aria-hidden /> Lookbook cover</button>
                <button className="btn" onClick={() => setCollecting(open.id)}>Add to collection</button>
                <button className="btn quiet" onClick={async () => { if (confirm(`Delete "${open.name}"?`)) { setOpenId(undefined); await deleteLook(open.id); say("Look deleted"); } }}>Delete look</button>
              </div>
            </div>
          </div>
        </Dialog>
      )}
      {open && cover && <LookbookDialog look={open} items={items} onClose={() => setCover(false)} />}
      {collecting && <CollectDialog kind="look" id={collecting} onClose={() => setCollecting(undefined)} />}
    </main>
  );
}
