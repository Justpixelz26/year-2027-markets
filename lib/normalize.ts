import type { Category, Market } from "./types.ts";

export const flip = (p: number | null) => (p === null ? null : Math.round((1 - p) * 1e6) / 1e6);
/** Jupiter quotes prices in micro-dollars, Kalshi in cents. */
export const fromMicro = (v: number | null) => (v === null ? null : v / 1e6);
export const fromCents = (v: number | null) => (v === null ? null : v / 100);

/**
 * One rule for every provider: the midpoint when both sides are quoted within 10 cents,
 * otherwise the last trade, otherwise unavailable.
 */
export function probabilityOf(bid: number | null, ask: number | null, last: number | null): number | null {
  if (bid !== null && ask !== null && ask >= bid && ask - bid <= 0.1) return (bid + ask) / 2;
  if (bid === null && ask !== null && ask <= 0.02) return ask / 2;
  if (ask === null && bid !== null && bid >= 0.98) return (1 + bid) / 2;
  return last;
}
export function sides(bid: number | null, ask: number | null) {
  return { yesBid: bid, yesAsk: ask, noBid: flip(ask), noAsk: flip(bid) };
}

const RULES: [Category, RegExp][] = [
  ["AI", /\b(ai|artificial[- ]intelligence|openai|anthropic|claude|gpt|gemini|grok|llm|agi|deepseek)\b/i],
  ["Space", /\b(space|spacex|nasa|starship|artemis|mars|moon|lunar|asteroid)\b/i],
  ["Crypto", /\b(crypto|bitcoin|btc|ethereum|eth|solana|sol|xrp|dogecoin|doge|memecoins?|stablecoins?|airdrops?|token|defi|satoshi|hyperliquid|microstrategy)\b/i],
  ["Economics", /\b(econom\w*|fed|fomc|interest rates?|inflation|cpi|gdp|recession|unemployment|jobs|tariffs?|ecb|central bank|macro)\b/i],
  ["Finance", /\b(finance|business|stocks?|ipos?|earnings|s&p|nasdaq|dow|gold|oil|commodit\w+|forex|dollar index|acquisitions?|market cap|companies)\b/i],
  ["Sports", /\b(sports?|nba|nfl|nhl|mlb|ncaa\w*|soccer|football|epl|uefa|fifa|la liga|serie a|bundesliga|ligue 1|tennis|golf|f1|formula 1|ufc|boxing|cricket|super bowl|champions league|world cup|championship|wnba|esports|afcon)\b/i],
  ["Entertainment", /\b(entertainment|culture|pop[- ]culture|movies?|film|oscars?|grammys?|emmys?|music|album|tv|celebrit\w+|gta|video games?|awards?|box office)\b/i],
  ["Technology", /\b(tech\w*|science|apple|google|tesla|microsoft|nvidia|robots?|quantum|big tech)\b/i],
  ["World", /\b(geopolitics|world|war|ukraine|russia|china|taiwan|iran|israel|middle east|venezuela|cuba|nato|ceasefire|military)\b/i],
  ["Politics", /\b(politics|elections?|president\w*|senate|congress|parliament|prime minister|governor|trump|supreme court|cabinet|impeach\w*)\b/i],
];
/** The provider's own tags are checked before the title. */
export function categorize(tags: string[], title: string): Category {
  for (const text of [tags.join(" , ").replace(/-/g, " "), title]) for (const [c, re] of RULES) if (re.test(text)) return c;
  return "Other";
}
export const byVolume = (a: Market, b: Market) => (b.volume24h ?? -1) - (a.volume24h ?? -1);
