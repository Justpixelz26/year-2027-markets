import { byVolume } from "./normalize.ts";
import { active } from "./providers/index.ts";
import type { EventGroup, Snapshot } from "./types.ts";
/** Reads every enabled provider. One failing provider never takes the others down. */
export async function buildSnapshot(): Promise<Snapshot> {
  const list = active(), got = await Promise.allSettled(list.map((a) => a.discover()));
  const snap: Snapshot = { generatedAt: new Date().toISOString(), events: [], resolved: [], excluded: {}, providers: [] };
  const events = new Map<string, EventGroup>();
  got.forEach((g, i) => {
    const a = list[i];
    if (g.status === "rejected") { console.error(a.id, g.reason); snap.providers.push({ id: a.id, ok: false, error: "Did not answer", markets: 0 }); return; }
    snap.providers.push({ id: a.id, ok: true, markets: g.value.markets.length });
    snap.resolved.push(...g.value.resolved);
    for (const [k, n] of Object.entries(g.value.excluded)) snap.excluded[k] = (snap.excluded[k] ?? 0) + n;
    for (const m of g.value.markets) {
      let e = events.get(m.eventId);
      if (!e) events.set(m.eventId, (e = { id: m.eventId, provider: a.id, title: m.eventTitle, category: m.category, image: g.value.groups.get(m.eventId)?.image ?? m.image, volume: null, volume24h: null, liquidity: null, sourceUrl: m.sourceUrl, markets: [] }));
      e.markets.push(m);
      for (const k of ["volume", "volume24h", "liquidity"] as const) if (m[k] !== null) e[k] = (e[k] ?? 0) + m[k]!;
    }
  });
  if (!snap.providers.some((p) => p.ok)) throw new Error("No provider answered");
  for (const e of events.values()) { e.markets.sort((a, b) => (b.probability ?? -1) - (a.probability ?? -1) || byVolume(a, b)); snap.events.push(e); }
  snap.events.sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0));
  snap.resolved.sort((a, b) => Date.parse(b.resolvedAt ?? "0") - Date.parse(a.resolvedAt ?? "0"));
  return snap;
}
