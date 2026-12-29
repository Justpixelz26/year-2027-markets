import { Home } from "@/components/home/home";
import { buildHome, type Home as Data } from "@/lib/home";
export const revalidate = 600; export const maxDuration = 60;
const empty: Data = { generatedAt: null, total: 0, events: 0, tiles: [], board: [], soon: [], story: null };
// If a refresh fails, the previous page stays up. Only a first build without any provider shows the version without numbers.
export default async function Page() { let data = empty; try { data = await buildHome(); } catch (e) { if (process.env.NEXT_PHASE !== "phase-production-build") throw e; } return <Home data={data} />; }
