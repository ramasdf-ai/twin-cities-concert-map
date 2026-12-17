export type ConcertEvent = {
  id: string;
  date: string; // YYYY-MM-DD, America/Chicago
  venue: string; // display name as published
  venueKey: string; // normalized key into the venue table
  time?: string; // "7:30 PM" when a source provides it (Racket does not)
  title: string; // raw "artists" side of the listing
  artists: string[];
  url?: string;
  source: string; // e.g. "racket"
  sourceUrl: string; // the post/page the listing came from
};

export type Venue = {
  name: string;
  address?: string;
  lat?: number;
  lng?: number;
};

/** Any event feed (Racket today, a ticketing API later) implements this. */
export interface EventSource {
  name: string;
  fetchEvents(): Promise<ConcertEvent[]>;
}
