import { toIndex } from "@/lib/lite";
import { buildSnapshot } from "@/lib/snapshot";
import type { Index } from "@/lib/types";
// Rebuilt at most every four minutes. If a rebuild fails, the last good copy keeps being served.
export const revalidate = 240; export const dynamic = "force-static"; export const maxDuration = 60;
const empty: Index = { generatedAt: null, total: 0, events: [], resolved: [], excluded: {}, providers: [] };
export async function GET() {
  try { return Response.json(toIndex(await buildSnapshot())); }
  catch (e) { if (process.env.NEXT_PHASE === "phase-production-build") return Response.json(empty); throw e; }
}
