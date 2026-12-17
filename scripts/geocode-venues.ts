/**
 * One-off helper: prints lat/lng for venues in src/lib/venues.ts that have none,
 * using OpenStreetMap Nominatim (1 request/sec, per their usage policy).
 * Paste the results back into the table. Run: npm run geocode
 */
import { ALL_VENUES } from "../src/lib/venues";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  for (const v of ALL_VENUES.filter((v) => v.lat == null)) {
    const q = v.address ?? `${v.name}, Minneapolis-Saint Paul, MN`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { "user-agent": "twin-cities-concert-map/0.1" } });
    const [hit] = (await res.json()) as { lat: string; lon: string; display_name: string }[];
    console.log(hit
      ? `{ name: ${JSON.stringify(v.name)}, address: ${JSON.stringify(hit.display_name)}, lat: ${(+hit.lat).toFixed(4)}, lng: ${(+hit.lon).toFixed(4)} },`
      : `// no match: ${v.name}`);
    await sleep(1100);
  }
}
main();
