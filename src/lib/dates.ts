export const TZ = "America/Chicago";

/** YYYY-MM-DD for "now" in the Twin Cities, regardless of server/browser timezone. */
export function todayISO(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function weekday(iso: string): number {
  return new Date(iso + "T12:00:00Z").getUTCDay(); // 0 = Sun
}

/** Fri–Sun of the current weekend. On Sat/Sun returns the remaining days. */
export function weekendDates(today: string): string[] {
  const wd = weekday(today);
  if (wd === 6) return [today, addDays(today, 1)];
  if (wd === 0) return [today];
  const fri = addDays(today, 5 - wd);
  return [fri, addDays(fri, 1), addDays(fri, 2)];
}

export function formatDay(iso: string): string {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", {
    weekday: "long", month: "short", day: "numeric", timeZone: "UTC",
  });
}
