import { unstable_cache } from "next/cache";
import { buildCompare } from "@/lib/compare";
import { json } from "@/lib/guard";
import { getIndex } from "@/lib/index-cache";
export const dynamic = "force-dynamic"; export const maxDuration = 60;
const get = unstable_cache(async () => buildCompare(await getIndex()), ["compare-v3"], { revalidate: 180 });
export async function GET() {
  try { return json(await get(), "public, s-maxage=30, stale-while-revalidate=120"); }
  catch (e) { console.error("compare", e); return json({ error: "Prices could not be compared right now. Try again in a minute." }, "no-store", 502); }
}
