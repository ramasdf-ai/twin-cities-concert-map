import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // Racket posts weekly; re-scrape at most every 6h, keep serving old data up to 2 days if Racket is down.
    listings: { stale: 3600, revalidate: 21600, expire: 172800 },
  },
};

export default nextConfig;
