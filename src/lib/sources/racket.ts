import * as cheerio from "cheerio";
import type { ConcertEvent, EventSource } from "../types";
import { lookupVenue } from "../venues";

export const RACKET_TAG_URL = "https://racketmn.com/tag/music-listings";
const UA = "Mozilla/5.0 (compatible; twin-cities-concert-map/0.1)";

export type Block =
  | { kind: "day"; text: string }
  | { kind: "listing"; text: string; href?: string };

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];
const DAY_RE =
  /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday),?\s+([a-z]+)\.?\s+(\d{1,2})/i;

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

/** Pull the ordered day headings + "Artists @ Venue" links out of a post's HTML. */
export function extractBlocks(html: string): Block[] {
  const $ = cheerio.load(html);
  const blocks: Block[] = [];
  $("h2, h3, a").each((_, el) => {
    const $el = $(el);
    const text = clean($el.text());
    if (el.tagName === "a") {
      if ($el.closest("h2, h3").length) return;
      if (text.includes(" @ ")) blocks.push({ kind: "listing", text, href: $el.attr("href") });
    } else if (DAY_RE.test(text)) {
      blocks.push({ kind: "day", text });
    }
  });
  return blocks;
}

/** Offline seed format: "## Tuesday, December 15" / "Artists @ Venue | url". */
export function blocksFromSeed(text: string): { blocks: Block[]; post: string; published: string } {
  const blocks: Block[] = [];
  let post = "";
  let published = "";
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("# ")) continue;
    if (line.startsWith("@post ")) post = line.slice(6).trim();
    else if (line.startsWith("@published ")) published = line.slice(11).trim();
    else if (line.startsWith("## ")) blocks.push({ kind: "day", text: line.slice(3) });
    else if (line.includes(" @ ")) {
      const [t, href] = line.split(" | ");
      blocks.push({ kind: "listing", text: t.trim(), href: href?.trim() || undefined });
    }
  }
  return { blocks, post, published };
}

function parseDay(text: string, published: Date): string | null {
  const m = DAY_RE.exec(text);
  if (!m) return null;
  const month = MONTHS.findIndex((mo) => mo.startsWith(m[2].toLowerCase().slice(0, 3)));
  if (month < 0) return null;
  let year = published.getUTCFullYear();
  // A post published in late December can list early-January dates (and vice versa).
  const pubMonth = published.getUTCMonth();
  if (month - pubMonth < -6) year += 1;
  if (month - pubMonth > 6) year -= 1;
  return `${year}-${String(month + 1).padStart(2, "0")}-${m[3].padStart(2, "0")}`;
}

export function splitArtists(title: string): string[] {
  return title
    .replace(/\((album|ep|single|record|vinyl)[^)]*release\)/gi, "")
    .split(/,\s+|\s+\+\s+(?=[A-Z])/)
    .map((s) => clean(s))
    .filter(Boolean);
}

export function parseBlocks(
  blocks: Block[],
  opts: { published: Date; sourceUrl: string; source?: string },
): ConcertEvent[] {
  const events: ConcertEvent[] = [];
  let date: string | null = null;
  const seen = new Set<string>();
  for (const b of blocks) {
    if (b.kind === "day") {
      date = parseDay(b.text, opts.published);
      continue;
    }
    if (!date) continue;
    const at = b.text.lastIndexOf(" @ ");
    const title = clean(b.text.slice(0, at));
    const venueName = clean(b.text.slice(at + 3));
    if (!title || !venueName) continue;
    const { key } = lookupVenue(venueName);
    const id = `${date}|${key}|${title.toLowerCase()}`;
    if (seen.has(id)) continue;
    seen.add(id);
    events.push({
      id,
      date,
      venue: venueName,
      venueKey: key,
      title,
      artists: splitArtists(title),
      url: b.href && /^https?:\/\//.test(b.href) ? b.href : undefined,
      source: opts.source ?? "racket",
      sourceUrl: opts.sourceUrl,
    });
  }
  return events;
}

function publishedFromHtml(html: string): Date {
  const $ = cheerio.load(html);
  const meta =
    $('meta[property="article:published_time"]').attr("content") ||
    $("time[datetime]").first().attr("datetime");
  if (meta && !isNaN(Date.parse(meta))) return new Date(meta);
  const m = /(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(\d{4})/.exec(
    $("main").text() || $("body").text(),
  );
  if (m) return new Date(Date.UTC(+m[3], MONTHS.indexOf(m[1].toLowerCase()), +m[2]));
  return new Date();
}

async function get(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "text/html" },
  });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

/** Latest calendar post URLs from the "music listings" tag page, newest first. */
export function findCalendarPosts(tagHtml: string, base = "https://racketmn.com"): string[] {
  const $ = cheerio.load(tagHtml);
  const urls: string[] = [];
  $("a[href]").each((_, a) => {
    const href = $(a).attr("href")!;
    const text = clean($(a).text());
    if (/concert-calendar/i.test(href) || /concert calendar/i.test(text)) {
      const abs = new URL(href, base).toString().split("#")[0];
      if (!urls.includes(abs)) urls.push(abs);
    }
  });
  return urls;
}

export const racketSource: EventSource = {
  name: "Racket",
  async fetchEvents() {
    const posts = findCalendarPosts(await get(RACKET_TAG_URL)).slice(0, 2);
    const all: ConcertEvent[] = [];
    for (const url of posts) {
      const html = await get(url);
      all.push(...parseBlocks(extractBlocks(html), { published: publishedFromHtml(html), sourceUrl: url }));
    }
    return all;
  },
};
