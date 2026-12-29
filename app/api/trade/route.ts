import { json, limited, tooMany } from "@/lib/guard";
import { buildOrder, checkOrder } from "@/lib/trading";
export async function POST(req: Request) {
  if (limited(req, "trade", 6)) return tooMany();
  const c = checkOrder(await req.json().catch(() => null), req.headers.get("x-vercel-ip-country"));
  if (!c.ok) return json({ error: c.error }, "no-store", c.status);
  try { return json(await buildOrder(c.order)); } catch (e) { console.error(e); return json({ error: "Jupiter could not build this order. Nothing was signed or spent." }, "no-store", 502); }
}
