import { json, limited, tooMany } from "@/lib/guard";
import { adapterFor } from "@/lib/providers";
export async function GET(req: Request) {
  if (limited(req, "book", 90)) return tooMany();
  const a = adapterFor(new URL(req.url).searchParams.get("id") ?? ""); if (!a) return json({ error: "Unknown market" }, "no-store", 404);
  try { const m = await a.adapter.detail(a.externalId); return json({ book: m && (await a.adapter.book(m)) }, "public, s-maxage=5, stale-while-revalidate=15"); }
  catch { return json({ error: "The provider did not answer." }, "no-store", 502); }
}
