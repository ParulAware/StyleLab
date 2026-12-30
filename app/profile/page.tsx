"use client";
import { Camera, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/components/store";
import { BlobImage, Chips, MultiChips } from "@/components/ui";
import { InstallButton } from "@/components/install";
import { today } from "@/lib/outfit";
import { makeBackup, restoreBackup } from "@/lib/backup";
import { WeatherControl } from "@/components/weather";
import { learned, trainTaste } from "@/lib/taste";
import { preparePhoto } from "@/lib/image";
import { AESTHETICS } from "@/lib/types";

export default function ProfilePage() {
  const { ready, profile, garments, looks, collections, photo, hasSamples, saveProfile, setPhoto, removeSamples, eraseAll, say } = useStore();
  const [name, setName] = useState("");
  const [theme, setTheme] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setName(profile.name); }, [profile.name]);
  useEffect(() => { setTheme(document.documentElement.dataset.theme === "dark" ? "Dark" : "Light"); }, []);

  function chooseTheme(t: string) {
    setTheme(t);
    document.documentElement.dataset.theme = t.toLowerCase();
    try { localStorage.setItem("stylelab-theme", t.toLowerCase()); } catch { /* the choice just won't be remembered */ }
  }
  const pickFile = (use: (f: File) => Promise<void>) => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    try { await use(f); } catch (err) { say((err as Error).message); } finally { setBusy(false); }
  };

  async function download() {
    setBusy(true);
    try {
      const url = URL.createObjectURL(await makeBackup()), a = document.createElement("a");
      a.href = url; a.download = `StyleLab closet ${today()}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch { say("The closet couldn't be saved. Try again."); } finally { setBusy(false); }
  }
  const taste = learned(trainTaste(profile.ratings));
  if (!ready) return <main className="page" aria-busy="true" />;
  const worn = garments.filter((g) => g.worn.length).sort((a, b) => b.worn.length - a.worn.length)[0];
  return (
    <main className="page profile">
      <header className="me">
        <label className="avatar">{profile.avatar ? <BlobImage blob={profile.avatar} alt="" /> : <UserRound size={44} strokeWidth={1.2} aria-hidden />}<span><Camera size={15} aria-hidden /></span>
          <input type="file" accept="image/*" aria-label="Profile photo" onChange={pickFile(async (f) => { await saveProfile({ avatar: (await preparePhoto(f, 400)).image }); say("Profile photo saved"); })} /></label>
        <div><h1>{profile.name || "Your profile"}</h1>
          <p className="stats"><Link href="/closet">{garments.length} items</Link><Link href="/looks">{looks.length} looks</Link><Link href="/collections">{collections.length} collections</Link></p>
          {worn && <p className="note">Most worn: {worn.name}</p>}</div>
      </header>

      <section className="setting"><h2>Your name</h2>
        <form className="inline-form" onSubmit={async (e) => { e.preventDefault(); await saveProfile({ name: name.trim() }); say("Name saved"); }}><input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} aria-label="Your name" /><button className="btn">Save</button></form></section>
      <section className="setting"><h2>Favourite aesthetics</h2><div><p className="note">These shape your daily outfit and what you see first on Home.</p><MultiChips label="Favourite aesthetics" options={AESTHETICS} value={profile.aesthetics} onChange={(aesthetics) => saveProfile({ aesthetics })} /></div></section>
      <section className="setting"><h2>Your taste</h2><div>
        {profile.ratings.length < 3 ? <p className="note">Rate a few outfits in <Link href="/stylist">Stylist</Link> and what it learns about your taste appears here.</p> : (
          <>
            <p className="note">Learned on this device from {profile.ratings.length} ratings.</p>
            <dl className="facts">
              <div><dt>Leans to</dt><dd>{taste.likes.join(", ") || "No clear pattern yet"}</dd></div>
              <div><dt>Avoids</dt><dd>{taste.dislikes.join(", ") || "No clear pattern yet"}</dd></div>
            </dl>
            <div className="row"><button className="btn" onClick={() => { if (confirm("Forget all your outfit ratings?")) saveProfile({ ratings: [] }).then(() => say("Ratings forgotten")); }}>Forget my ratings</button></div>
          </>
        )}</div></section>
      <section className="setting"><h2>Try-on photo</h2>
        <div className="try-photo">
          {photo && <span className="photo tall"><BlobImage blob={photo.image} alt="Your try-on photo" /></span>}
          <div><p className="note">{photo ? "Kept on this device until you ask the AI to dress you." : "Add one to see clothes on yourself. Until then, Try on uses models."}</p>
            <div className="row"><label className="btn"><Camera size={17} aria-hidden /> {busy ? "Reading your photo…" : photo ? "Replace photo" : "Add photo"}<input type="file" accept="image/*" className="hidden-input" disabled={busy}
              onChange={pickFile(async (f) => { await setPhoto({ id: crypto.randomUUID().slice(0, 8), ...(await preparePhoto(f)) }); await saveProfile({ person: "me" }); say("Try-on photo saved on this device"); })} /></label>
              {photo && <button className="btn quiet" onClick={async () => { if (confirm("Delete your try-on photo from this device?")) { await setPhoto(null); await saveProfile({ person: "maya" }); say("Photo deleted"); } }}>Delete photo</button>}</div></div>
        </div></section>
      <section className="setting"><h2>Theme</h2><Chips label="Theme" options={["Light", "Dark"]} value={theme} onChange={chooseTheme} /></section>
      <section className="setting"><h2>Weather</h2><WeatherControl /></section>
      <section className="setting app-setting"><h2>The app</h2><div><p className="note">Install StyleLab to open it from its own icon. It works without internet, apart from AI try-ons, local weather and inspiration photos.</p><div className="row"><InstallButton /></div></div></section>
      <section className="setting"><h2>Move your closet</h2><div><p className="note">Each device keeps its own closet. Save yours as a file, then open that file in StyleLab on the other device.</p>
        <div className="row">
          <button className="btn" disabled={busy} onClick={download}>Save my closet</button>
          <label className="btn">{busy ? "Working…" : "Open a saved closet"}<input type="file" accept=".json,application/json" className="hidden-input" disabled={busy} onChange={pickFile(async (f) => {
            if (!confirm("Replace everything in StyleLab on this device with the saved closet?")) return;
            await restoreBackup(f); location.reload();
          })} /></label>
        </div></div></section>
      <section className="setting"><h2>Privacy</h2>
        <div><p>Your clothes, photos and looks are saved in this browser, not on a server. There&apos;s no account. When you ask the AI to dress you, your photo and the clothes are sent to a model on Hugging Face.</p>
          <div className="row">{hasSamples && <button className="btn" onClick={() => { if (confirm("Remove all the sample clothes and looks?")) removeSamples(); }}>Remove sample clothes</button>}
            <button className="btn danger" onClick={() => { if (confirm("Delete every item, look, collection and photo on this device? This can't be undone.")) eraseAll(); }}>Delete all my data</button></div></div></section>
    </main>
  );
}
