import { deadlineDay } from "./year.ts";
import { active } from "./providers/index.ts";
import { buildSnapshot } from "./snapshot.ts";
import type { Book, Market, Point } from "./types.ts";
export interface Featured { market: Market; history: Point[]; book: Book; feeRate: number | null; feeExponent: number | null }
export interface Home { generatedAt: string | null; markets: number; events: number; volume: number | null; days: Record<string, { n: number; top: string }>; featured: Featured[]; top: { id: string; title: string; label: string | null; probability: number; category: string }[] }
/** Contested, liquid questions make the best demonstration. Elections and conflicts are left to the markets page. */
const SHOW = new Set(["Crypto", "AI", "Technology", "Economics", "Finance", "Sports", "Space", "Entertainment"]);
export async function buildHome(): Promise<Home> {
  const s = await buildSnapshot(), all = s.events.flatMap((e) => e.markets), days: Home["days"] = {}, vol: Record<string, number> = {};
  for (const m of all) if (m.tradingDeadline) { const d = deadlineDay(m.tradingDeadline), v = m.volume24h ?? 0; days[d] ??= { n: 0, top: m.eventTitle }; days[d].n++; if (v > (vol[d] ?? 0)) { vol[d] = v; days[d].top = m.eventTitle; } }
  const good = (m: Market) => m.probability !== null && m.yesBid !== null && m.yesAsk !== null && m.status === "open";
  const picks: Market[] = [];
  for (const e of s.events) {
    const m = e.markets.filter((m) => good(m) && SHOW.has(m.category) && m.probability! >= 0.12 && m.probability! <= 0.88 && m.yesAsk! - m.yesBid! <= 0.03).sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0))[0];
    if (m && !picks.some((p) => p.category === m.category)) picks.push(m);
    if (picks.length === 6) break;
  }
  const featured = (await Promise.all(picks.map(async (market) => {
    const a = active().find((x) => x.id === market.provider)!;
    try { const d = await a.detail(market.externalId, 600); if (!d) return null; const [history, book] = await Promise.all([a.history(d), a.book(d, 600)]);
      return history && history.length >= 20 && book?.asks.length && book.bids.length ? { market, history: thin(history, 365), book: { ...book, bids: book.bids.slice(0, 40), asks: book.asks.slice(0, 40) }, feeRate: d.feeRate, feeExponent: d.feeExponent } : null; } catch { return null; }
  }))).filter((f): f is Featured => !!f).slice(0, 3);
  const top = s.events.filter((e) => SHOW.has(e.category)).map((e) => ({ e, m: e.markets.find(good) })).filter((x) => x.m).slice(0, 6).map(({ e, m }) => ({ id: m!.id, title: e.title, label: e.markets.length > 1 ? m!.label : null, probability: m!.probability!, category: e.category }));
  const volumes = all.map((m) => m.volume24h).filter((v): v is number => v !== null);
  return { generatedAt: s.generatedAt, markets: all.length, events: s.events.length, volume: volumes.length ? volumes.reduce((a, b) => a + b, 0) : null, days, featured, top };
}
export const thin = (p: Point[], n: number) => (p.length <= n ? p : Array.from({ length: n }, (_, i) => p[Math.round((i * (p.length - 1)) / (n - 1))]));
