import type { EventLite } from "./types.ts";
/** Crypto is the default subject everywhere. Everything else is one tap away. */
export const HOME_SUBJECT = "Crypto";
export const TOPICS = ["Bitcoin", "Ethereum", "Solana", "XRP", "Token launches", "More crypto"] as const;
export type Topic = (typeof TOPICS)[number];
export function topicOf(title: string): Topic {
  if (/launch a token|\bfdv\b|airdrop|\btge\b/i.test(title)) return "Token launches";
  if (/bitcoin|\bbtc\b|satoshi|micro ?strategy|\bbip-?\d/i.test(title)) return "Bitcoin";
  if (/ethereum|\beth\b/i.test(title)) return "Ethereum";
  if (/solana|\bsol\b/i.test(title)) return "Solana";
  if (/\bxrp\b|ripple/i.test(title)) return "XRP";
  return "More crypto";
}
/** "Bitcoin above ___ on January 3?" and "... January 4?" are the same question on different days. */
export const series = (title: string) => title.toLowerCase().replace(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/g, "").replace(/[\d,.$]+k?/g, "#").replace(/\s+/g, " ").trim();
/** The busiest crypto events, without repeats and without one coin filling the page. */
export function pickCrypto(events: EventLite[], n: number, perTopic = 3): EventLite[] {
  const seen = new Set<string>(), used = new Map<Topic, number>(), out: EventLite[] = [];
  for (const e of events) {
    if (out.length >= n) break;
    const m = e.markets[0], t = topicOf(e.title), k = series(e.title);
    if (e.category !== HOME_SUBJECT || !e.image || !(e.volume24h ?? 0) || seen.has(k) || (used.get(t) ?? 0) >= perTopic) continue;
    if (!m || m.probability === null || m.probability >= 0.97 || !e.markets.some((x) => (x.probability ?? 0) > 0.02)) continue;
    seen.add(k); used.set(t, (used.get(t) ?? 0) + 1); out.push(e);
  }
  return out;
}
/** One outcome as a readable line: fills the blank in the provider's title when it has one. */
export function outcomeTitle(title: string, label: string | null): string {
  const l = label?.replace(/^[↑↓]\s*/, "").trim(); if (!l) return title;
  if (/_{2,}/.test(title)) return title.replace(/\s*_{2,}\s*/, ` ${l} `).replace(/\s+\?/, "?").trim();
  if (/\bby\s*\.{3,}\s*\??\s*$/i.test(title)) return `${title.replace(/\s*\.{3,}\s*\??\s*$/, "")} ${l.replace(/^by /i, "")}?`;
  return `${title.replace(/\s*\?\s*$/, "")}: ${l}`;
}
