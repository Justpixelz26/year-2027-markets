import { arr, getJson, httpsUrl, iso, money, num, obj, plain, price, str } from "../http.ts";
import { categorize, flip, probabilityOf, sides } from "../normalize.ts";
import type { Book, EventGroup, Level, Market, MarketDetail, Point, ProviderAdapter } from "../types.ts";
import { about2027 } from "../year.ts";

const GAMMA = process.env.POLYMARKET_GAMMA_URL ?? "https://gamma-api.polymarket.com";
const CLOB = process.env.POLYMARKET_CLOB_URL ?? "https://clob.polymarket.com";
const DATA = process.env.POLYMARKET_DATA_URL ?? "https://data-api.polymarket.com";
type J = Record<string, unknown>;

const tagsOf = (e: J) => arr(e.tags).map((t) => str(obj(t).label) ?? str(obj(t).slug) ?? "").filter(Boolean);

export function normalize(m: J, event: J): MarketDetail | null {
  const externalId = str(m.id), question = str(m.question);
  if (!externalId || !/^\d+$/.test(externalId) || !question) return null;
  const names = arr(m.outcomes).map((o) => str(o) ?? "");
  if (names.length !== 2 || !names[0] || !names[1]) return null;
  // Every binary market here lists YES first; if one ever arrives reversed, turn it around.
  const reversed = /^no$/i.test(names[0]) && /^yes$/i.test(names[1]);
  let bid = price(m.bestBid), ask = price(m.bestAsk), last = price(m.lastTradePrice), change = num(m.oneDayPriceChange);
  if (bid === 0) bid = null;
  if (ask === 1 || ask === 0) ask = null;
  if (last === 0 && !(money(m.volumeNum) ?? money(m.volume))) last = null;
  if (reversed) { [bid, ask] = [flip(ask), flip(bid)]; last = flip(last); change = change === null ? null : -change; }
  const tokens = arr(m.clobTokenIds).map(str);
  const closed = m.closed === true;
  const finals = arr(m.outcomePrices).map(num);
  const win = closed ? finals.findIndex((p) => p !== null && p >= 0.99) : -1;
  const eventId = str(event.id) ?? externalId, slug = str(event.slug), fee = obj(m.feeSchedule);
  const tags = tagsOf(event), title = str(event.title) ?? question;
  return {
    id: `polymarket:${externalId}`, provider: "polymarket", externalId, eventId: `polymarket:${eventId}`, eventTitle: title, question,
    label: str(m.groupItemTitle), category: categorize(tags, `${title} ${question}`), outcomes: reversed ? ["Yes", "No"] : [names[0], names[1]],
    ...(closed ? sides(null, null) : sides(bid, ask)), last, probability: closed ? (win === 0 ? 1 : win === 1 ? 0 : null) : probabilityOf(bid, ask, last), change24h: change,
    volume: money(m.volumeNum) ?? money(m.volume), volume24h: money(m.volume24hr), liquidity: money(m.liquidityNum) ?? money(m.liquidity), openInterest: null,
    opensAt: iso(m.startDate) ?? iso(m.createdAt), tradingDeadline: iso(m.endDate) ?? iso(event.endDate), eventDate: iso(m.gameStartTime), resolutionDate: null,
    status: closed ? "resolved" : m.acceptingOrders === false ? "paused" : "open", result: win >= 0 ? names[win] : null, resolvedAt: closed ? iso(m.closedTime) : null,
    sourceUrl: slug ? `https://polymarket.com/event/${encodeURIComponent(slug)}` : "https://polymarket.com", image: httpsUrl(m.image) ?? httpsUrl(event.image),
    updatedAt: new Date().toISOString(), description: plain(m.description), resolutionSource: httpsUrl(m.resolutionSource),
    tokenYes: tokens[reversed ? 1 : 0] ?? null, tokenNo: tokens[reversed ? 0 : 1] ?? null,
    feeRate: m.feesEnabled === false ? 0 : num(fee.rate), feeExponent: num(fee.exponent), minOrderShares: num(m.orderMinSize),
  };
}
const slim = (d: MarketDetail): Market => { const { description: _a, resolutionSource: _b, tokenYes: _c, tokenNo: _d, feeRate: _e, feeExponent: _f, minOrderShares: _g, ...m } = d; return m; };
const verdict = (d: Market, m: J, settled = false) => about2027({ crypto: !settled && d.category === "Crypto", question: d.question, eventTitle: d.eventTitle, deadline: d.tradingDeadline, opensAt: d.opensAt, singleGame: Boolean(m.gameStartTime || m.sportsMarketType) });

async function events(params: Record<string, string>, pages: number): Promise<J[]> {
  const out: J[] = [];
  // Two at a time is gentle on the provider and still finishes well inside the server's time limit.
  for (let i = 0; i < pages; i += 2) {
    const got = await Promise.all([i, i + 1].filter((n) => n < pages).map((n) => getJson(`${GAMMA}/events?${new URLSearchParams({ limit: "50", offset: String(n * 50), ...params })}`, { ttl: 0, timeout: 25000 })));
    for (const g of got) out.push(...arr(g).map(obj));
    if (got.some((g) => arr(g).length < 50)) break;
  }
  return out;
}

export const polymarket: ProviderAdapter = {
  id: "polymarket", name: "Polymarket", enabled: process.env.POLYMARKET_ENABLED !== "false",
  async discover() {
    const order = { order: "volume24hr", ascending: "false" };
    const span = { closed: "false", end_date_min: "2027-01-01T06:00:00Z", end_date_max: "2028-01-02T00:00:00Z" };
    const [crypto, year, later, done] = await Promise.all([
      // Crypto is the main subject, so it is read in full instead of only the busiest events.
      events({ ...order, ...span, tag_slug: "crypto" }, 10),
      events({ ...order, ...span }, 12),
      // Events that run past 2027 can still hold contracts that close inside it.
      events({ ...order, closed: "false", end_date_min: "2028-01-02T00:00:00Z", end_date_max: "2032-01-01T00:00:00Z" }, 2),
      Promise.all([0, 100, 200, 300].map((offset) => getJson(`${GAMMA}/markets?${new URLSearchParams({ limit: "100", offset: String(offset), closed: "true", end_date_min: "2027-01-01T06:00:00Z", end_date_max: "2028-01-02T00:00:00Z", order: "closedTime", ascending: "false" })}`, { ttl: 0, timeout: 25000 }).then(arr).catch(() => []))).then((p) => p.flat()),
    ]);
    const markets: Market[] = [], excluded: Record<string, number> = {}, groups = new Map<string, Partial<EventGroup>>(), seen = new Set<string>();
    for (const e of [...crypto, ...year, ...later]) {
      for (const raw of arr(e.markets).map(obj)) {
        if (raw.closed === true || raw.active === false || raw.archived === true) continue;
        const d = normalize(raw, e); if (!d || seen.has(d.id)) continue; seen.add(d.id);
        const v = verdict(d, raw);
        if (!v.keep) { excluded[v.reason] = (excluded[v.reason] ?? 0) + 1; continue; }
        markets.push(slim(d));
        if (!groups.has(d.eventId)) groups.set(d.eventId, { image: httpsUrl(e.image) });
      }
    }
    const resolved: Market[] = [];
    for (const raw of done.map(obj)) { const d = normalize(raw, obj(arr(raw.events)[0])); if (d && !resolved.some((r) => r.id === d.id) && d.result && d.resolvedAt && verdict(d, raw, true).keep) resolved.push(slim(d)); }
    return { markets, resolved, excluded, groups };
  },
  async detail(id, ttl = 20) {
    if (!/^\d{1,12}$/.test(id)) return null;
    // The list form carries the parent event; the single form leaves it out. Closed markets need their own query.
    const q = `${GAMMA}/markets?id=${id}&limit=1&include_tag=true`;
    const m = obj(arr(await getJson(q, { ttl }))[0] ?? arr(await getJson(`${q}&closed=true`, { ttl }))[0]);
    const e = obj(arr(m.events)[0]);
    if (!arr(e.tags).length && arr(m.tags).length) e.tags = m.tags;
    return normalize(m, e);
  },
  async event(id) {
    if (!/^\d{1,12}$/.test(id)) return null;
    const e = obj(await getJson(`${GAMMA}/events/${id}`, { ttl: 30 }));
    return arr(e.markets).map(obj).filter((m) => m.active !== false && m.archived !== true).map((m) => ({ m, d: normalize(m, e) })).filter((x): x is { m: J; d: MarketDetail } => !!x.d && (x.d.status === "resolved" || verdict(x.d, x.m).keep)).map((x) => slim(x.d));
  },
  async quotes(ids) {
    const ok = ids.filter((i) => /^\d{1,12}$/.test(i)); if (!ok.length) return [];
    const read = async (list: string[], closed: boolean) => { const q = new URLSearchParams([["limit", String(list.length)], ["closed", String(closed)], ...list.map((i) => ["id", i] as [string, string])]); return arr(await getJson(`${GAMMA}/markets?${q}`, { ttl: 10 })).map(obj); };
    const open = await read(ok, false), left = ok.filter((i) => !open.some((m) => str(m.id) === i));
    return [...open, ...(left.length ? await read(left, true).catch(() => []) : [])].map((m) => normalize(m, obj(arr(m.events)[0]))).filter((m): m is MarketDetail => !!m).map(slim);
  },
  async book(m, ttl = 5) {
    if (!m.tokenYes) return null;
    const b = obj(await getJson(`${CLOB}/book?token_id=${m.tokenYes}`, { ttl }));
    const side = (v: unknown, dir: number): Level[] => arr(v).map(obj).map((l) => ({ price: price(l.price) ?? -1, size: num(l.size) ?? 0 })).filter((l) => l.price > 0 && l.price < 1 && l.size > 0).sort((x, y) => dir * (x.price - y.price));
    const ts = num(b.timestamp);
    return { bids: side(b.bids, -1), asks: side(b.asks, 1), at: new Date(ts ?? Date.now()).toISOString() } satisfies Book;
  },
  async history(m) {
    if (!m.tokenYes) return null;
    const out: Point[] = []; let cursor: string | null = null;
    for (let i = 0; i < 4; i++) {
      const q = new URLSearchParams({ token_id: m.tokenYes, interval: "max", ...(cursor ? { cursor } : {}) });
      const r = obj(await getJson(`${DATA}/v2/prices-history?${q}`, { ttl: 600 }));
      for (const x of arr(r.data ?? r.history).map(obj)) { const t = num(x.timestamp ?? x.t), p = price(x.price ?? x.p); if (t !== null && p !== null) out.push({ t: t > 1e11 ? Math.floor(t / 1000) : t, p }); }
      const pg = obj(r.pagination); cursor = pg.has_more === true ? str(pg.next_cursor) : null; if (!cursor) break;
    }
    return clean(out);
  },
};
export function clean(points: Point[]): Point[] | null {
  const by = new Map<number, number>(); for (const p of points) by.set(p.t, p.p);
  const s = [...by].sort((a, b) => a[0] - b[0]).map(([t, p]) => ({ t, p }));
  return s.length >= 2 ? s : null;
}
