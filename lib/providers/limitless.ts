import { arr, getJson, httpsUrl, iso, money, num, obj, plain, price, str } from "../http.ts";
import { categorize, probabilityOf, sides } from "../normalize.ts";
import type { Level, Market, MarketDetail, ProviderAdapter } from "../types.ts";
import { about2027 } from "../year.ts";
import { clean } from "./polymarket.ts";
/**
 * Off by default. Limitless's terms (section 9) allow its content for personal, non-commercial use only,
 * so showing it here needs their written permission first. See docs/PROVIDERS.md.
 */
const BASE = process.env.LIMITLESS_URL ?? "https://api.limitless.exchange";
type J = Record<string, unknown>;
const headers = (): Record<string, string> => (process.env.LIMITLESS_API_KEY ? { "X-API-Key": process.env.LIMITLESS_API_KEY } : {});

export function normalize(m: J, group: J | null): MarketDetail | null {
  const slug = str(m.slug), title = str(m.title); if (!slug || !title) return null;
  const parent = group ? str(group.title) : null, volume = money(m.volumeFormatted);
  const tp = obj(m.tradePrices), buy = arr(obj(tp.buy).market), sell = arr(obj(tp.sell).market);
  let ask = price(buy[0]), bid = price(sell[0]);
  // An empty book is reported as 0.001 / 0.999, and an untraded market as exactly 0.5 / 0.5. Neither is a quote.
  if (ask !== null && ask >= 0.999) ask = null;
  if (bid !== null && bid <= 0.001) bid = null;
  const [y, n] = arr(m.prices).map(price), untouched = y === 0.5 && n === 0.5 && bid === null && ask === null;
  const last = untouched || y === undefined ? null : y;
  const win = num(m.winningOutcomeIndex), done = str(m.status) === "RESOLVED";
  const g = group ?? m, gid = str(g.slug) ?? slug, tags = [...arr(g.categories), ...arr(g.tags)].map((t) => str(t) ?? "");
  return {
    id: `limitless:${slug}`, provider: "limitless", externalId: slug, eventId: `limitless:${gid}`, eventTitle: parent ?? title, question: parent ? `${parent} ${title}` : title, label: parent ? title : null,
    category: categorize(tags, `${parent ?? ""} ${title}`), outcomes: ["Yes", "No"], ...sides(bid, ask), last, probability: probabilityOf(bid, ask, last), change24h: null,
    volume, volume24h: null, liquidity: money(m.liquidityFormatted), openInterest: money(m.openInterestFormatted), opensAt: iso(m.createdAt), tradingDeadline: iso(num(m.expirationTimestamp)), eventDate: null, resolutionDate: null,
    status: done ? "resolved" : str(m.status) === "FUNDED" ? "open" : "paused", result: done && win !== null ? (win === 0 ? "Yes" : "No") : null, resolvedAt: null,
    sourceUrl: `https://limitless.exchange/markets/${encodeURIComponent(gid)}`, image: httpsUrl(g.imageUrl), updatedAt: new Date().toISOString(),
    description: plain(m.description) ?? plain(g.description), resolutionSource: null, tokenYes: str(obj(m.tokens).yes), tokenNo: str(obj(m.tokens).no), feeRate: null, feeExponent: null, minOrderShares: null,
  };
}
const slim = (d: MarketDetail): Market => { const { description: _a, resolutionSource: _b, tokenYes: _c, tokenNo: _d, feeRate: _e, feeExponent: _f, minOrderShares: _g, ...m } = d; return m; };
export const limitless: ProviderAdapter = {
  id: "limitless", name: "Limitless", enabled: process.env.LIMITLESS_ENABLED === "true",
  async discover() {
    const markets: Market[] = [], excluded: Record<string, number> = {};
    for (let page = 1; page <= 20; page++) {
      const r = obj(await getJson(`${BASE}/markets/active?page=${page}&limit=25`, { ttl: 240, headers: headers() })), data = arr(r.data).map(obj);
      for (const g of data) for (const m of arr(g.markets).length ? arr(g.markets).map(obj) : [g]) {
        const d = normalize(m, m === g ? null : g); if (!d || d.status === "resolved") continue;
        const v = about2027({ question: d.question, eventTitle: d.eventTitle, deadline: d.tradingDeadline, opensAt: iso(m.startAt) });
        if (v.keep) markets.push(slim(d)); else excluded[v.reason] = (excluded[v.reason] ?? 0) + 1;
      }
      if (data.length < 25) break;
    }
    return { markets, resolved: [], excluded, groups: new Map() };
  },
  async detail(slug) { return /^[\w-]{1,160}$/.test(slug) ? normalize(obj(await getJson(`${BASE}/markets/${slug}`, { ttl: 20, headers: headers() })), null) : null; },
  async quotes(ids) { return (await Promise.all(ids.map((i) => limitless.detail(i).catch(() => null)))).filter((m): m is MarketDetail => !!m).map(slim); },
  async book(m) {
    const b = obj(await getJson(`${BASE}/markets/${m.externalId}/orderbook`, { ttl: 5, headers: headers() }));
    const side = (v: unknown, dir: number): Level[] => arr(v).map(obj).map((l) => ({ price: price(l.price) ?? -1, size: (num(l.size) ?? 0) / 1e6 })).filter((l) => l.price > 0 && l.price < 1 && l.size > 0).sort((x, y) => dir * (x.price - y.price));
    return { bids: side(b.bids, -1), asks: side(b.asks, 1), at: new Date().toISOString() };
  },
  async history(m) { return clean(arr(obj(await getJson(`${BASE}/markets/${m.externalId}/historical-price?interval=all`, { ttl: 300, headers: headers() })).prices).map(obj).map((x) => ({ t: Math.floor((num(x.timestamp) ?? 0) / 1000), p: price(x.price) ?? -1 })).filter((x) => x.t > 0 && x.p >= 0)); },
};
