import { buildSnapshot } from "@/lib/snapshot";
import type { Snapshot } from "@/lib/types";
// Rebuilt at most every four minutes. If a rebuild fails, the last good copy keeps being served.
export const revalidate = 240; export const dynamic = "force-static"; export const maxDuration = 60;
const empty: Snapshot = { generatedAt: null, events: [], resolved: [], excluded: {}, providers: [] };
export async function GET() {
  try { return Response.json(await buildSnapshot()); }
  catch (e) { if (process.env.NEXT_PHASE === "phase-production-build") return Response.json(empty); throw e; }
}
