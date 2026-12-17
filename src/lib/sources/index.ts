import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import type { ConcertEvent, EventSource } from "../types";
import { blocksFromSeed, parseBlocks, racketSource } from "./racket";
import { enrichEvents } from "../enrich";

/** Add more feeds here (e.g. a ticketing API). Duplicates are merged by date+venue+title. */
const SOURCES: EventSource[] = [racketSource];

export type EventsPayload = {
  events: ConcertEvent[];
  mode: "live" | "seed";
  sources: string[];
  errors: string[];
  enriched: Record<string, number>;
  generatedAt: string;
};

async function seedEvents(): Promise<ConcertEvent[]> {
  const text = await readFile(path.join(process.cwd(), "data", "racket-seed.txt"), "utf8");
  const { blocks, post, published } = blocksFromSeed(text);
  return parseBlocks(blocks, { published: new Date(published + "T12:00:00Z"), sourceUrl: post });
}

export async function getEvents(): Promise<EventsPayload> {
  "use cache";
  cacheLife("listings");
  const errors: string[] = [];
  const merged = new Map<string, ConcertEvent>();
  if (process.env.EVENTS_OFFLINE !== "1") {
    const results = await Promise.allSettled(SOURCES.map((s) => s.fetchEvents()));
    results.forEach((r, i) => {
      if (r.status === "fulfilled") r.value.forEach((e) => merged.has(e.id) || merged.set(e.id, e));
      else errors.push(`${SOURCES[i].name}: ${String(r.reason?.message ?? r.reason)}`);
    });
  }
  let mode: EventsPayload["mode"] = "live";
  if (merged.size === 0) {
    mode = "seed";
    (await seedEvents()).forEach((e) => merged.set(e.id, e));
  }
  let events = [...merged.values()];
  let enriched: Record<string, number> = {};
  if (process.env.EVENTS_OFFLINE !== "1") {
    const r = await enrichEvents(events);
    events = r.events;
    enriched = r.counts;
    errors.push(...r.errors);
  }
  events.sort(
    (a, b) => a.date.localeCompare(b.date) || a.venue.localeCompare(b.venue),
  );
  return {
    events,
    mode,
    sources: [...new Set(events.map((e) => e.sourceUrl))],
    errors,
    enriched,
    generatedAt: new Date().toISOString(),
  };
}
