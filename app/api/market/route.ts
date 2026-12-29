import { UpstreamError } from "@/lib/http";
import { json, limited, tooMany } from "@/lib/guard";
import { adapterFor } from "@/lib/providers";
import { jupiterRoute } from "@/lib/providers/jupiter";
export const maxDuration = 30;
export async function GET(req: Request) {
  if (limited(req, "market", 90)) return tooMany();
  const id = new URL(req.url).searchParams.get("id") ?? "", a = adapterFor(id);
  if (!a) return json({ error: "That market is not available here." }, "no-store", 404);
  try {
    const market = await a.adapter.detail(a.externalId);
    if (!market) return json({ error: "That market is not available here." }, "no-store", 404);
    const open = market.status !== "resolved";
    const [book, history, jupiter] = await Promise.all([
      open ? a.adapter.book(market).catch(() => null) : null, a.adapter.history(market).catch(() => null),
      open && market.provider === "polymarket" ? jupiterRoute(market.externalId).catch(() => null) : null,
    ]);
    return json({ market, book, history, jupiter }, "public, s-maxage=15, stale-while-revalidate=60");
  } catch (e) {
    if (e instanceof UpstreamError && (e.status === 404 || e.status === 422)) return json({ error: "That market is not available here." }, "no-store", 404);
    console.error("market", e); return json({ error: "The provider did not answer. Try again in a moment." }, "no-store", 502);
  }
}
