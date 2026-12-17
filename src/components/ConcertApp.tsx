"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { EventsPayload } from "@/lib/sources";
import type { ConcertEvent, Venue } from "@/lib/types";
import { addDays, formatDay, todayISO, weekendDates } from "@/lib/dates";

const EventMap = dynamic(() => import("./EventMap"), {
  ssr: false,
  loading: () => <div className="map-placeholder">Loading map…</div>,
});

const noopSubscribe = () => () => {};

type Mode = "today" | "tomorrow" | "weekend" | "date";

export type VenueGroup = { key: string; venue: Venue; events: ConcertEvent[] };

export default function ConcertApp({
  data,
  venues,
}: {
  data: EventsPayload;
  venues: Record<string, Venue>;
}) {
  // Compute "today" on the client so a cached page never shows yesterday as today.
  const today = useSyncExternalStore(noopSubscribe, () => todayISO(), () => null);

  const [mode, setMode] = useState<Mode>("today");
  const [picked, setPicked] = useState<string>("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const allDates = useMemo(() => [...new Set(data.events.map((e) => e.date))].sort(), [data.events]);

  const dates = useMemo(() => {
    if (!today) return [];
    if (mode === "today") return [today];
    if (mode === "tomorrow") return [addDays(today, 1)];
    if (mode === "weekend") return weekendDates(today);
    return picked ? [picked] : [];
  }, [mode, picked, today]);

  const events = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.events.filter(
      (e) =>
        dates.includes(e.date) &&
        (!q || e.title.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q)),
    );
  }, [data.events, dates, query]);

  const groups: VenueGroup[] = useMemo(() => {
    const m = new Map<string, VenueGroup>();
    for (const e of events) {
      const g = m.get(e.venueKey) ?? { key: e.venueKey, venue: venues[e.venueKey] ?? { name: e.venue }, events: [] };
      g.events.push(e);
      m.set(e.venueKey, g);
    }
    const mins = (t?: string) => {
      const m = t && /(\d+)(?::(\d+))?\s*([AP])M/.exec(t);
      return m ? ((+m[1] % 12) + (m[3] === "P" ? 12 : 0)) * 60 + +(m[2] ?? 0) : 9999;
    };
    for (const g of m.values()) g.events.sort((a, b) => a.date.localeCompare(b.date) || mins(a.time) - mins(b.time));
    return [...m.values()].sort((a, b) => a.venue.name.localeCompare(b.venue.name));
  }, [events, venues]);

  const unmapped = groups.filter((g) => g.venue.lat == null).length;

  useEffect(() => {
    if (!selected) return;
    document.getElementById(`v-${selected}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selected]);

  const outOfRange = today && dates.length > 0 && !dates.some((d) => allDates.includes(d));

  return (
    <div className="app">
      <header className="bar">
        <h1>Twin Cities Shows</h1>
        <nav className="filters">
          {(["today", "tomorrow", "weekend"] as Mode[]).map((m) => (
            <button key={m} className={mode === m ? "on" : ""} onClick={() => { setMode(m); setSelected(null); }}>
              {m === "weekend" ? "This weekend" : m[0].toUpperCase() + m.slice(1)}
            </button>
          ))}
          <input
            type="date"
            aria-label="Pick a date"
            className={mode === "date" ? "on" : ""}
            value={picked}
            min={allDates[0]}
            max={allDates[allDates.length - 1]}
            onChange={(e) => { setPicked(e.target.value); setMode("date"); setSelected(null); }}
          />
          <input
            type="search"
            placeholder="Filter artist or venue"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </nav>
      </header>

      <main className="layout">
        <section className="map">
          <EventMap groups={groups} selected={selected} onSelect={setSelected} />
        </section>

        <section className="list">
          <p className="summary">
            {today == null
              ? "Loading…"
              : `${events.length} shows at ${groups.length} venues · ${dates.map(formatDay).join(", ")}`}
            {unmapped > 0 && <span className="muted"> · {unmapped} venue{unmapped > 1 ? "s" : ""} not on map</span>}
          </p>
          {outOfRange && (
            <p className="notice">
              No listings for that date yet. Racket publishes each week&apos;s calendar on Tuesday; current data covers{" "}
              {formatDay(allDates[0])} to {formatDay(allDates[allDates.length - 1])}.
            </p>
          )}
          {groups.map((g) => (
            <article
              key={g.key}
              id={`v-${g.key}`}
              className={`venue ${selected === g.key ? "sel" : ""}`}
              onClick={() => setSelected(g.key)}
            >
              <h2>
                {g.venue.name}
                {g.venue.lat == null && <span className="pin-missing" title="No map location yet"> (no pin)</span>}
              </h2>
              {g.venue.address && <p className="addr">{g.venue.address}</p>}
              <ul>
                {g.events.map((e) => (
                  <li key={e.id}>
                    {dates.length > 1 && <span className="day">{formatDay(e.date).split(",")[0]}</span>}
                    {e.time && <span className="time">{e.time}</span>}
                    {e.url ? (
                      <a href={e.url} target="_blank" rel="noopener noreferrer" onClick={(ev) => ev.stopPropagation()}>
                        {e.title}
                      </a>
                    ) : (
                      e.title
                    )}
                  </li>
                ))}
              </ul>
            </article>
          ))}
          <footer className="credit">
            Listings from{" "}
            {data.sources.map((s, i) => (
              <a key={s} href={s} target="_blank" rel="noopener noreferrer">
                {i ? ", " : ""}Racket&apos;s concert calendar
              </a>
            ))}
            {data.mode === "seed" && " (offline snapshot)"}. Support them at racketmn.com. Map © OpenStreetMap contributors.
          </footer>
        </section>
      </main>
    </div>
  );
}
