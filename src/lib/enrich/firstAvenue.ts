import * as cheerio from "cheerio";
import type { ConcertEvent } from "../types";
import type { Enricher, Patch } from "./types";
import { getText, mapLimit, normalizeTimeText } from "./util";

/**
 * First Avenue family (First Ave, 7th St Entry, Turf Club, Fine Line, Fitzgerald, Palace).
 * Racket links straight to first-avenue.com/event/<slug>/, so we follow that link and read
 * the "Show Starts" (else "Doors Open") block and the AXS "Buy Tickets" link.
 */
export function parseFirstAvePage(html: string): Patch {
  const $ = cheerio.load(html);
  const timeAfter = (label: string) => {
    const h = $("h1,h2,h3,h4,h5,h6")
      .filter((_, el) => $(el).text().trim().toLowerCase() === label)
      .first();
    if (!h.length) return undefined;
    return normalizeTimeText(h.nextAll().first().text()) ?? normalizeTimeText(h.parent().text());
  };
  const doors = timeAfter("doors open");
  const show = timeAfter("show starts");
  const buy = $("a")
    .filter((_, a) => /buy tickets/i.test($(a).text()))
    .map((_, a) => $(a).attr("href"))
    .get()
    .find((h) => /^https?:\/\//.test(h));
  return {
    time: show ?? (doors ? `Doors ${doors}` : undefined),
    ticketUrl: buy,
  };
}

const isFirstAveEvent = (u?: string) => !!u && /^https?:\/\/(www\.)?first-avenue\.com\/event\//i.test(u);

export const firstAvenueEnricher: Enricher = {
  name: "First Avenue",
  async enrich(events: ConcertEvent[]) {
    const targets = events.filter((e) => isFirstAveEvent(e.url));
    const urls = [...new Set(targets.map((e) => e.url!))];
    const results = await mapLimit(urls, 4, async (u) => [u, parseFirstAvePage(await getText(u))] as const);
    const byUrl = new Map(results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])));
    const out = new Map<string, Patch>();
    for (const e of targets) {
      const p = byUrl.get(e.url!);
      if (p && (p.time || p.ticketUrl)) out.set(e.id, p);
    }
    return out;
  },
};
