import type { ConcertEvent } from "../types";
import { venueKey } from "../venues";
import { addDays } from "../dates";
import type { Candidate, Enricher } from "./types";
import { matchCandidates } from "./match";
import { decodeHtml, formatTime, getText } from "./util";

/** WordPress sites running "The Events Calendar" plugin expose a public REST API. */
const SITES = [
  { venue: "White Squirrel", base: "https://whitesquirrelbar.com" },
  { venue: "Dakota", base: "https://www.dakotacooks.com" },
  { venue: "Metronome Brewery", base: "https://metronomebrewery.com" },
];

type TribeEvent = { title: string; url: string; start_date: string; all_day?: boolean };
type TribeResponse = { events?: TribeEvent[]; next_rest_url?: string };

export function tribeToCandidates(venue: string, events: TribeEvent[]): Candidate[] {
  return events.map((e) => {
    const [date, clock] = e.start_date.split(" ");
    return {
      venueKey: venueKey(venue),
      date,
      title: decodeHtml(e.title),
      time: e.all_day ? undefined : formatTime(clock ?? ""),
      url: e.url,
    };
  });
}

async function fetchSite(base: string, start: string, end: string): Promise<TribeEvent[]> {
  let url: string | undefined =
    `${base}/wp-json/tribe/events/v1/events?start_date=${start}&end_date=${end}%2023:59:59&per_page=50`;
  const all: TribeEvent[] = [];
  for (let page = 0; url && page < 5; page++) {
    const body = JSON.parse(await getText(url, "application/json")) as TribeResponse;
    all.push(...(body.events ?? []));
    url = body.next_rest_url;
  }
  return all;
}

export const tribeEventsEnricher: Enricher = {
  name: "The Events Calendar (WordPress)",
  async enrich(events: ConcertEvent[]) {
    const candidates: Candidate[] = [];
    await Promise.allSettled(
      SITES.map(async (s) => {
        const rows = events.filter((e) => e.venueKey === venueKey(s.venue));
        if (!rows.length) return;
        const dates = rows.map((e) => e.date).sort();
        const list = await fetchSite(s.base, dates[0], addDays(dates[dates.length - 1], 0));
        candidates.push(...tribeToCandidates(s.venue, list));
      }),
    );
    return matchCandidates(events, candidates);
  },
};
