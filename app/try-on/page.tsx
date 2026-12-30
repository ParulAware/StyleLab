"use client";
import { Camera, RefreshCw, Shuffle, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Compare } from "@/components/compare";
import { ModelPhoto } from "@/components/model-photo";
import { useStore } from "@/components/store";
import { BlobImage, Chips, Dialog } from "@/components/ui";
import { preparePhoto } from "@/lib/image";
import { goesWellWith } from "@/lib/insights";
import { modelById, MODELS } from "@/lib/models";
import { addToOutfit, inOrder, today } from "@/lib/outfit";
import { suggest, variety } from "@/lib/stylist";
import { dress, findResult, readyMade, type Person, type ReadyMade } from "@/lib/try-on";
import { CATEGORIES, CATEGORY_LABEL, OCCASIONS, type Garment, type Look, type Occasion } from "@/lib/types";

export default function TryOn() {
  const { ready, garments, garmentMap, looks, photo, setPhoto, profile, saveProfile, saveLook, say } = useStore();
  const router = useRouter();
  const [outfit, setOutfit] = useState<Garment[]>([]);
  const [filter, setFilter] = useState("All");
  const [setup, setSetup] = useState<{ enabled: boolean; local: boolean }>();
  const [result, setResult] = useState<Blob>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<"setup" | "consent" | "save">();
  const [reading, setReading] = useState(false);
  const [editing, setEditing] = useState<Look>();
  const [name, setName] = useState("");
  const [occasion, setOccasion] = useState<Occasion>("Casual");
  const [examples, setExamples] = useState<ReadyMade[]>([]);
  const opened = useRef(false);
  const agreed = useRef("");
  const mixes = useRef<{ list: Garment[][]; next: number }>({ list: [], next: 0 });

  const model = modelById.get(profile.person) ?? MODELS[0];
  const isMe = profile.person === "me" && photo !== null;
  const person: Person = isMe ? { kind: "me", photo } : { kind: "model", id: model.id };
  const outfitKey = outfit.map((g) => g.id).join(), who = isMe ? photo.id : model.id;

  useEffect(() => { fetch("/api/ai-try-on").then((r) => r.json()).then(setSetup).catch(() => setSetup({ enabled: false, local: false })); }, []);

  useEffect(() => { if (ready) readyMade(garmentMap).then(setExamples); }, [ready, garmentMap]);

  // Opened from another screen with clothes (?items=) or a saved look (?look=).
  useEffect(() => {
    if (!ready || opened.current) return;
    opened.current = true;
    const q = new URLSearchParams(location.search), look = looks.find((l) => l.id === q.get("look"));
    const ids = look ? look.garmentIds : (q.get("items") ?? "").split(",");
    setOutfit(ids.map((id) => garmentMap.get(id)).filter((g): g is Garment => Boolean(g)).reduce(addToOutfit, [] as Garment[]));
    if (look) { setEditing(look); setName(look.name); setOccasion(look.occasion); }
  }, [ready, looks, garmentMap]);

  // An outfit that was generated before appears straight away.
  useEffect(() => {
    let current = true;
    setResult(undefined); setError("");
    if (ready && outfit.length) findResult(person, outfit).then((r) => { if (current) setResult(r); }).catch(() => {});
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, outfitKey, who]);

  async function showExample(e: ReadyMade) {
    setDialog(undefined);
    await saveProfile({ person: e.person });
    setOutfit(e.items);
  }
  const toggle = (g: Garment) => setOutfit(outfit.some((o) => o.id === g.id) ? outfit.filter((o) => o.id !== g.id) : addToOutfit(outfit, g));

  function surprise() {
    const m = mixes.current;
    if (m.next >= m.list.length) {
      const ideas = OCCASIONS.flatMap((o) => suggest(garments, { occasion: o, temperature: profile.temperature, rain: profile.rain, today: today(), aesthetics: profile.aesthetics }).slice(0, 12));
      m.list = variety(ideas.sort(() => Math.random() - 0.5), 10).map((i) => i.items);
      m.next = 0;
    }
    if (!m.list.length) return say("Add a dress, or a top and a bottom, first");
    setOutfit(m.list[m.next++]);
  }

  async function choosePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setReading(true);
    try {
      await setPhoto({ id: crypto.randomUUID().slice(0, 8), ...(await preparePhoto(file)) });
      await saveProfile({ person: "me" });
    } catch (err) {
      say((err as Error).message);
    } finally {
      setReading(false);
    }
  }

  function start() {
    if (!setup?.enabled) return setDialog("setup");
    if (isMe && agreed.current !== photo.id) return setDialog("consent");
    run();
  }
  async function run() {
    setDialog(undefined); setError(""); setBusy(true);
    if (isMe) agreed.current = photo.id;
    try {
      setResult(await dress(person, outfit, result ? Math.floor(Math.random() * 999_000) + 100 : 42));
    } catch (e) {
      setError(e instanceof TypeError ? "The connection dropped. Check your internet and try again." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await saveLook({
        id: editing?.id ?? crypto.randomUUID(), name: name.trim() || `${occasion} look`, occasion, garmentIds: outfit.map((g) => g.id),
        aiPreview: result, favourite: editing?.favourite ?? false, createdAt: editing?.createdAt ?? Date.now(),
      });
      say("Look saved");
      router.push("/looks");
    } catch {
      setDialog(undefined);
      say("It couldn't be saved. Your browser may be out of storage.");
    }
  }

  if (!ready) return <main className="page" aria-busy="true" />;
  if (!garments.length)
    return <main className="page"><h1>Try on</h1><div className="empty"><h2>There&apos;s nothing to try on yet</h2><p>Add a few clothes to your closet first.</p><Link className="btn primary" href="/closet?add=1">Add clothes</Link></div></main>;

  const original = isMe ? <BlobImage blob={photo.image} alt="Your photo" /> : <ModelPhoto model={model} />;
  const matches = outfit.length ? goesWellWith(outfit, garments, 6) : [];
  return (
    <main className="page tryon">
      <div className="stage-col">
        <div className="mirror" data-busy={busy} data-mine={isMe}>
          {result && !busy ? (
            <Compare key={`${who}|${outfitKey}|${result.size}`} before={original}><BlobImage blob={result} alt={`${isMe ? "You" : "The model"} wearing ${inOrder(outfit).map((g) => g.name).join(", ")}`} /></Compare>
          ) : original}
          {busy && <div className="dressing" role="status"><strong>Getting dressed</strong><span>Usually under a minute. Keep this page open.</span></div>}
        </div>
        <div className="people" role="group" aria-label="Who to dress">
          {MODELS.map((m) => (
            <button key={m.id} aria-pressed={!isMe && m.id === model.id} disabled={busy} onClick={() => saveProfile({ person: m.id })}><ModelPhoto model={m} alt="" /><span>{m.label}</span></button>
          ))}
          {photo && <button aria-pressed={isMe} disabled={busy} onClick={() => saveProfile({ person: "me" })}><span className="model-photo me-photo"><BlobImage blob={photo.image} alt="" /></span><span>You</span></button>}
          <label className="add-me"><span><Camera size={22} strokeWidth={1.5} aria-hidden /></span><span>{reading ? "Reading…" : photo ? "New photo" : "Use my photo"}</span>
            <input type="file" accept="image/*" className="hidden-input" disabled={reading || busy} onChange={choosePhoto} /></label>
        </div>
        <p className="note">{result ? "Drag across the picture to compare. Made by AI, so the fit and small details may differ in real life." : isMe ? "A full-body photo facing the camera works best." : "Choose clothes, shoes and a hat or bag, then generate the try-on."}</p>
      </div>

      <div className="panel">
        <div className="title-row"><h1>{editing ? "Edit look" : "Try on"}</h1><button className="btn" onClick={surprise} disabled={busy}><Shuffle size={17} aria-hidden /> Surprise me</button></div>
        <section className="outfit" aria-label="Selected items">
          <h2>Selected items{outfit.length > 0 && ` (${outfit.length})`}</h2>
          {outfit.length ? (
            <ul>{outfit.map((g) => <li key={g.id}><BlobImage blob={g.image} alt={g.name} /><button aria-label={`Remove ${g.name}`} disabled={busy} onClick={() => toggle(g)}><X size={15} /></button></li>)}</ul>
          ) : <p>Choose clothes below to build an outfit.</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row">
            {(!result || busy) && <button className="btn primary" disabled={!outfit.length || busy || !setup} onClick={start}><Sparkles size={17} aria-hidden /> {busy ? "Generating…" : "Generate try-on"}</button>}
            <button className={`btn ${result && !busy ? "primary" : ""}`} disabled={!outfit.length || busy} onClick={() => setDialog("save")}>Save look</button>
            {result && !busy && setup?.enabled && <button className="btn" onClick={start}><RefreshCw size={16} aria-hidden /> Redo</button>}
            {outfit.length > 0 && <button className="btn quiet" disabled={busy} onClick={() => setOutfit([])}>Clear</button>}
          </div>
        </section>
        {!outfit.length && examples.length > 0 && (
          <section className="examples"><h2>See a finished try-on</h2>
            <div>{examples.slice(0, 4).map((e) => (
              <button key={e.key} disabled={busy} onClick={() => showExample(e)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className="model-photo"><img src={`/tryons/${e.key}.webp`} alt="" /></span><span>{e.items.map((g) => g.name).join(", ")}</span>
              </button>
            ))}</div>
          </section>
        )}
        {matches.length > 0 && (
          <section className="matches"><h2>Goes well with</h2>
            <div>{matches.map((g) => <button key={g.id} className="rack-item" aria-label={`Add ${g.name}`} title={g.name} disabled={busy} onClick={() => toggle(g)}><BlobImage blob={g.image} alt="" /></button>)}</div>
          </section>
        )}
        <Chips scroll label="Type" options={["All", ...CATEGORIES.filter((c) => garments.some((g) => g.category === c)).map((c) => CATEGORY_LABEL[c])]} value={filter} onChange={setFilter} />
        <div className="rack">
          {garments.filter((g) => filter === "All" || CATEGORY_LABEL[g.category] === filter).map((g) => (
            <button key={g.id} className="rack-item" aria-pressed={outfit.some((o) => o.id === g.id)} aria-label={g.name} title={g.name} disabled={busy} onClick={() => toggle(g)}><BlobImage blob={g.image} alt="" /></button>
          ))}
        </div>
      </div>

      {dialog === "setup" && (
        <Dialog size="small" title={setup?.local ? "Turn on AI try-on" : "AI try-on is off here"} onClose={() => setDialog(undefined)}>
          {setup?.local ? (
            <>
              <p>Putting clothes on a real person needs an AI model. It runs free on Hugging Face, with a small daily limit. You only do this once:</p>
              <ol className="steps">
                <li>Log in at <a href="https://huggingface.co/settings/tokens" target="_blank" rel="noreferrer">huggingface.co/settings/tokens</a> and create a token with the type <strong>Read</strong>.</li>
                <li>In your StyleLab folder, double-click <strong>Set up AI</strong> and paste the token.</li>
                <li>Refresh this page.</li>
              </ol>
            </>
          ) : <p>New try-ons use a small daily allowance of free GPU time, so they only run on the maker&apos;s computer. You can still see a finished one, build outfits and save them as looks.</p>}
          <div className="row">
            {!setup?.local && examples.length > 0 && <button className="btn primary" onClick={() => showExample(examples[0])}>See a finished try-on</button>}
            <button className={`btn ${!setup?.local && examples.length > 0 ? "" : "primary"}`} onClick={() => setDialog(undefined)}>Close</button>
          </div>
        </Dialog>
      )}
      {dialog === "consent" && (
        <Dialog size="small" title="Send your photo to the AI?" onClose={() => setDialog(undefined)}>
          <p>Your photo and these clothes will be sent to an AI model on Hugging Face, outside this device. The finished picture is saved here.</p>
          <div className="row"><button className="btn primary" onClick={run}>Send and try on</button><button className="btn" onClick={() => setDialog(undefined)}>Cancel</button></div>
        </Dialog>
      )}
      {dialog === "save" && (
        <Dialog size="small" title="Save look" onClose={() => setDialog(undefined)}>
          <form onSubmit={save} className="fields">
            <label>Name<input data-focus value={name} maxLength={60} placeholder={`${occasion} look`} onChange={(e) => setName(e.target.value)} /></label>
            <div><span className="label">Occasion</span><Chips label="Occasion" options={OCCASIONS} value={occasion} onChange={setOccasion} /></div>
            <button className="btn primary">Save look</button>
          </form>
        </Dialog>
      )}
    </main>
  );
}
