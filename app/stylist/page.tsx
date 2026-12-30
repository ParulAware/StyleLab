"use client";
import Link from "next/link";
import { Heart, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/components/store";
import { Board, Chips } from "@/components/ui";
import { WeatherControl } from "@/components/weather";
import { today } from "@/lib/outfit";
import { suggest, variety, type Suggestion } from "@/lib/stylist";
import { addRating, learned, outfitKey, trainTaste } from "@/lib/taste";
import { AESTHETICS, MOODS, OCCASIONS, type Aesthetic, type Mood, type Occasion } from "@/lib/types";

export default function Stylist() {
  const { ready, garments, looks, profile, saveProfile, saveLook, say } = useStore();
  const [occasion, setOccasion] = useState<Occasion>("College");
  const [mood, setMood] = useState<Mood>("Relaxed");
  const [aesthetic, setAesthetic] = useState<Aesthetic | "Any">("Any");

  const taste = useMemo(() => trainTaste(profile.ratings), [profile.ratings]);
  const ratingOf = (s: Suggestion) => profile.ratings.find((r) => r.key === outfitKey(s.items));
  const ranked = useMemo(() => suggest(garments, {
    occasion, mood, temperature: profile.temperature, rain: profile.rain, today: today(), aesthetics: aesthetic === "Any" ? undefined : [aesthetic], taste,
  }), [garments, occasion, mood, aesthetic, profile.temperature, profile.rain, taste]);

  // Rating an outfit shouldn't shuffle the page, so the six on show stay put until new ones are asked for.
  const [shown, setShown] = useState<Suggestion[]>([]);
  const request = [ready, garments.length, occasion, mood, aesthetic, profile.temperature, profile.rain].join();
  const unrated = (list: Suggestion[]) => { const fresh = list.filter((s) => !ratingOf(s)); return fresh.length >= 6 ? fresh : list; };
  const refresh = () => setShown(variety(unrated(ranked), 6));
  const newIdeas = () => {
    const fresh = unrated(ranked).filter((s) => !shown.some((n) => outfitKey(n.items) === outfitKey(s.items)));
    setShown(variety(fresh.length >= 6 ? fresh : ranked, 6));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(refresh, [request]);

  // The next best outfit takes the place of one that was turned down, once the model has retrained.
  const gap = useRef<number>(undefined);
  useEffect(() => {
    const at = gap.current;
    if (at === undefined) return;
    gap.current = undefined;
    setShown((now) => {
      const next = variety(unrated(ranked).filter((s) => !now.some((n) => outfitKey(n.items) === outfitKey(s.items))), 1)[0];
      return next ? now.map((s, i) => (i === at ? next : s)) : now.filter((_, i) => i !== at);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ranked]);

  function rate(s: Suggestion, liked: boolean) {
    if (!liked) gap.current = shown.indexOf(s);
    return saveProfile({ ratings: addRating(profile.ratings, s.items, liked) });
  }
  const known = learned(taste, 2), ratings = profile.ratings.length;

  const saved = (s: Suggestion) => looks.some((l) => [...l.garmentIds].sort().join() === outfitKey(s.items));
  async function save(s: Suggestion) {
    await saveLook({ id: crypto.randomUUID(), name: `${mood} ${occasion.toLowerCase()} look`, occasion, garmentIds: s.items.map((i) => i.id), favourite: false, createdAt: Date.now() });
    if (!ratingOf(s)) await rate(s, true); // saving an outfit is a yes
    say("Saved to My looks");
  }

  if (!ready) return <main className="page" aria-busy="true" />;
  return (
    <main className="page">
      <h1>Your stylist</h1>
      <p className="lede">Tell it where you&apos;re going and how you want to feel. Every outfit uses clothes you already own.</p>
      <div className="stylist">
        <div className="ask">
          <div><h2>Where to?</h2><Chips label="Occasion" options={OCCASIONS} value={occasion} onChange={setOccasion} /></div>
          <div><h2>How do you want to feel?</h2><Chips label="Mood" options={MOODS} value={mood} onChange={setMood} /></div>
          <div><h2>Which aesthetic?</h2><Chips label="Aesthetic" options={["Any", ...AESTHETICS]} value={aesthetic} onChange={setAesthetic} /></div>
          <div><h2>And the weather?</h2><WeatherControl /></div>
        </div>
        {shown.length ? (
          <div>
            <div className="learning">
              <p aria-live="polite">{ratings < 3 ? "Rate a few outfits and your stylist will learn your taste." : <><strong>Learned from {ratings} ratings.</strong> {known.likes.length ? `You lean towards ${known.likes.join(" and ")}.` : "Keep going, there's no clear pattern yet."}</>}</p>
              <button className="btn" onClick={newIdeas}>New ideas</button>
            </div>
            <ol className="ideas">
              {shown.map((s) => {
                const loved = ratingOf(s)?.liked === true;
                return (
                  <li key={outfitKey(s.items)}>
                      <Board items={s.items} label={s.items.map((i) => i.name).join(", ")} />
                    <div className="idea-head"><p className="idea-names">{s.items.map((i) => i.name).join(", ")}</p>
                      <div className="rate">
                        <button aria-label="Not for me" title="Not for me" onClick={() => rate(s, false)}><X size={20} strokeWidth={1.7} /></button>
                        <button aria-label="Love it" title="Love it" aria-pressed={loved} onClick={() => rate(s, true)}><Heart size={19} strokeWidth={1.7} fill={loved ? "currentColor" : "none"} /></button>
                      </div>
                    </div>
                    <p className="note">{s.reasons.slice(0, 3).join(". ")}</p>
                    <div className="row"><Link className="btn primary" href={`/try-on?items=${s.items.map((i) => i.id).join(",")}`}>Try it on</Link>
                      <button className="btn" disabled={saved(s)} onClick={() => save(s)}>{saved(s) ? "Saved" : "Save look"}</button></div>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : <div className="empty"><h2>Not enough clothes for an outfit yet</h2><p>Add a dress, or a top and a bottom.</p><Link className="btn primary" href="/closet?add=1">Add clothes</Link></div>}
      </div>
    </main>
  );
}
