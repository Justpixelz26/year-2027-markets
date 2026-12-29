import { adapterFor } from "./providers/index.ts";
import type { Book, EventLite, Index, Lite, Market, Point } from "./types.ts";
export interface Story { market: Market; title: string; image: string | null; history: Point[]; book: Book; feeRate: number | null; feeExponent: number | null }
export interface Home { generatedAt: string | null; total: number; events: number; tiles: EventLite[]; board: EventLite[]; soon: EventLite[]; story: Story | null }
/** The front page leads with subjects anyone can enjoy. Wars, arrests and elections stay on the markets page. */
const SHOW = new Set(["Crypto", "AI", "Technology", "Economics", "Finance", "Sports", "Space", "Entertainment"]), HARD = /\b(war|kill\w*|death|dies?|invade|invasion|military|attack|ceasefire|custody|assassin\w*|earthquakes?|blockade|sanctions?|impeach\w*|arrest\w*|charged|houthis?|pandemic|trump|biden|congress|senate|elections?|president\w*)\b/i;
const cut = (e: EventLite, n: number): EventLite => ({ ...e, names: "", markets: e.markets.slice(0, n) });
export function pickEvents(events: EventLite[], n = 24): EventLite[] {
  const nice = events.filter((e) => SHOW.has(e.category) && !HARD.test(e.title) && e.image && e.markets.some((m) => m.probability !== null && m.probability > 0.02 && m.probability < 0.97) && (e.markets[0].probability ?? 1) < 0.97);
  // Take turns between subjects so one busy category can't fill the page.
  const mixed: EventLite[] = [], left = [...nice]; while (left.length && mixed.length < n) { const used = new Set<string>(); for (let i = 0; i < left.length && mixed.length < n; ) { if (used.has(left[i].category)) { i++; continue; } used.add(left[i].category); mixed.push(...left.splice(i, 1)); } }
  return mixed;
}
export async function buildHome(s: Index): Promise<Home> {
  const mixed = pickEvents(s.events), good = (m: Lite) => m.status === "open" && m.probability !== null && m.probability > 0.15 && m.probability < 0.85 && m.yesBid !== null && m.yesAsk !== null && m.yesAsk - m.yesBid <= 0.02;
  let story: Story | null = null;
  for (const e of mixed.slice(0, 10)) {
    const m = e.markets.filter(good).sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0))[0], x = m && adapterFor(m.id); if (!x) continue;
    try { const d = await x.adapter.detail(x.externalId); if (!d) continue; const [history, book] = await Promise.all([x.adapter.history(d), x.adapter.book(d)]);
      if (history && history.length >= 60 && book?.asks.length) { const { description: _a, resolutionSource: _b, tokenYes: _c, tokenNo: _d, minOrderShares: _e, feeRate, feeExponent, ...market } = d; story = { market, title: e.title, image: e.image, history: thin(history, 300), book: { ...book, asks: book.asks.slice(0, 60), bids: book.bids.slice(0, 5) }, feeRate, feeExponent }; break; } } catch { /* try the next one */ }
  }
  const today = new Date().toISOString().slice(0, 10), first = (e: EventLite) => Object.keys(e.days).sort().find((d) => d >= today) ?? "9999";
  return { generatedAt: s.generatedAt, total: s.total, events: s.events.length, story, tiles: mixed.slice(0, 8).map((e) => cut(e, 1)), board: mixed.slice(0, 9).map((e) => cut(e, 2)), soon: pickEvents(s.events, 200).filter((e) => (e.volume24h ?? 0) > 500).sort((a, b) => first(a).localeCompare(first(b))).slice(0, 12).map((e) => cut(e, 1)) };
}
export const thin = (p: Point[], n: number) => (p.length <= n ? p : Array.from({ length: n }, (_, i) => p[Math.round((i * (p.length - 1)) / (n - 1))]));
