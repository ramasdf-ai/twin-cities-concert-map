import { getEvents } from "@/lib/sources";

export async function GET() {
  return Response.json(await getEvents());
}
