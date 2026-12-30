"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { db } from "@/lib/db";
import { sampleGarments, sampleLooks, startingCollections } from "@/lib/samples";
import { NEW_PROFILE, type BodyPhoto, type Collection, type Garment, type Look, type Profile } from "@/lib/types";

interface Store {
  ready: boolean;
  garments: Garment[];
  garmentMap: Map<string, Garment>;
  looks: Look[];
  collections: Collection[];
  photo: BodyPhoto | null;
  profile: Profile;
  hasSamples: boolean;
  saveGarment(g: Garment): Promise<void>;
  deleteGarment(id: string): Promise<void>;
  wearToday(items: Garment[]): Promise<void>;
  saveLook(l: Look): Promise<void>;
  deleteLook(id: string): Promise<void>;
  saveCollection(c: Collection): Promise<void>;
  deleteCollection(id: string): Promise<void>;
  setPhoto(p: BodyPhoto | null): Promise<void>;
  saveProfile(p: Partial<Profile>): Promise<void>;
  addSamples(): Promise<void>;
  removeSamples(): Promise<void>;
  eraseAll(): Promise<void>;
  say(message: string): void;
}

const Ctx = createContext<Store | null>(null);

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list];
const newest = <T extends { createdAt: number }>(list: T[]) => list.sort((a, b) => b.createdAt - a.createdAt);

let firstRun: Promise<void> | undefined;

/** The first visit starts with a sample closet, so there's something to try straight away. */
async function setUp() {
  const d = await db();
  if (await d.get("profile", "me")) return;
  const empty = (await d.count("garments")) === 0;
  const garments = empty ? await sampleGarments().catch(() => []) : [];
  const samples = garments.length > 0;
  const tx = d.transaction(["garments", "looks", "collections", "profile"], "readwrite");
  for (const g of garments) tx.objectStore("garments").put(g);
  if (samples) for (const l of sampleLooks()) tx.objectStore("looks").put(l);
  for (const c of startingCollections(samples)) tx.objectStore("collections").put(c);
  tx.objectStore("profile").put(NEW_PROFILE, "me");
  await tx.done;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [garments, setGarments] = useState<Garment[]>([]);
  const [looks, setLooks] = useState<Look[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [photo, setPhotoState] = useState<BodyPhoto | null>(null);
  const [profile, setProfile] = useState<Profile>(NEW_PROFILE);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const say = useCallback((m: string) => {
    setMessage(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    const d = await db();
    const [g, l, c, p, me] = await Promise.all([d.getAll("garments"), d.getAll("looks"), d.getAll("collections"), d.get("photo", "current"), d.get("profile", "me")]);
    setGarments(newest(g));
    setLooks(newest(l));
    setCollections(newest(c));
    setPhotoState(p ?? null);
    setProfile({ ...NEW_PROFILE, ...me });
  }, []);

  useEffect(() => {
    firstRun ??= setUp();
    firstRun.then(loadAll).then(() => setReady(true)).catch(() => setFailed(true));
  }, [loadAll]);

  const value = useMemo<Store>(() => {
    const putGarment = async (g: Garment) => {
      await (await db()).put("garments", g);
      setGarments((x) => upsert(x, g));
    };
    const putCollection = async (c: Collection) => {
      await (await db()).put("collections", c);
      setCollections((x) => upsert(x, c));
    };
    return {
      ready, garments, looks, collections, photo, profile, say,
      garmentMap: new Map(garments.map((g) => [g.id, g])),
      hasSamples: garments.some((g) => g.sample),
      saveGarment: putGarment,
      saveCollection: putCollection,
      async deleteGarment(id) {
        await (await db()).delete("garments", id);
        setGarments((x) => x.filter((g) => g.id !== id));
      },
      async wearToday(items) {
        const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        for (const g of items) if (!g.worn.includes(day)) await putGarment({ ...g, worn: [...g.worn, day] });
        say("Marked as worn today");
      },
      async saveLook(l) {
        await (await db()).put("looks", l);
        setLooks((x) => upsert(x, l));
      },
      async deleteLook(id) {
        await (await db()).delete("looks", id);
        setLooks((x) => x.filter((l) => l.id !== id));
        for (const c of collections) if (c.lookIds.includes(id)) await putCollection({ ...c, lookIds: c.lookIds.filter((x) => x !== id) });
      },
      async deleteCollection(id) {
        await (await db()).delete("collections", id);
        setCollections((x) => x.filter((c) => c.id !== id));
      },
      async setPhoto(p) {
        const d = await db();
        if (p) await d.put("photo", p, "current");
        else await d.delete("photo", "current");
        setPhotoState(p);
      },
      async saveProfile(p) {
        const next = { ...profile, ...p };
        await (await db()).put("profile", next, "me");
        setProfile(next);
      },
      async addSamples() {
        const list = await sampleGarments();
        const tx = (await db()).transaction(["garments", "looks"], "readwrite");
        for (const g of list) tx.objectStore("garments").put(g);
        for (const l of sampleLooks()) tx.objectStore("looks").put(l);
        await tx.done;
        await loadAll();
        say("Sample closet added");
      },
      async removeSamples() {
        const tx = (await db()).transaction(["garments", "looks", "collections"], "readwrite");
        const gone = new Set([...garments, ...looks].filter((x) => x.sample).map((x) => x.id));
        for (const g of garments) if (g.sample) tx.objectStore("garments").delete(g.id);
        for (const l of looks) if (l.sample) tx.objectStore("looks").delete(l.id);
        for (const c of collections) tx.objectStore("collections").put({ ...c, lookIds: c.lookIds.filter((x) => !gone.has(x)) });
        await tx.done;
        await loadAll();
        say("Sample clothes removed. The closet is yours.");
      },
      async eraseAll() {
        const d = await db();
        const stores = ["garments", "looks", "collections", "photo", "profile", "tryons"] as const;
        const tx = d.transaction(stores, "readwrite");
        for (const s of stores) tx.objectStore(s).clear();
        for (const c of startingCollections(false)) tx.objectStore("collections").put(c);
        tx.objectStore("profile").put(NEW_PROFILE, "me"); // keeps the samples from coming back
        await tx.done;
        await loadAll();
        say("Everything on this device was deleted");
      },
    };
  }, [ready, garments, looks, collections, photo, profile, say, loadAll]);

  if (failed)
    return (
      <main className="page"><div className="empty"><h1>StyleLab can&apos;t save here</h1>
        <p>Your browser is blocking storage, which often happens in private windows. Open StyleLab in a normal window.</p>
      </div></main>
    );
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toast" role="status" data-show={Boolean(message)}>{message}</div>
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
