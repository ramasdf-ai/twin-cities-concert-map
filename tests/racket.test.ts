import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  blocksFromSeed, extractBlocks, findCalendarPosts, parseBlocks, splitArtists,
} from "../src/lib/sources/racket";
import { lookupVenue } from "../src/lib/venues";
import { weekendDates } from "../src/lib/dates";

const HTML = `<main><h1>Concert Calendar</h1>
<h2><strong>Tuesday, December 15</strong></h2>
<p><a href="https://a.example/1">DJ Cam Jones @ Acadia</a></p>
<p><a href="https://x">who wrote the book</a></p>
<h2>Wednesday, December 16</h2>
<ul><li><strong><a href="https://c">Cornbread Harris (Album Release) @ Crooners</a> —</strong> blurb</li></ul>
<p><a href="https://d">Handel’s <em>Messiah</em> @ Ordway</a></p>
<p><a href="https://e">The Cameras (Album Release), Spaceport, True Green @ 7th St Entry</a></p>
<h2>Tagged:</h2><p><a href="/tag/x">music listings</a></p></main>`;

test("extracts day headings and listings from post HTML", () => {
  const events = parseBlocks(extractBlocks(HTML), {
    published: new Date("2026-12-15T23:00:00Z"), sourceUrl: "https://racketmn.com/p",
  });
  assert.equal(events.length, 4);
  assert.deepEqual(events.map((e) => e.date), ["2026-12-15", "2026-12-16", "2026-12-16", "2026-12-16"]);
  assert.equal(events[2].title, "Handel’s Messiah");
  assert.equal(events[2].venue, "Ordway");
  assert.deepEqual(events[3].artists, ["The Cameras", "Spaceport", "True Green"]);
});

test("rolls the year over for January dates in a December post", () => {
  const ev = parseBlocks(
    [{ kind: "day", text: "Friday, January 1" }, { kind: "listing", text: "X @ Turf Club" }],
    { published: new Date("2026-12-29T12:00:00Z"), sourceUrl: "" },
  );
  assert.equal(ev[0].date, "2027-01-01");
});

test("seed parses to the full week and nearly every venue is geocoded", () => {
  const { blocks, published } = blocksFromSeed(readFileSync("data/racket-seed.txt", "utf8"));
  const events = parseBlocks(blocks, { published: new Date(published + "T12:00:00Z"), sourceUrl: "" });
  assert.ok(events.length > 250, `got ${events.length}`);
  assert.equal(new Set(events.map((e) => e.date)).size, 7);
  const missing = [...new Set(events.filter((e) => lookupVenue(e.venue).venue.lat == null).map((e) => e.venue))];
  console.log("venues without coords:", missing.join(", "));
  assert.ok(missing.length <= 12, missing.join(", "));
});

test("finds calendar posts on the tag page", () => {
  const urls = findCalendarPosts(`<a href="/ho-ho-etc-its-your-complete-concert-calendar-dec-15-21">x</a>
    <a href="/some-other-story">y</a><a href="/new-post">Your Complete Concert Calendar: Dec. 22-28</a>`);
  assert.deepEqual(urls, [
    "https://racketmn.com/ho-ho-etc-its-your-complete-concert-calendar-dec-15-21",
    "https://racketmn.com/new-post",
  ]);
});

test("helpers", () => {
  assert.deepEqual(splitArtists("Sarah Morris + the Sometimes Elves"), ["Sarah Morris + the Sometimes Elves"]);
  assert.equal(lookupVenue("Bunker's").venue.lat != null, true);
  assert.equal(lookupVenue("Dayblock Brewing").key, "day block brewing");
  assert.deepEqual(weekendDates("2026-12-17"), ["2026-12-18", "2026-12-19", "2026-12-20"]);
  assert.deepEqual(weekendDates("2026-12-19"), ["2026-12-19", "2026-12-20"]);
});
