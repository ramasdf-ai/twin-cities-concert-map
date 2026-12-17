import type { ConcertEvent } from "../types";

/** ticketUrl = a direct ticket-seller link (always preferred). pageUrl = venue event page (used only when Racket's link is weak). */
export type Patch = { time?: string; ticketUrl?: string; pageUrl?: string };

/** A candidate show from a venue feed, used to match against Racket rows. */
export type Candidate = { venueKey: string; date: string; title: string; time?: string; url?: string; ticketUrl?: string };

/**
 * Enrichers add start time (and sometimes a better ticket link) to Racket rows.
 * They never add or remove rows. If one fails, the Racket row is shown as-is.
 */
export interface Enricher {
  name: string;
  enrich(events: ConcertEvent[]): Promise<Map<string, Patch>>;
}
