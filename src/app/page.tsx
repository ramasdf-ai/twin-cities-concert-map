import ConcertApp from "@/components/ConcertApp";
import { getEvents } from "@/lib/sources";
import { lookupVenue } from "@/lib/venues";

export default async function Page() {
  const data = await getEvents();
  const venues = Object.fromEntries(
    [...new Set(data.events.map((e) => e.venue))].map((name) => {
      const { key, venue } = lookupVenue(name);
      return [key, venue];
    }),
  );
  return <ConcertApp data={data} venues={venues} />;
}
