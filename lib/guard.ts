/** Per-visitor limit held in memory. It protects each server instance; Vercel's firewall can add a global limit. */
const hits = new Map<string, { n: number; until: number }>();
export function limited(req: Request, name: string, max: number, seconds = 60): boolean {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown", key = `${name}:${ip}`, now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + seconds * 1000 }); return false; }
  return ++h.n > max;
}
export const isAddress = (s: string | null): s is string => !!s && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
export const json = (body: unknown, cache = "no-store", status = 200) => Response.json(body, { status, headers: { "Cache-Control": cache } });
export const tooMany = () => json({ error: "Too many requests. Wait a minute, then try again." }, "no-store", 429);
