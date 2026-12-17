# Twin Cities Shows

Map + list of who's playing at Minneapolis / St. Paul venues on a chosen date, with **Today / Tomorrow / This weekend** quick filters and a date picker. Each listing links to its ticket or event page.

- **Stack:** Next.js 16 (App Router, Cache Components), Leaflet + OpenStreetMap tiles, cheerio. No API keys, no database.
- **Data:** [Racket](https://racketmn.com/tag/music-listings)'s weekly "Complete Concert Calendar" post. The latest post is found on the `music-listings` tag page, parsed (`h2` day headings + `Artists @ Venue` links), and cached for 6 hours (`cacheLife("listings")` in `next.config.ts`). If Racket can't be reached and nothing is cached, the app falls back to `data/racket-seed.txt`.
- **Venues:** `src/lib/venues.ts` is a static name → address/lat/lng table. Venues without coordinates still show in the list, marked "(no pin)". Run `npm run geocode` to look up the missing ones with Nominatim, then paste the results into the table.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # parser + date helper tests
EVENTS_OFFLINE=1 npm run dev   # skip the live fetch and use the seed snapshot
```

## Deploy

Import the repo on Vercel. No env vars are required. Optionally set `TICKETMASTER_API_KEY` (free at developer.ticketmaster.com) to add times for Ticketmaster venues.

## Show times (enrichers)

Racket has dates and links but no start times. Enrichers in `src/lib/enrich/` look up times for Racket rows. They match on (venue, date), first by identical URL and then by title overlap. They never add or remove rows. If an enricher fails or times out (15s), the Racket row is shown unchanged, and the failure is listed in `/api/events` → `errors`.

| Enricher | Venues | Time | Link |
|---|---|---|---|
| First Avenue (follows Racket's first-avenue.com/event link) | First Ave, 7th St Entry, Turf Club, Fine Line | "Show Starts", else "Doors" | AXS "Buy Tickets" |
| The Events Calendar REST (`/wp-json/tribe/events/v1/events`) | White Squirrel, Dakota, Metronome | `start_date` | venue page, only when Racket's link is weak |
| Google Calendar public ICS | Eagles 34 | DTSTART (weekly/daily RRULE supported) | none |
| Ticketmaster Discovery (needs `TICKETMASTER_API_KEY`) | any venue in the table (Varsity, Target Center, Pantages…) | `localTime` | Ticketmaster URL |

Earlier enrichers in `ENRICHERS` take priority. `/api/events` → `enriched` shows how many rows each one filled. To add a venue to an existing enricher, add it to `SITES` / `CALENDARS`. To add a new event feed, implement `EventSource` and add it to `SOURCES` in `src/lib/sources/index.ts`.

## Caveats

- Racket covers about a week (Tue to Mon), so dates beyond the current post show a "no listings yet" notice.
- The listings are Racket's editorial work. Every page credits and links back to them. Ask Racket before promoting this publicly.
- The default OSM tile server is fine for personal use; switch to a tile provider for real traffic.
