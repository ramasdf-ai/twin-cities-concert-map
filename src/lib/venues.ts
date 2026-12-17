import type { Venue } from "./types";

/** "Bunker’s" / "the Bunkers" -> "bunkers" */
export function venueKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/&/g, "and")
    .replace(/^the\s+/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Static venue table. Coordinates are approximate (street-level) and can be
 * refreshed with `npm run geocode`. Venues without lat/lng still appear in the
 * list, just not on the map. Add new venues here as they show up.
 */
const VENUES: Venue[] = [
  { name: "Acadia", address: "329 Cedar Ave S, Minneapolis", lat: 44.9706, lng: -93.2477 },
  { name: "Amsterdam", address: "6 W 6th St, St Paul", lat: 44.9469, lng: -93.0952 },
  { name: "Aster Cafe", address: "125 SE Main St, Minneapolis", lat: 44.9849, lng: -93.2565 },
  { name: "Berlin", address: "204 N 1st St, Minneapolis", lat: 44.9867, lng: -93.27 },
  { name: "Blues Saloon", address: "601 Western Ave N, St Paul", lat: 44.9623, lng: -93.1167 },
  { name: "Bryant Lake Bowl", address: "810 W Lake St, Minneapolis", lat: 44.9485, lng: -93.2905 },
  { name: "Bunker’s", address: "761 N Washington Ave, Minneapolis", lat: 44.9877, lng: -93.278 },
  { name: "Cabooze", address: "917 Cedar Ave S, Minneapolis", lat: 44.9682, lng: -93.247 },
  { name: "Capri Theater", address: "2027 W Broadway Ave, Minneapolis", lat: 44.999, lng: -93.3024 },
  { name: "Cedar Cultural Center", address: "416 Cedar Ave S, Minneapolis", lat: 44.9692, lng: -93.2474 },
  { name: "Cloudland", address: "3533 E Lake St, Minneapolis", lat: 44.9483, lng: -93.2167 },
  { name: "Crooners", address: "6161 Hwy 65 NE, Fridley", lat: 45.0807, lng: -93.247 },
  { name: "Dakota", address: "1010 Nicollet Mall, Minneapolis", lat: 44.9746, lng: -93.2752 },
  { name: "Day Block Brewing", address: "1105 Washington Ave S, Minneapolis", lat: 44.9746, lng: -93.2577 },
  { name: "Driftwood Char Bar", address: "4415 Nicollet Ave, Minneapolis", lat: 44.922, lng: -93.2777 },
  { name: "Dual Citizen", address: "725 Raymond Ave, St Paul", lat: 44.9628, lng: -93.196 },
  { name: "Dubliner Pub", address: "2162 University Ave W, St Paul", lat: 44.9632, lng: -93.1946 },
  { name: "Dusty’s", address: "1319 Marshall St NE, Minneapolis", lat: 45.0022, lng: -93.27 },
  { name: "Eagles 34", address: "2507 E 25th St, Minneapolis", lat: 44.9568, lng: -93.2347 },
  { name: "56 Brewing", address: "3055 Columbia Ave NE, Minneapolis", lat: 45.0263, lng: -93.2393 },
  { name: "Fine Line", address: "318 1st Ave N, Minneapolis", lat: 44.9834, lng: -93.2726 },
  { name: "First Avenue", address: "701 1st Ave N, Minneapolis", lat: 44.9783, lng: -93.2763 },
  { name: "7th St Entry", address: "701 1st Ave N, Minneapolis", lat: 44.9785, lng: -93.2758 },
  { name: "Ginkgo Coffee", address: "721 Snelling Ave N, St Paul", lat: 44.9619, lng: -93.1667 },
  { name: "Granada", address: "3022 Hennepin Ave, Minneapolis", lat: 44.9483, lng: -93.2977 },
  { name: "Green Room", address: "2923 Girard Ave S, Minneapolis", lat: 44.9494, lng: -93.295 },
  { name: "Hook and Ladder", address: "3010 Minnehaha Ave, Minneapolis", lat: 44.9487, lng: -93.2357 },
  { name: "Icehouse", address: "2528 Nicollet Ave, Minneapolis", lat: 44.9561, lng: -93.278 },
  { name: "Indeed Brewing", address: "711 15th Ave NE, Minneapolis", lat: 45.0026, lng: -93.2509 },
  { name: "Jazz Central", address: "405 Central Ave SE, Minneapolis", lat: 44.9877, lng: -93.2537 },
  { name: "Landmark Center", address: "75 W 5th St, St Paul", lat: 44.9445, lng: -93.0966 },
  { name: "The Loft", address: "711 Hennepin Ave, Minneapolis", lat: 44.9775, lng: -93.2745 },
  { name: "Mainstreet Bar", address: "814 Main St, Hopkins", lat: 44.9247, lng: -93.4103 },
  { name: "Metronome Brewery", address: "385 Broadway St, St Paul", lat: 44.9505, lng: -93.0848 },
  { name: "Mia", address: "2400 3rd Ave S, Minneapolis", lat: 44.9586, lng: -93.2737 },
  { name: "Midway Saloon", address: "1567 University Ave W, St Paul", lat: 44.9557, lng: -93.1658 },
  { name: "Minnesota Music Cafe", address: "499 Payne Ave, St Paul", lat: 44.9628, lng: -93.0738 },
  { name: "Mortimer’s", address: "2001 Lyndale Ave S, Minneapolis", lat: 44.9617, lng: -93.288 },
  { name: "Mystic Lake Casino", address: "2400 Mystic Lake Blvd, Prior Lake", lat: 44.7313, lng: -93.4555 },
  { name: "Orchestra Hall", address: "1111 Nicollet Mall, Minneapolis", lat: 44.9724, lng: -93.2763 },
  { name: "Ordway", address: "345 Washington St, St Paul", lat: 44.9447, lng: -93.0985 },
  { name: "Pantages Theatre", address: "710 Hennepin Ave, Minneapolis", lat: 44.977, lng: -93.2749 },
  { name: "Parkway Theater", address: "4814 Chicago Ave, Minneapolis", lat: 44.9137, lng: -93.2626 },
  { name: "Pilllar Forum", address: "2300 Central Ave NE, Minneapolis", lat: 45.0125, lng: -93.2473 },
  { name: "Schooner Tavern", address: "2901 27th Ave S, Minneapolis", lat: 44.9488, lng: -93.2329 },
  { name: "Sociable Cider Werks", address: "1500 Fillmore St NE, Minneapolis", lat: 45.0024, lng: -93.2545 },
  { name: "Target Center", address: "600 N 1st Ave, Minneapolis", lat: 44.9795, lng: -93.2761 },
  { name: "Terminal Bar", address: "409 E Hennepin Ave, Minneapolis", lat: 44.9893, lng: -93.2528 },
  { name: "318 Cafe", address: "318 Water St, Excelsior", lat: 44.9036, lng: -93.5664 },
  { name: "331 Club", address: "331 13th Ave NE, Minneapolis", lat: 45.0004, lng: -93.2555 },
  { name: "Treasure Island", address: "5734 Sturgeon Lake Rd, Welch", lat: 44.6062, lng: -92.7348 },
  { name: "Turf Club", address: "1601 University Ave W, St Paul", lat: 44.9556, lng: -93.1673 },
  { name: "Uptown VFW", address: "2916 Lyndale Ave S, Minneapolis", lat: 44.9495, lng: -93.2882 },
  { name: "Utepils Brewing", address: "225 Thomas Ave N, Minneapolis", lat: 44.9818, lng: -93.3194 },
  { name: "Varsity Theater", address: "1308 4th St SE, Minneapolis", lat: 44.9811, lng: -93.2367 },
  { name: "Volstead’s", address: "711 W Lake St, Minneapolis", lat: 44.9484, lng: -93.2878 },
  { name: "Walker West", address: "760 Selby Ave, St Paul", lat: 44.9466, lng: -93.1338 },
  { name: "White Squirrel", address: "974 7th St W, St Paul", lat: 44.9284, lng: -93.1288 },
  { name: "Zhora Darling", address: "509 1st Ave NE, Minneapolis", lat: 44.9894, lng: -93.2585 },
  // Known venues whose coordinates still need `npm run geocode` (or a manual fix):
  { name: "Abi’s" },
  { name: "Animales" },
  { name: "Boardwalk" },
  { name: "Carbone’s" },
  { name: "Flying V" },
  { name: "Gambit Brewing" },
  { name: "Gidi Bar" },
  { name: "High Hat" },
  { name: "Padraigs" },
  { name: "Pattern Room" },
  { name: "Underground Music" },
];

const ALIASES: Record<string, string> = {
  "dayblock brewing": "day block brewing",
  "7th street entry": "7th st entry",
  "first ave": "first avenue",
  "pantages theater": "pantages theatre",
  "parkway theatre": "parkway theater",
  "dakota jazz club": "dakota",
};

const TABLE = new Map(VENUES.map((v) => [venueKey(v.name), v]));

export function lookupVenue(name: string): { key: string; venue: Venue } {
  let key = venueKey(name);
  key = ALIASES[key] ?? key;
  return { key, venue: TABLE.get(key) ?? { name } };
}

export const ALL_VENUES = VENUES;
