"use client";
import { X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/store";
import { Dialog, LookCover } from "@/components/ui";
import { dayKey, planWeek, weekFrom } from "@/lib/planner";
import type { Garment } from "@/lib/types";

export default function Planner() {
  const { ready, looks, garmentMap, profile, saveProfile, wearToday, say } = useStore();
  const [choosing, setChoosing] = useState<Date>();
  if (!ready) return <main className="page" aria-busy="true" />;

  const days = weekFrom(new Date()), lookFor = (d: Date) => looks.find((l) => l.id === profile.plan[dayKey(d)]);
  const planned = days.filter(lookFor).length;
  const set = (d: Date, id?: string) => {
    const plan = Object.fromEntries(Object.entries(profile.plan).filter(([k]) => k !== dayKey(d) && k >= dayKey(days[0])));
    return saveProfile({ plan: id ? { ...plan, [dayKey(d)]: id } : plan });
  };
  const wear = async (ids: string[]) => { await wearToday(ids.map((id) => garmentMap.get(id)).filter((g): g is Garment => Boolean(g))); };

  return (
    <main className="page">
      <div className="title-row">
        <h1>Your week</h1>
        {looks.length > 0 && <div className="row">
          {planned > 0 && <button className="btn quiet" onClick={() => saveProfile({ plan: {} })}>Clear week</button>}
          <button className="btn primary" disabled={planned === 7} onClick={async () => { await saveProfile({ plan: planWeek(looks, days, profile.plan) }); say("Your week is planned"); }}>Plan it for me</button>
        </div>}
      </div>
      {!looks.length ? (
        <div className="empty"><h2>Save a look first</h2><p>Your saved looks can be planned for the days ahead.</p><Link className="btn primary" href="/try-on">Create a look</Link></div>
      ) : (
        <ol className="week">
          {days.map((d, i) => {
            const look = lookFor(d), worn = look && look.garmentIds.every((id) => garmentMap.get(id)?.worn.includes(dayKey(d)));
            const label = d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
            return (
              <li key={dayKey(d)} data-today={i === 0}>
                <p className="week-day"><strong>{i === 0 ? "Today" : d.toLocaleDateString(undefined, { weekday: "long" })}</strong><span>{d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span></p>
                <div className="week-look">
                  <button onClick={() => setChoosing(d)} aria-label={look ? `Change ${label}: ${look.name}` : `Choose a look for ${label}`}>{look ? <LookCover look={look} garments={garmentMap} /> : <span className="week-empty">Choose a look</span>}</button>
                  {look && <button className="week-remove" aria-label={`Remove ${look.name} from ${label}`} onClick={() => set(d)}><X size={15} /></button>}
                </div>
                {look && <p className="week-name">{look.name}</p>}
                {look && i === 0 && <button className="btn" disabled={worn} onClick={() => wear(look.garmentIds)}>{worn ? "Worn today" : "Wear today"}</button>}
              </li>
            );
          })}
        </ol>
      )}
      {choosing && (
        <Dialog title={choosing.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} onClose={() => setChoosing(undefined)}>
          <div className="looks compact">
            {looks.map((l) => <button key={l.id} className="look-pick" aria-pressed={profile.plan[dayKey(choosing)] === l.id} onClick={async () => { await set(choosing, l.id); setChoosing(undefined); }}><LookCover look={l} garments={garmentMap} />{l.name}</button>)}
          </div>
        </Dialog>
      )}
    </main>
  );
}
