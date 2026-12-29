import type { EventGroup, EventLite, Index, Lite, Market, Snapshot } from "./types.ts";
import { deadlineDay } from "./year.ts";
const r4 = (n: number | null) => (n === null ? null : Math.round(n * 1e4) / 1e4), r0 = (n: number | null) => (n === null ? null : Math.round(n));
export const lite = (m: Market): Lite => ({ id: m.id, question: m.question, label: m.label, outcomes: m.outcomes, yesBid: m.yesBid, yesAsk: m.yesAsk, probability: r4(m.probability), change24h: r4(m.change24h), volume24h: r0(m.volume24h), tradingDeadline: m.tradingDeadline, status: m.status, result: m.result, resolvedAt: m.resolvedAt });
export function eventLite(e: EventGroup, keep = 4): EventLite {
  const days: Record<string, number> = {}; for (const m of e.markets) if (m.tradingDeadline) { const d = deadlineDay(m.tradingDeadline); days[d] = (days[d] ?? 0) + 1; }
  // "By June 30?" ladders read in date order; price levels lead with the closest call; everything else leads with the likeliest outcome.
  const ladder = e.markets.length > 1 && Object.keys(days).length === e.markets.length, strikes = !ladder && /\b(above|below|over|hit)\s*_{2,}/i.test(e.title), half = (m: Market) => (m.probability === null ? 9 : Math.abs(m.probability - 0.5)), list = strikes ? [...e.markets].sort((a, b) => half(a) - half(b)) : ladder ? [...e.markets].sort((a, b) => Date.parse(a.tradingDeadline!) - Date.parse(b.tradingDeadline!)) : e.markets;
  return { id: e.id, provider: e.provider, title: e.title, category: e.category, image: e.image, volume: r0(e.volume), volume24h: r0(e.volume24h), liquidity: r0(e.liquidity), sourceUrl: e.sourceUrl, count: e.markets.length, names: e.markets.slice(keep).map((m) => m.label ?? "").join("|"), days, markets: list.slice(0, keep).map(lite) };
}
export const toIndex = (s: Snapshot): Index => ({ generatedAt: s.generatedAt, total: s.events.reduce((n, e) => n + e.markets.length, 0), events: s.events.map((e) => eventLite(e)), resolved: s.resolved.slice(0, 40).map((m) => ({ market: lite(m), title: m.eventTitle, category: m.category, image: m.image })), providers: s.providers, excluded: s.excluded });
