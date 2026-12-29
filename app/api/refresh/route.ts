import { json, limited, tooMany } from "@/lib/guard";
import { getIndex } from "@/lib/index-cache";
export const dynamic = "force-dynamic"; export const maxDuration = 60;
/** Runs every ten minutes (vercel.json) so the first visitor after a quiet spell still gets a recent list. It only re-reads public data. */
export async function GET(req: Request) {
  if (limited(req, "refresh", 3)) return tooMany();
  const site = process.env.VERCEL_PROJECT_PRODUCTION_URL, origin = site ? `https://${site}` : new URL(req.url).origin, t = Date.now(), before = (await getIndex()).generatedAt;
  await new Promise((r) => setTimeout(r, 20_000)); // the new list is being built in the background
  const after = (await getIndex()).generatedAt;
  const got = await Promise.allSettled(["/", "/api/index", "/api/compare"].map((p) => fetch(origin + p, { cache: "no-store", signal: AbortSignal.timeout(30_000) }).then((r) => r.status)));
  const done = { by: req.headers.get("user-agent")?.startsWith("vercel-cron") ? "schedule" : "visit", before, after, pages: got.map((g) => (g.status === "fulfilled" ? g.value : "failed")), ms: Date.now() - t };
  console.log("refresh", JSON.stringify(done)); // the only record that the schedule is running
  return json(done);
}
