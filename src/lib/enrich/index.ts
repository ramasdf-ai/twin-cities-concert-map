import type { ConcertEvent } from "../types";
import type { Enricher, Patch } from "./types";
import { firstAvenueEnricher } from "./firstAvenue";
import { tribeEventsEnricher } from "./tribeEvents";
import { googleCalendarEnricher } from "./googleCalendar";
import { ticketmasterEnricher } from "./ticketmaster";

/** Order = priority: an earlier enricher's time/link wins over a later one. */
export const ENRICHERS: Enricher[] = [
  firstAvenueEnricher,
  tribeEventsEnricher,
  googleCalendarEnricher,
  ticketmasterEnricher,
];

/** Racket links that don't point at a specific event/ticket page. */
export function isWeakLink(url?: string): boolean {
  if (!url) return true;
  try {
    const u = new URL(url);
    if (/(facebook|instagram)\.com$|calendar\.google\.com$|docs\.google\.com$|sociablekit\.com$/.test(u.hostname)) return true;
    return u.pathname.replace(/\/+$/, "") === "";
  } catch {
    return true;
  }
}

export function applyPatches(events: ConcertEvent[], patches: Map<string, Patch>[]): ConcertEvent[] {
  return events.map((e) => {
    let out = e;
    // Apply in reverse so earlier (higher-priority) enrichers overwrite later ones.
    for (const map of [...patches].reverse()) {
      const p = map.get(e.id);
      if (!p) continue;
      out = {
        ...out,
        time: p.time ?? out.time,
        url: p.ticketUrl ?? (p.pageUrl && isWeakLink(out.url) ? p.pageUrl : out.url),
      };
    }
    return out;
  });
}

export async function enrichEvents(events: ConcertEvent[]): Promise<{ events: ConcertEvent[]; errors: string[]; counts: Record<string, number> }> {
  const settled = await Promise.allSettled(
    ENRICHERS.map((en) =>
      Promise.race([
        en.enrich(events),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timed out")), 15000)),
      ]),
    ),
  );
  const errors: string[] = [];
  const counts: Record<string, number> = {};
  const patches = settled.map((r, i) => {
    if (r.status === "fulfilled") {
      counts[ENRICHERS[i].name] = r.value.size;
      return r.value;
    }
    errors.push(`${ENRICHERS[i].name}: ${String(r.reason?.message ?? r.reason)}`);
    return new Map<string, Patch>();
  });
  return { events: applyPatches(events, patches), errors, counts };
}
