import { deadlineDay } from "./year.ts";
/** Deterministic matching. Two contracts are equal only when every term could be read from both rules and agrees. */
export interface Terms { asset: string | null; kind: "touch" | "close" | null; direction: "above" | "below" | null; threshold: number | null; day: string | null; source: string | null; zone: string | null }
export interface MatchInput { provider: string; question: string; label?: string | null; rules: string | null; deadline: string | null }

const ASSETS: [string, RegExp][] = [["BTC", /\b(bitcoin|btc)\b/i], ["ETH", /\b(ethereum|eth)\b/i], ["SOL", /\b(solana|sol)\b/i], ["XRP", /\bxrp\b/i], ["GOLD", /\bgold\b/i], ["DXY", /\b(dxy|dollar index)\b/i], ["SPX", /\bs&p ?500\b/i]];
const SOURCES: [string, RegExp][] = [["Binance", /\bbinance\b/i], ["Coinbase", /\bcoinbase\b/i], ["Pyth", /\bpyth\b/i], ["Chainlink", /\bchainlink\b/i], ["CF Benchmarks", /\bcf benchmarks|\bbrti\b/i]];

export function terms(m: MatchInput): Terms {
  const q = `${m.question} ${m.label ?? ""}`, r = m.rules ?? "", all = `${q} ${r}`;
  const pick = (t: [string, RegExp][], s: string) => t.find(([, re]) => re.test(s))?.[0] ?? null;
  const t = q.match(/(?:[$↑↓]\s*|\b(?:above|below|reach|hit|under|over)\s+\$?)(\d[\d,]*(?:\.\d+)?)\s*(k|m|b|t)?\b/i);
  const mult = { k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[(t?.[2] ?? "").toLowerCase()] ?? 1;
  const touch = /\b(any|1[- ]minute|one[- ]minute)\b[^.]{0,80}\b(high|low|candle)|\b(hits?|reach(es)?|touch(es)?)\b/i.test(r || q);
  const close = /\b(final|closing|close) price\b|\bcloses? (above|below|at)\b|\bat (noon|12:00|11:59)[^.]{0,40}\bon\b/i.test(r || q);
  return {
    asset: pick(ASSETS, q), source: pick(SOURCES, r), zone: /\bET\b|eastern time|new york/i.test(r) ? "ET" : /\bUTC\b/.test(r) ? "UTC" : null,
    kind: touch && !/\bcloses? (above|below)\b/i.test(q) ? "touch" : close ? "close" : null,
    direction: /↓|\b(below|under|dip|fall|drop|less than)\b/i.test(q) ? "below" : /↑|\b(above|over|reach|hit|exceed|at least)\b/i.test(q) ? "above" : null,
    threshold: t ? Number(t[1].replace(/,/g, "")) * mult : null, day: m.deadline ? deadlineDay(m.deadline) : null,
  };
}
export interface MatchResult { equivalent: boolean; similar: boolean; differences: string[]; unread: string[] }
const NAMES: Record<keyof Terms, string> = { asset: "Asset", kind: "Touch or close", direction: "Direction", threshold: "Price level", day: "Deadline", source: "Data source", zone: "Time zone" };
export function compareTerms(a: MatchInput, b: MatchInput): MatchResult {
  const x = terms(a), y = terms(b), differences: string[] = [], unread: string[] = [];
  for (const k of Object.keys(NAMES) as (keyof Terms)[]) { if (x[k] === null || y[k] === null) unread.push(NAMES[k]); else if (x[k] !== y[k]) differences.push(NAMES[k]); }
  return { equivalent: !differences.length && !unread.length, similar: x.asset !== null && x.asset === y.asset && x.threshold !== null && x.threshold === y.threshold, differences, unread };
}
