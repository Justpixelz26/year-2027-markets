import { eventLite } from "./lite.ts";
import { active } from "./providers/index.ts";
import { buildSnapshot } from "./snapshot.ts";
import type { Book, EventLite, Market, Point } from "./types.ts";
export interface Story { market: Market; title: string; image: string | null; history: Point[]; book: Book; feeRate: number | null; feeExponent: number | null }
export interface Home { generatedAt: string | null; total: number; events: number; tiles: EventLite[]; board: EventLite[]; soon: EventLite[]; story: Story | null }
/** The front page leads with subjects anyone can enjoy. Wars, arrests and elections stay on the markets page. */
const SHOW = new Set(["Crypto", "AI", "Technology", "Economics", "Finance", "Sports", "Space", "Entertainment"]), HARD = /\b(war|kill\w*|death|dies?|invade|invasion|military|attack|ceasefire|custody|assassin\w*|earthquakes?|blockade|sanctions?|impeach\w*|arrest\w*|pandemic|trump|biden|congress|senate|elections?|president\w*)\b/i;
export async function buildHome(): Promise<Home> {
  const s = await buildSnapshot(), nice = s.events.filter((e) => SHOW.has(e.category) && !HARD.test(e.title) && e.image && e.markets.some((m) => m.probability !== null && m.probability > 0.02 && m.probability < 0.97) && (e.markets[0].probability ?? 1) < 0.97);
  // Take turns between subjects so one busy category can't fill the page.
  const mixed: typeof nice = [], left = [...nice]; while (left.length && mixed.length < 24) { const used = new Set<string>(); for (let i = 0; i < left.length && mixed.length < 24; ) { if (used.has(left[i].category)) { i++; continue; } used.add(left[i].category); mixed.push(...left.splice(i, 1)); } }
  let story: Story | null = null;
  for (const e of mixed.slice(0, 10)) {
    const m = e.markets.filter((m) => m.status === "open" && m.probability !== null && m.probability > 0.15 && m.probability < 0.85 && m.yesBid !== null && m.yesAsk !== null && m.yesAsk - m.yesBid <= 0.02).sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0))[0]; if (!m) continue;
    try { const a = active().find((x) => x.id === m.provider)!, d = await a.detail(m.externalId, 600); if (!d) continue; const [history, book] = await Promise.all([a.history(d), a.book(d, 600)]);
      if (history && history.length >= 60 && book?.asks.length) { story = { market: m, title: e.title, image: e.image, history: thin(history, 300), book: { ...book, asks: book.asks.slice(0, 60), bids: book.bids.slice(0, 5) }, feeRate: d.feeRate, feeExponent: d.feeExponent }; break; } } catch { /* try the next one */ }
  }
  const now = Date.now(), first = (e: (typeof nice)[number]) => Math.min(...e.markets.map((m) => Date.parse(m.tradingDeadline ?? "9999")).filter((t) => t > now));
  return { generatedAt: s.generatedAt, total: s.events.reduce((n, e) => n + e.markets.length, 0), events: s.events.length, story, tiles: mixed.slice(0, 8).map((e) => eventLite(e, 1)), board: mixed.slice(0, 9).map((e) => eventLite(e, 2)), soon: [...nice].filter((e) => (e.volume24h ?? 0) > 500).sort((a, b) => first(a) - first(b)).slice(0, 12).map((e) => eventLite(e, 1)) };
}
export const thin = (p: Point[], n: number) => (p.length <= n ? p : Array.from({ length: n }, (_, i) => p[Math.round((i * (p.length - 1)) / (n - 1))]));
