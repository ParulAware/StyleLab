"use client";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { useStore } from "./store";
import { Dialog } from "./ui";

/** Adds a look or an inspiration photo to any number of collections. */
export function CollectDialog({ kind, id, onClose }: { kind: "look" | "pin"; id: string; onClose(): void }) {
  const { collections, saveCollection, say } = useStore();
  const [name, setName] = useState("");
  const key = kind === "look" ? "lookIds" : "pinIds";
  return (
    <Dialog title="Save to a collection" onClose={onClose} size="small">
      <ul className="pick-list">
        {collections.map((c) => {
          const on = c[key].includes(id);
          return (
            <li key={c.id}><button aria-pressed={on} onClick={async () => {
              await saveCollection({ ...c, [key]: on ? c[key].filter((x) => x !== id) : [id, ...c[key]] });
              say(on ? `Removed from ${c.name}` : `Saved to ${c.name}`);
            }}><span>{c.name}</span>{on ? <Check size={18} aria-hidden /> : <Plus size={18} aria-hidden />}</button></li>
          );
        })}
      </ul>
      <form className="inline-form" onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        await saveCollection({ id: crypto.randomUUID(), name: name.trim(), lookIds: [], pinIds: [], coverPin: kind === "pin" ? id : undefined, createdAt: Date.now(), [key]: [id] });
        say(`Saved to ${name.trim()}`);
        setName("");
      }}>
        <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="New collection" aria-label="New collection name" />
        <button className="btn">Create</button>
      </form>
    </Dialog>
  );
}
