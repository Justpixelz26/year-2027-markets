import type { Book, Level } from "./types.ts";
export interface Estimate { shares: number; spent: number; average: number; worst: number; filled: boolean; fee: number | null; payout: number; maxLoss: number | null; slippage: number }

export const noBook = (b: Book): Book => ({ at: b.at, asks: b.bids.map((l) => ({ price: +(1 - l.price).toFixed(6), size: l.size })), bids: b.asks.map((l) => ({ price: +(1 - l.price).toFixed(6), size: l.size })) });

/** Walks the visible asks until the money runs out. `rate` null means the fee is unknown, not free. */
export function estimateBuy(asks: Level[], usd: number, rate: number | null, exponent: number | null): Estimate | null {
  if (!(usd > 0) || !asks.length) return null;
  let left = usd, shares = 0, spent = 0, worst = asks[0].price, fee = 0;
  for (const { price, size } of asks) {
    if (left <= 1e-9) break;
    const take = Math.min(size, left / price);
    if (take <= 0) continue;
    shares += take; spent += take * price; left -= take * price; worst = price;
    if (rate !== null) fee += take * rate * (price * (1 - price)) ** (exponent ?? 1);
  }
  if (!shares) return null;
  const f = rate === null ? null : Math.round(fee * 1e5) / 1e5;
  return { shares, spent, average: spent / shares, worst, filled: left <= 0.005, fee: f, payout: shares, maxLoss: f === null ? null : spent + f, slippage: spent / shares - asks[0].price };
}
export const depthUsd = (levels: Level[], within: number) => { const best = levels[0]?.price; return best === undefined ? null : levels.filter((l) => Math.abs(l.price - best) <= within + 1e-9).reduce((s, l) => s + l.price * l.size, 0); };
