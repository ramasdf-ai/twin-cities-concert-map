import type { ConcertEvent } from "../types";
import { venueKey } from "../venues";
import { addDays, weekday } from "../dates";
import type { Candidate, Enricher } from "./types";
import { matchCandidates } from "./match";
import { formatTime, getText, toLocal } from "./util";

/** Venues that publish a public Google Calendar. Add { venue, calendarId } pairs here. */
const CALENDARS = [{ venue: "Eagles 34", calendarId: "aerie34trustee@gmail.com" }];

type VEvent = { summary: string; dtstart: string; params: string; rrule?: string; exdates: string[] };

export function parseIcs(ics: string): VEvent[] {
  const lines = ics.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "").split(/\r?\n/);
  const out: VEvent[] = [];
  let cur: VEvent | null = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") cur = { summary: "", dtstart: "", params: "", exdates: [] };
    else if (line === "END:VEVENT") {
      if (cur?.dtstart) out.push(cur);
      cur = null;
    } else if (cur) {
      const idx = line.indexOf(":");
      if (idx < 0) continue;
      const [name, ...params] = line.slice(0, idx).split(";");
      const value = line.slice(idx + 1);
      if (name === "SUMMARY") cur.summary = value.replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\n/gi, " ");
      else if (name === "DTSTART") [cur.dtstart, cur.params] = [value, params.join(";")];
      else if (name === "RRULE") cur.rrule = value;
      else if (name === "EXDATE") cur.exdates.push(...value.split(","));
    }
  }
  return out;
}

/** ICS date-time -> local { date, time? }. Floating/TZID times are treated as Twin Cities local. */
function icsLocal(value: string, params: string): { date: string; time?: string } {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value);
  if (!m) return { date: "" };
  const date = `${m[1]}-${m[2]}-${m[3]}`;
  if (!m[4] || params.includes("VALUE=DATE")) return { date };
  if (m[7]) return toLocal(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])));
  return { date, time: `${m[4]}:${m[5]}` };
}

const BYDAY: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

/** Expand an event into the local dates it falls on within [from, to]. Supports DAILY/WEEKLY rules. */
export function occurrences(ev: VEvent, from: string, to: string): { date: string; time?: string }[] {
  const start = icsLocal(ev.dtstart, ev.params);
  if (!start.date) return [];
  if (!ev.rrule) return start.date >= from && start.date <= to ? [start] : [];
  const rule = Object.fromEntries(ev.rrule.split(";").map((kv) => kv.split("=")));
  if (rule.FREQ !== "WEEKLY" && rule.FREQ !== "DAILY") return [];
  const interval = +(rule.INTERVAL ?? 1);
  const until = rule.UNTIL ? icsLocal(rule.UNTIL, "").date : "9999-12-31";
  const count = rule.COUNT ? +rule.COUNT : Infinity;
  const days = rule.BYDAY ? rule.BYDAY.split(",").map((d: string) => BYDAY[d.slice(-2)]) : [weekday(start.date)];
  const ex = new Set(ev.exdates.map((x) => icsLocal(x, "").date));
  const out: { date: string; time?: string }[] = [];
  let n = 0;
  for (let d = start.date; d <= to && d <= until && n < count; d = addDays(d, 1)) {
    const daysSince = Math.round((Date.parse(d) - Date.parse(start.date)) / 86400000);
    const inPeriod =
      rule.FREQ === "DAILY" ? daysSince % interval === 0 : Math.floor(daysSince / 7) % interval === 0 && days.includes(weekday(d));
    if (!inPeriod) continue;
    n++;
    if (d >= from && !ex.has(d)) out.push({ date: d, time: start.time });
  }
  return out;
}

export function icsToCandidates(venue: string, ics: string, from: string, to: string): Candidate[] {
  return parseIcs(ics).flatMap((ev) =>
    occurrences(ev, from, to).map((o) => ({
      venueKey: venueKey(venue),
      date: o.date,
      title: ev.summary,
      time: o.time ? formatTime(o.time) : undefined,
    })),
  );
}

export const googleCalendarEnricher: Enricher = {
  name: "Google Calendar",
  async enrich(events: ConcertEvent[]) {
    const candidates: Candidate[] = [];
    await Promise.allSettled(
      CALENDARS.map(async (c) => {
        const rows = events.filter((e) => e.venueKey === venueKey(c.venue));
        if (!rows.length) return;
        const dates = rows.map((e) => e.date).sort();
        const ics = await getText(
          `https://calendar.google.com/calendar/ical/${encodeURIComponent(c.calendarId)}/public/basic.ics`,
          "text/calendar",
        );
        candidates.push(...icsToCandidates(c.venue, ics, dates[0], dates[dates.length - 1]));
      }),
    );
    return matchCandidates(events, candidates);
  },
};
