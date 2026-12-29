import { arr, getJson, obj } from "./http.ts";
import { compareTerms } from "./match.ts";
import { estimateBuy, depthUsd, type Estimate } from "./orders.ts";
import { active, adapterFor } from "./providers/index.ts";
import { jupHeaders, parseRoute, type Route } from "./providers/jupiter.ts";
import { HOME_SUBJECT, pickCrypto } from "./topic.ts";
import { buildSnapshot } from "./snapshot.ts";
import type { Index, Market, MarketDetail } from "./types.ts";
export interface RouteRow { market: Market; jupiter: Route | null; depth: number | null; estimate: Estimate | null; feeRate: number | null; at: string }
export interface CrossRow { a: Market; b: Market; equivalent: boolean; differences: string[]; unread: string[] }
export interface Compare { generatedAt: string | null; jupiterOk: boolean; venues: number; routes: RouteRow[]; cross: CrossRow[] }
export const ORDER = 100;
const BASE = process.env.JUPITER_PREDICTION_URL ?? "https://api.jup.ag/prediction/v1";
export async function buildCompare(s: Index): Promise<Compare> {
  const out: Compare = { generatedAt: new Date().toISOString(), jupiterOk: false, venues: active().length, routes: [], cross: [] };
  const poly = adapterFor("polymarket:1")?.adapter, ours = s.events.filter((e) => e.provider === "polymarket"), events = [...pickCrypto(ours, 6), ...ours.filter((e) => e.category !== HOME_SUBJECT).slice(0, 3)];
  for (const e of poly ? events : []) {
    const picks = e.markets.filter((m) => m.yesBid !== null && m.yesAsk !== null && m.status === "open").slice(0, 3); if (!picks.length) continue;
    const t = Date.now();
    const listed = await getJson(`${BASE}/events/POLY-${e.id.split(":")[1]}/markets?start=0&end=60`, { ttl: 30, tries: 1, timeout: 8000, headers: jupHeaders() }).then((r) => { out.jupiterOk = true; return arr(obj(r).data ?? obj(r).markets ?? r); }).catch(() => []);
    const rows = await Promise.all(picks.map(async (p): Promise<RouteRow | null> => {
      try {
        const d = await poly!.detail(p.id.split(":")[1]); if (!d) return null; const b = await poly!.book(d);
        let jupiter: Route | null = null; for (const l of listed) if ((jupiter = parseRoute(l, p.id.split(":")[1]))) break;
        const { description: _d, resolutionSource: _r, tokenYes: _y, tokenNo: _n, minOrderShares: _m, feeExponent, feeRate, ...market } = d;
        if (b?.bids[0]) { market.yesBid = b.bids[0].price; market.noAsk = +(1 - b.bids[0].price).toFixed(6); } if (b?.asks[0]) { market.yesAsk = b.asks[0].price; market.noBid = +(1 - b.asks[0].price).toFixed(6); }
        return { market, jupiter, depth: b && depthUsd(b.asks, 0.02), estimate: b && estimateBuy(b.asks, ORDER, feeRate, feeExponent), feeRate, at: new Date().toISOString() };
      } catch { return null; }
    }));
    out.routes.push(...rows.filter((r): r is RouteRow => !!r));
    if (!process.env.JUPITER_API_KEY) await new Promise((r) => setTimeout(r, Math.max(0, 2100 - (Date.now() - t)))); // keyless limit
  }
  if (active().length > 1) out.cross = await cross((await buildSnapshot()).events.flatMap((e) => e.markets));
  return out;
}
/** Titles only shortlist pairs. The rules text of both contracts decides. */
async function cross(all: Market[]): Promise<CrossRow[]> {
  const rows: CrossRow[] = [], a = all.filter((m) => m.provider === "polymarket"), b = all.filter((m) => m.provider !== "polymarket");
  for (const y of b) for (const x of a) {
    if (rows.length >= 40) return rows;
    const input = (m: Market, d: MarketDetail | null) => ({ provider: m.provider, question: m.question, label: m.label, deadline: m.tradingDeadline, rules: d?.description ?? null });
    if (!compareTerms(input(x, null), input(y, null)).similar) continue;
    const [dx, dy] = await Promise.all([x, y].map((m) => adapterFor(m.id)!.adapter.detail(m.externalId).catch(() => null)));
    const r = compareTerms(input(x, dx), input(y, dy)); rows.push({ a: x, b: y, equivalent: r.equivalent, differences: r.differences, unread: r.unread });
  }
  return rows;
}
