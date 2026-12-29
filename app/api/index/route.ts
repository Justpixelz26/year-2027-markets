import { json } from "@/lib/guard";
import { getIndex } from "@/lib/index-cache";
export const dynamic = "force-dynamic"; export const maxDuration = 60;
export async function GET() {
  try { return json(await getIndex(), "public, s-maxage=60, stale-while-revalidate=300"); }
  catch (e) { console.error("index", e); return json({ error: "Polymarket is not answering right now. Try again in a minute." }, "no-store", 502); }
}
