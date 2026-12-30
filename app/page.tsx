"use client";
import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "@/components/store";
import { Board, LookCover, Photo } from "@/components/ui";
import { today } from "@/lib/outfit";
import { pinById, PINS } from "@/lib/pins";
import { trainTaste } from "@/lib/taste";
import { suggest, variety } from "@/lib/stylist";
import type { Garment } from "@/lib/types";

const EDITS = [
  { title: "Summer Edit", q: "summer", pin: "sg_gRhbYXhc" },
  { title: "Winter Wardrobe", q: "winter", pin: "AhBR8UGvsGU" },
  { title: "After Dark", q: "party", pin: "0huyyKJ2Iog" },
  { title: "Out of Office", q: "vacation", pin: "YxzLJpy47Nc" },
];

/** The same model before and after a real try-on made with the app. */
const DRESSED = ["/models/people/maya.jpg", "/tryons/maya__s-floral-maxi-dress__s-strappy-heels.webp"];

const greeting = () => { const h = new Date().getHours(); return h < 5 || h >= 17 ? "Good evening" : h < 12 ? "Good morning" : "Good afternoon"; };

export default function Home() {
  const { ready, garments, garmentMap, looks, profile, wearToday } = useStore();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [turn, setTurn] = useState(0);

  const ideas = useMemo(() => variety(suggest(garments, {
    occasion: "Casual", temperature: profile.temperature, rain: profile.rain, today: today(), aesthetics: profile.aesthetics, taste: trainTaste(profile.ratings),
  }), 6), [garments, profile]);
  const pick = ideas.length ? ideas[turn % ideas.length] : undefined;
  // Photos in the user's favourite aesthetics come first.
  const inspiration = useMemo(() => {
    const shown = new Set(["K0DxxljcRv0", ...EDITS.map((e) => e.pin)]);
    const liked = (x: (typeof PINS)[number]) => (x.styles.some((s) => profile.aesthetics.includes(s)) ? 0 : 1);
    return PINS.filter((x) => !shown.has(x.id)).sort((a, b) => liked(a) - liked(b)).slice(0, 8);
  }, [profile.aesthetics]);

  const planned = looks.find((l) => l.id === profile.plan[today()]);
  const plannedItems = planned?.garmentIds.map((id) => garmentMap.get(id)).filter((g): g is Garment => Boolean(g)) ?? [];
  const wearing = planned ? plannedItems : pick?.items ?? [];
  const worn = wearing.every((i) => i.worn.includes(today()));

  if (!ready) return <main className="page" aria-busy="true" />;
  const cover = pinById.get("K0DxxljcRv0")!;

  return (
    <main className="page home">
      <header className="greeting">
        <h1>{greeting()}{profile.name && `, ${profile.name}`}</h1>
        <form className="search big" role="search" onSubmit={(e) => { e.preventDefault(); router.push(`/explore?q=${encodeURIComponent(query.trim())}`); }}>
          <Search size={19} aria-hidden /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search outfits, colours or occasions" aria-label="Search inspiration" />
        </form>
      </header>

      <section className="cover">
        <Link href="/explore?q=blazer" className="cover-story">
          <Photo pin={cover} sizes="(max-width: 860px) 100vw, 640px" eager alt="" />
          <span className="cover-text"><strong>The soft tailoring edit</strong><span>Ivory, camel and one very good blazer</span></span>
        </Link>
        <div className="today">
          <div className="today-head"><h2>{planned ? "Planned for today" : "Today, from your closet"}</h2><Link href="/planner">{planned ? "See your week" : "Plan your week"}</Link></div>
          {wearing.length ? (
            <>
              {planned ? <LookCover look={planned} garments={garmentMap} /> : <Board items={wearing} label={wearing.map((i) => i.name).join(", ")} />}
              <p className="today-names">{planned ? planned.name : wearing.map((i) => i.name).join(", ")}</p>
              <div className="row">
                <Link className="btn primary" href={planned ? `/try-on?look=${planned.id}` : `/try-on?items=${wearing.map((i) => i.id).join(",")}`}>Try it on</Link>
                <button className="btn" onClick={() => wearToday(wearing)} disabled={worn}>{worn ? "Worn today" : "Wear today"}</button>
                {!planned && ideas.length > 1 && <button className="btn quiet" onClick={() => setTurn(turn + 1)}>Another</button>}
              </div>
            </>
          ) : (
            <div className="today-empty"><p>Add a dress, or a top and a bottom, and an outfit will be waiting here each day.</p><Link className="btn primary" href="/closet?add=1">Add clothes</Link></div>
          )}
        </div>
      </section>

      <section>
        <div className="section-head"><h2>Seasonal edits</h2><Link href="/explore">Explore all <ArrowRight size={16} aria-hidden /></Link></div>
        <div className="edits">
          {EDITS.map((e) => (
            <Link key={e.title} href={`/explore?q=${e.q}`} className="edit"><Photo pin={pinById.get(e.pin)!} alt="" ratio="3 / 4" sizes="(max-width: 860px) 60vw, 280px" /><strong>{e.title}</strong></Link>
          ))}
        </div>
      </section>

      <section className="fitting">
        <div className="lineup" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {DRESSED.map((f) => <span key={f} className="model-photo"><img src={f} alt="" loading="lazy" /></span>)}
        </div>
        <div>
          <h2>The fitting room is open</h2>
          <p>Pick a model shaped like you, or use your own photo. Choose the clothes and shoes, and AI puts them on.</p>
          <Link className="btn primary" href="/try-on">Start a try-on</Link>
        </div>
      </section>

      {looks.length > 0 && (
        <section>
          <div className="section-head"><h2>Recently saved looks</h2><Link href="/looks">See all <ArrowRight size={16} aria-hidden /></Link></div>
          <div className="strip">
            {looks.slice(0, 5).map((l) => <Link key={l.id} href={`/looks?open=${l.id}`}><LookCover look={l} garments={garmentMap} /><span>{l.name}</span></Link>)}
          </div>
        </section>
      )}

      <section>
        <div className="section-head"><h2>{profile.aesthetics.length ? "More of what you love" : "Pinned for you"}</h2><Link href="/explore">Explore all <ArrowRight size={16} aria-hidden /></Link></div>
        <div className="masonry">
          {inspiration.map((x) => <Link key={x.id} className="pin" href={`/explore?pin=${x.id}`}><Photo pin={x} sizes="(max-width: 860px) 50vw, 280px" /></Link>)}
        </div>
      </section>
    </main>
  );
}
