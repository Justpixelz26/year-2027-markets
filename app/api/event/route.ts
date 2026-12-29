import { json, limited, tooMany } from "@/lib/guard";
import { lite } from "@/lib/lite";
import { adapterFor } from "@/lib/providers";
export async function GET(req: Request) {
  if (limited(req, "event", 60)) return tooMany();
  const a = adapterFor(new URL(req.url).searchParams.get("id") ?? ""); if (!a?.adapter.event) return json({ error: "Unknown event" }, "no-store", 404);
  try { const m = await a.adapter.event(a.externalId); return json({ markets: (m ?? []).map(lite) }, "public, s-maxage=30, stale-while-revalidate=120"); }
  catch { return json({ error: "The provider did not answer." }, "no-store", 502); }
}
