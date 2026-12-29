import { buildCompare, type Compare } from "@/lib/compare";
export const revalidate = 180; export const dynamic = "force-static"; export const maxDuration = 60;
const empty: Compare = { generatedAt: null, jupiterOk: false, venues: 1, routes: [], cross: [] };
export async function GET() {
  try { return Response.json(await buildCompare()); }
  catch (e) { if (process.env.NEXT_PHASE === "phase-production-build") return Response.json(empty); throw e; }
}
