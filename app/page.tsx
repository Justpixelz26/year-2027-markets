import { unstable_cache } from "next/cache";
import { Home } from "@/components/home/home";
import { buildHome, type Home as Data } from "@/lib/home";
import { getIndex } from "@/lib/index-cache";
export const revalidate = 300; export const maxDuration = 60;
const get = unstable_cache(async () => buildHome(await getIndex()), ["home-v4"], { revalidate: 240 });
const empty: Data = { generatedAt: null, total: 0, events: 0, crypto: { events: 0, total: 0 }, other: [], tiles: [], board: [], soon: [], story: null };
// If a refresh fails, the previous page stays up. Only a first build without any provider shows the version without numbers.
export default async function Page() { let data = empty; try { data = await get(); } catch (e) { if (process.env.NEXT_PHASE !== "phase-production-build") throw e; } return <Home data={data} />; }
