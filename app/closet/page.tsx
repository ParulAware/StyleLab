"use client";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { GarmentForm } from "@/components/garment-form";
import { Insights } from "@/components/insights";
import { useStore } from "@/components/store";
import { BlobImage, Chips, Dialog } from "@/components/ui";
import { today } from "@/lib/outfit";
import { CATEGORIES, CATEGORY_LABEL, OCCASIONS, type Garment } from "@/lib/types";

const SORTS = { newest: "Newest", most: "Most worn", least: "Least worn" } as const;
const wornText = (n: number) => (n ? `Worn ${n} ${n === 1 ? "time" : "times"}` : "Not worn yet");
const niceDate = (d: string) => new Date(`${d}T00:00`).toLocaleDateString(undefined, { day: "numeric", month: "long" });

export default function Closet() {
  const { ready, garments, garmentMap, looks, hasSamples, addSamples, removeSamples, deleteGarment, wearToday, say } = useStore();
  const [form, setForm] = useState<{ garment?: Garment }>();
  const [openId, setOpenId] = useState<string>();
  const [filter, setFilter] = useState("All");
  const [occasion, setOccasion] = useState("");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("Clothes");
  const [sort, setSort] = useState<keyof typeof SORTS>("newest");
  const open = openId ? garmentMap.get(openId) : undefined;

  useEffect(() => {
    if (new URLSearchParams(location.search).has("add")) {
      setForm({});
      history.replaceState(null, "", "/closet");
    }
  }, []);

  const shown = garments
    .filter((g) => (filter === "All" || CATEGORY_LABEL[g.category] === filter) && (!occasion || g.occasions.some((o) => o === occasion)) && g.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sort === "newest" ? b.createdAt - a.createdAt : sort === "most" ? b.worn.length - a.worn.length : a.worn.length - b.worn.length);

  if (!ready) return <main className="page" aria-busy="true" />;
  return (
    <main className="page">
      <div className="title-row"><h1>My closet</h1><button className="btn primary" onClick={() => setForm({})}><Plus size={18} aria-hidden /> Add clothes</button></div>
      {hasSamples && <p className="banner"><span>These are sample clothes, so you can look around first.</span><button onClick={() => { if (confirm("Remove all the sample clothes and looks? Anything you added stays.")) removeSamples(); }}>Clear them and start my own</button></p>}
      {!garments.length ? (
        <div className="empty"><h2>Your closet is empty</h2><p>Add photos of your own clothes. The background is removed for you.</p>
          <div className="row"><button className="btn primary" onClick={() => setForm({})}>Add clothes</button><button className="btn" onClick={() => addSamples().catch(() => say("The samples couldn't be loaded. Check your connection."))}>Use the sample closet</button></div></div>
      ) : (
        <>
        <div className="tabs"><Chips label="View" options={["Clothes", "Insights"]} value={tab} onChange={setTab} /></div>
        {tab === "Insights" ? <Insights garments={garments} /> : <>
          <div className="filters">
            <Chips scroll label="Type" options={["All", ...CATEGORIES.map((c) => CATEGORY_LABEL[c])]} value={filter} onChange={setFilter} />
            <div className="filter-row">
              <label className="search"><Search size={17} aria-hidden /><input type="search" placeholder="Search by name" aria-label="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
              <select aria-label="Occasion" value={occasion} onChange={(e) => setOccasion(e.target.value)}><option value="">Any occasion</option>{OCCASIONS.map((o) => <option key={o}>{o}</option>)}</select>
              <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </div>
          </div>
          {shown.length ? (
            <div className="grid">
              {shown.map((g) => (
                <button key={g.id} className="piece" onClick={() => setOpenId(g.id)}>
                  <span className="piece-img"><BlobImage blob={g.image} alt="" /></span>
                  <span className="piece-name">{g.name}</span><span className="piece-worn">{wornText(g.worn.length)}</span>
                </button>
              ))}
            </div>
          ) : <div className="empty"><p>Nothing matches. {filter === "Bags" ? "Add a photo of a bag to see it here." : "Try another name, type or occasion."}</p></div>}
        </>}
        </>
      )}
      {open && !form && (
        <Dialog title={open.name} onClose={() => setOpenId(undefined)}>
          <div className="detail">
            <span className="piece-img large"><BlobImage blob={open.image} alt={open.name} /></span>
            <div className="stack">
              <dl className="facts">
                <div><dt>Worn</dt><dd>{open.worn.length ? `${wornText(open.worn.length).replace("Worn ", "")}, last on ${niceDate(open.worn.at(-1)!)}` : "Not yet"}</dd></div>
                <div><dt>Good for</dt><dd>{open.occasions.join(", ")}</dd></div>
                {open.styles.length > 0 && <div><dt>Aesthetic</dt><dd>{open.styles.join(", ")}</dd></div>}
                <div><dt>Colour</dt><dd><span className="swatch" style={{ background: open.colour }} /></dd></div>
                <div><dt>In looks</dt><dd>{looks.filter((l) => l.garmentIds.includes(open.id)).map((l) => l.name).join(", ") || "None yet"}</dd></div>
              </dl>
              <div className="row">
                <Link className="btn primary" href={`/try-on?items=${open.id}`}>Try it on</Link>
                <button className="btn" disabled={open.worn.includes(today())} onClick={() => wearToday([open])}>{open.worn.includes(today()) ? "Worn today" : "Wear today"}</button>
                <button className="btn" onClick={() => setForm({ garment: open })}>Edit</button>
                <button className="btn quiet" onClick={async () => { if (confirm(`Delete "${open.name}"?`)) { setOpenId(undefined); await deleteGarment(open.id); say("Item deleted"); } }}>Delete</button>
              </div>
            </div>
          </div>
        </Dialog>
      )}
      {form && <GarmentForm garment={form.garment} onClose={() => setForm(undefined)} />}
    </main>
  );
}
