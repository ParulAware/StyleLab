"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CollectionCover, countText } from "@/components/collection-cover";
import { useStore } from "@/components/store";
import { Dialog } from "@/components/ui";

export default function Collections() {
  const { ready, collections, saveCollection } = useStore();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  if (!ready) return <main className="page" aria-busy="true" />;
  return (
    <main className="page">
      <div className="title-row"><h1>Collections</h1><button className="btn primary" onClick={() => setCreating(true)}>New collection</button></div>
      {collections.length ? (
        <div className="covers">
          {collections.map((c) => <Link key={c.id} href={`/collections/${c.id}`} className="collection"><CollectionCover collection={c} /><strong>{c.name}</strong><span>{countText(c)}</span></Link>)}
        </div>
      ) : <div className="empty"><h2>No collections yet</h2><p>Group your looks and saved photos by season, trip or mood.</p><button className="btn primary" onClick={() => setCreating(true)}>New collection</button></div>}
      {creating && (
        <Dialog title="New collection" size="small" onClose={() => setCreating(false)}>
          <form className="fields" onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            const id = crypto.randomUUID();
            await saveCollection({ id, name: name.trim(), lookIds: [], pinIds: [], createdAt: Date.now() });
            router.push(`/collections/${id}`);
          }}>
            <label>Name<input data-focus required value={name} maxLength={40} placeholder="Goa, March" onChange={(e) => setName(e.target.value)} /></label>
            <button className="btn primary">Create collection</button>
          </form>
        </Dialog>
      )}
    </main>
  );
}
