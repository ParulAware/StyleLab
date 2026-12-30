export interface Weather { city: string; temperature: number; rain: boolean }

/** Open-Meteo is free for non-commercial use and needs no key. */
export async function fetchWeather(city: string): Promise<Weather> {
  const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`);
  if (!geo.ok) throw new Error("Weather isn't available right now. Set the temperature yourself.");
  const place = (await geo.json()).results?.[0];
  if (!place) throw new Error(`No city called "${city}" was found. Check the spelling.`);
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
      `&daily=temperature_2m_max,precipitation_probability_max&timezone=auto&forecast_days=1`,
  );
  if (!res.ok) throw new Error("Weather isn't available right now. Set the temperature yourself.");
  const { daily } = await res.json();
  return {
    city: place.name,
    temperature: Math.round(daily.temperature_2m_max[0]),
    rain: (daily.precipitation_probability_max[0] ?? 0) >= 50,
  };
}
