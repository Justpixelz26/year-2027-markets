import { json, limited, tooMany } from "@/lib/guard";
import { adapterFor } from "@/lib/providers";
import type { Market } from "@/lib/types";
export async function GET(req: Request) {
  if (limited(req, "quotes", 90)) return tooMany();
  const ids = [...new Set((new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean))].slice(0, 40);
  const by = new Map<string, { q: (ids: string[]) => Promise<Market[]>; ids: string[] }>();
  for (const id of ids) { const a = adapterFor(id); if (a) { const g = by.get(a.adapter.id) ?? { q: a.adapter.quotes, ids: [] }; g.ids.push(a.externalId); by.set(a.adapter.id, g); } }
  const got = await Promise.allSettled([...by.values()].map((g) => g.q(g.ids)));
  if (got.length && got.every((g) => g.status === "rejected")) return json({ error: "The provider did not answer." }, "no-store", 502);
  return json({ markets: got.flatMap((g) => (g.status === "fulfilled" ? g.value : [])), at: new Date().toISOString() }, "public, s-maxage=15, stale-while-revalidate=30");
}
