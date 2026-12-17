import type { ConcertEvent } from "../types";
import type { Candidate, Patch } from "./types";
import { titleSimilarity, urlPath } from "./util";

/**
 * Join feed candidates to Racket rows on (venue, date), then pick by:
 *   1. same URL path, 2. best title overlap (>= 0.5),
 *   3. the only candidate for the only Racket row at that venue that day.
 */
export function matchCandidates(events: ConcertEvent[], candidates: Candidate[]): Map<string, Patch> {
  const byKey = new Map<string, Candidate[]>();
  for (const c of candidates) {
    const k = `${c.venueKey}|${c.date}`;
    byKey.set(k, [...(byKey.get(k) ?? []), c]);
  }
  const rowsPerKey = new Map<string, number>();
  for (const e of events) rowsPerKey.set(`${e.venueKey}|${e.date}`, (rowsPerKey.get(`${e.venueKey}|${e.date}`) ?? 0) + 1);

  const out = new Map<string, Patch>();
  for (const e of events) {
    const k = `${e.venueKey}|${e.date}`;
    const cands = byKey.get(k);
    if (!cands?.length) continue;
    let best: Candidate | undefined;
    if (e.url) best = cands.find((c) => c.url && urlPath(c.url) === urlPath(e.url!));
    if (!best) {
      let score = 0;
      for (const c of cands) {
        const s = titleSimilarity(e.title, c.title);
        if (s > score) [score, best] = [s, c];
      }
      if (score < 0.5) best = undefined;
    }
    if (!best && cands.length === 1 && rowsPerKey.get(k) === 1) best = cands[0];
    if (best) out.set(e.id, { time: best.time, pageUrl: best.url, ticketUrl: best.ticketUrl });
  }
  return out;
}
