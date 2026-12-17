import { test } from "node:test";
import assert from "node:assert/strict";
import type { ConcertEvent } from "../src/lib/types";
import { parseFirstAvePage } from "../src/lib/enrich/firstAvenue";
import { tribeToCandidates } from "../src/lib/enrich/tribeEvents";
import { icsToCandidates } from "../src/lib/enrich/googleCalendar";
import { tmToCandidates } from "../src/lib/enrich/ticketmaster";
import { matchCandidates } from "../src/lib/enrich/match";
import { applyPatches, isWeakLink } from "../src/lib/enrich";
import { normalizeTimeText, formatTime } from "../src/lib/enrich/util";
import { lookupVenue } from "../src/lib/venues";

const ev = (date: string, venue: string, title: string, url?: string): ConcertEvent => ({
  id: `${date}|${lookupVenue(venue).key}|${title.toLowerCase()}`,
  date, venue, venueKey: lookupVenue(venue).key, title, artists: [title], url, source: "racket", sourceUrl: "",
});

test("time helpers", () => {
  assert.equal(formatTime("20:00:00"), "8 PM");
  assert.equal(formatTime("19:30"), "7:30 PM");
  assert.equal(formatTime("00:15"), "12:15 AM");
  assert.equal(normalizeTimeText("8PM"), "8 PM");
  assert.equal(normalizeTimeText("Doors 7:30 p.m."), "7:30 PM");
  assert.equal(normalizeTimeText("12PM"), "12 PM");
});

test("First Avenue event page: show time and AXS link", () => {
  const html = `<div><h1>Trailer Trash</h1><a href="https://www.axs.com/events/1656981/x?skin=turfclub">Buy Tickets</a></div>
    <div><div><h6>Doors Open</h6><h2>7PM</h2></div><div><h6>Show Starts</h6><h2>8PM</h2></div><div><h6>Ages</h6><h2>21+</h2></div></div>`;
  assert.deepEqual(parseFirstAvePage(html), { time: "8 PM", ticketUrl: "https://www.axs.com/events/1656981/x?skin=turfclub" });
  const doorsOnly = `<div><h6>Doors Open</h6><h2>6:30PM</h2></div>`;
  assert.equal(parseFirstAvePage(doorsOnly).time, "Doors 6:30 PM");
});

test("WordPress Events Calendar: match by URL, then by title", () => {
  const rows = [
    ev("2026-12-18", "White Squirrel", "Courtney Yasmineh (EP Release), Ira Haze", "https://whitesquirrelbar.com/event/courtney-yasmineh/"),
    ev("2026-12-18", "White Squirrel", "Peony Park, Bonder, Sugarcoat", "https://whitesquirrelbar.com/event/sugarcoat/"),
    ev("2026-12-18", "White Squirrel", "Some Act Not In Feed"),
  ];
  const cands = tribeToCandidates("White Squirrel", [
    { title: "Courtney Yasmineh w/ Ira Haze", url: "https://whitesquirrelbar.com/event/courtney-yasmineh/", start_date: "2026-12-18 18:00:00" },
    { title: "Sugarcoat w/ Peony Park &#038; Bonder", url: "https://whitesquirrelbar.com/event/sugarcoat-2/", start_date: "2026-12-18 21:00:00" },
    { title: "Unrelated Trivia", url: "https://whitesquirrelbar.com/event/trivia/", start_date: "2026-12-18 13:00:00" },
  ]);
  assert.equal(cands[1].title, "Sugarcoat w/ Peony Park & Bonder");
  const m = matchCandidates(rows, cands);
  assert.equal(m.get(rows[0].id)?.time, "6 PM");
  assert.equal(m.get(rows[1].id)?.time, "9 PM");
  assert.equal(m.has(rows[2].id), false);
});

test("Google Calendar ICS: UTC times, weekly recurrence, exdates", () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT", "DTSTART:20261219T020000Z", "SUMMARY:Answering Machine", "END:VEVENT",
    "BEGIN:VEVENT", "DTSTART;TZID=America/Chicago:20261203T190000", "RRULE:FREQ=WEEKLY;BYDAY=TH",
    "EXDATE;TZID=America/Chicago:20261224T190000", "SUMMARY:Karaoke with On Call", "  Entertainment", "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const c = icsToCandidates("Eagles 34", ics, "2026-12-15", "2026-12-31");
  assert.deepEqual(c.find((x) => x.title === "Answering Machine"), { venueKey: "eagles 34", date: "2026-12-18", title: "Answering Machine", time: "8 PM" });
  const karaoke = c.filter((x) => x.title.startsWith("Karaoke")).map((x) => x.date);
  assert.deepEqual(karaoke, ["2026-12-17", "2026-12-31"]);
  assert.equal(c.find((x) => x.title.startsWith("Karaoke"))?.title, "Karaoke with On Call Entertainment");
});

test("Ticketmaster: venue names map through the venue table, ticket URL wins", () => {
  const rows = [ev("2026-12-20", "Target Center", "For King + Country", "https://www.targetcenter.com/events/detail/forkingandcountry2026")];
  const cands = tmToCandidates([{
    name: "for KING + COUNTRY: A Drummer Boy Christmas",
    url: "https://www.ticketmaster.com/event/abc",
    dates: { start: { localDate: "2026-12-20", localTime: "19:00:00" } },
    _embedded: { venues: [{ name: "Target Center" }] },
  }]);
  const [out] = applyPatches(rows, [matchCandidates(rows, cands)]);
  assert.equal(out.time, "7 PM");
  assert.equal(out.url, "https://www.ticketmaster.com/event/abc");
});

test("page links only replace weak Racket links; earlier enrichers win", () => {
  assert.equal(isWeakLink("https://331club.com/"), true);
  assert.equal(isWeakLink("https://calendar.google.com/calendar/u/0/embed?src=x"), true);
  assert.equal(isWeakLink("https://whitesquirrelbar.com/event/x/"), false);
  const rows = [ev("2026-12-18", "Eagles 34", "Karyn Lindell", "https://calendar.google.com/calendar/u/0/embed")];
  const [out] = applyPatches(rows, [
    new Map([[rows[0].id, { time: "6 PM" }]]),
    new Map([[rows[0].id, { time: "9 PM", pageUrl: "https://eagles34.org/e/1" }]]),
  ]);
  assert.equal(out.time, "6 PM");
  assert.equal(out.url, "https://eagles34.org/e/1");
});
