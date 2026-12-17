import type { ConcertEvent } from "../types";
import { lookupVenue } from "../venues";
import { addDays } from "../dates";
import type { Candidate, Enricher } from "./types";
import { matchCandidates } from "./match";
import { formatTime, getText } from "./util";

/**
 * Ticketmaster Discovery API (free key: https://developer.ticketmaster.com).
 * Set TICKETMASTER_API_KEY in Vercel to turn this on; without it the enricher is a no-op.
 * Pulls music events within 30 miles of downtown and maps venue names through the venue table.
 */
type TmEvent = {
  name: string;
  url?: string;
  dates?: { start?: { localDate?: string; localTime?: string; timeTBA?: boolean } };
  _embedded?: { venues?: { name?: string }[] };
};

export function tmToCandidates(list: TmEvent[]): Candidate[] {
  return list.flatMap((e) => {
    const venue = e._embedded?.venues?.[0]?.name;
    const date = e.dates?.start?.localDate;
    if (!venue || !date) return [];
    const t = e.dates?.start?.timeTBA ? undefined : e.dates?.start?.localTime;
    return [{
      venueKey: lookupVenue(venue).key,
      date,
      title: e.name,
      time: t ? formatTime(t) : undefined,
      ticketUrl: e.url,
    }];
  });
}

export const ticketmasterEnricher: Enricher = {
  name: "Ticketmaster",
  async enrich(events: ConcertEvent[]) {
    const key = process.env.TICKETMASTER_API_KEY;
    if (!key || !events.length) return new Map();
    const dates = events.map((e) => e.date).sort();
    const params = new URLSearchParams({
      apikey: key,
      latlong: "44.9778,-93.2650",
      radius: "30",
      unit: "miles",
      classificationName: "music",
      startDateTime: `${dates[0]}T00:00:00Z`,
      endDateTime: `${addDays(dates[dates.length - 1], 1)}T12:00:00Z`,
      size: "200",
      sort: "date,asc",
    });
    const body = JSON.parse(
      await getText(`https://app.ticketmaster.com/discovery/v2/events.json?${params}`, "application/json"),
    ) as { _embedded?: { events?: TmEvent[] } };
    return matchCandidates(events, tmToCandidates(body._embedded?.events ?? []));
  },
};
