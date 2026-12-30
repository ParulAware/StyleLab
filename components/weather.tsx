"use client";
import { CloudRain } from "lucide-react";
import { useState } from "react";
import { fetchWeather } from "@/lib/weather";
import { useStore } from "./store";

export function WeatherControl() {
  const { profile, saveProfile } = useStore();
  const [city, setCity] = useState(profile.city);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (!city.trim()) return;
    setBusy(true);
    setNote("");
    try {
      const w = await fetchWeather(city.trim());
      await saveProfile({ city: w.city, temperature: Math.max(0, Math.min(45, w.temperature)), rain: w.rain });
      setCity(w.city);
      setNote(`${w.city} today: up to ${w.temperature}°C${w.rain ? ", rain likely" : ""}`);
    } catch (err) {
      setNote(err instanceof TypeError ? "Weather isn't available right now. Set the temperature yourself." : (err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="weather">
      <label className="slider"><span className="degrees">{profile.temperature}°C</span>
        <input type="range" min={0} max={45} value={profile.temperature} aria-label="Temperature" onChange={(e) => { setNote(""); saveProfile({ temperature: +e.target.value }); }} /></label>
      <form className="inline-form" onSubmit={check}>
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City, e.g. Pune" aria-label="City" />
        <button className="btn" disabled={busy}>{busy ? "Checking…" : "Use local weather"}</button>
      </form>
      <button className="chip" type="button" aria-pressed={profile.rain} onClick={() => saveProfile({ rain: !profile.rain })}><CloudRain size={16} aria-hidden /> Rain</button>
      <p className="note"><span role="status">{note}</span>{note && ". "}Weather by <a href="https://open-meteo.com" target="_blank" rel="noreferrer">Open-Meteo</a></p>
    </div>
  );
}
