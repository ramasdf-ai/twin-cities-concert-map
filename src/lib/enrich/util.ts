import * as cheerio from "cheerio";
import { TZ } from "../dates";

export const UA = "Mozilla/5.0 (compatible; twin-cities-concert-map/0.1)";

export async function getText(url: string, accept = "text/html", timeoutMs = 8000): Promise<string> {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

/** "20:00" / "20:00:00" -> "8 PM", "19:30" -> "7:30 PM" */
export function formatTime(hhmm: string): string | undefined {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm);
  if (!m) return undefined;
  const h = +m[1];
  const min = m[2];
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return min === "00" ? `${h12} ${ampm}` : `${h12}:${min} ${ampm}`;
}

/** "8PM", "7:30 pm", "8 P.M." -> "8 PM" / "7:30 PM" */
export function normalizeTimeText(text: string): string | undefined {
  const m = /(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m\.?/i.exec(text);
  if (!m) return undefined;
  let h = +m[1] % 12;
  if (m[3].toLowerCase() === "p") h += 12;
  return formatTime(`${h}:${m[2] ?? "00"}`);
}

/** UTC Date -> { date: YYYY-MM-DD, time: "HH:MM" } in Twin Cities local time. */
export function toLocal(d: Date): { date: string; time: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(d).map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export const decodeHtml = (s: string) => cheerio.load(`<p>${s}</p>`)("p").text().replace(/\s+/g, " ").trim();

const STOP = new Set(["the", "and", "with", "feat", "presents", "band", "trio", "quartet", "live", "music", "night", "show", "holiday", "christmas"]);
const tokens = (s: string) =>
  new Set(
    s.toLowerCase().normalize("NFKD").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").split(" ")
      .filter((t) => t.length > 2 && !STOP.has(t)),
  );

/** 0..1 overlap of significant words, relative to the shorter title. */
export function titleSimilarity(a: string, b: string): number {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return 0;
  let hit = 0;
  A.forEach((t) => B.has(t) && hit++);
  return hit / Math.min(A.size, B.size);
}

export const urlPath = (u: string) => {
  try {
    return new URL(u).pathname.replace(/\/+$/, "").toLowerCase();
  } catch {
    return "";
  }
};

/** Run async jobs with a small concurrency cap. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<PromiseSettledResult<R>[]> {
  const out: PromiseSettledResult<R>[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        try {
          out[idx] = { status: "fulfilled", value: await fn(items[idx]) };
        } catch (reason) {
          out[idx] = { status: "rejected", reason };
        }
      }
    }),
  );
  return out;
}
