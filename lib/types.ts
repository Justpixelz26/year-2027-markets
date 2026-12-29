export type ProviderId = "polymarket" | "limitless" | "kalshi";
export type Category = "Crypto" | "AI" | "Technology" | "Economics" | "Finance" | "Sports" | "Space" | "Entertainment" | "Politics" | "World" | "Other";
export type Status = "open" | "paused" | "resolved";

/** Prices are dollars per share, 0 to 1. Money is US dollars. null always means "not available", never zero. */
export interface Market {
  id: string;            // "polymarket:679018"
  provider: ProviderId;
  externalId: string;
  eventId: string;
  eventTitle: string;
  question: string;
  label: string | null;  // outcome name inside a multi-outcome event
  category: Category;
  outcomes: [string, string];
  yesBid: number | null; yesAsk: number | null;
  noBid: number | null; noAsk: number | null;
  last: number | null;
  probability: number | null;
  change24h: number | null;
  volume: number | null; volume24h: number | null;
  liquidity: number | null; openInterest: number | null;
  opensAt: string | null;
  tradingDeadline: string | null;
  /** Day of the event itself, only when the provider states one. */
  eventDate: string | null;
  /** Providers in use today do not publish one, so this stays null. */
  resolutionDate: string | null;
  status: Status;
  result: string | null;
  resolvedAt: string | null;
  sourceUrl: string;
  image: string | null;
  updatedAt: string;
}
export interface MarketDetail extends Market {
  description: string | null;
  resolutionSource: string | null;
  tokenYes: string | null; tokenNo: string | null;
  feeRate: number | null; feeExponent: number | null;
  minOrderShares: number | null;
}
export interface EventGroup {
  id: string; provider: ProviderId; title: string; category: Category; image: string | null;
  volume: number | null; volume24h: number | null; liquidity: number | null;
  sourceUrl: string; markets: Market[];
}
export interface Level { price: number; size: number }
export interface Book { bids: Level[]; asks: Level[]; at: string }          // YES side, best first
export interface Point { t: number; p: number }                             // unix seconds, 0..1
/** The compact form sent to browsers. Everything left out can be worked out or fetched when a market is opened. */
export type Lite = Pick<Market, "id" | "question" | "label" | "outcomes" | "yesBid" | "yesAsk" | "probability" | "change24h" | "volume24h" | "tradingDeadline" | "status" | "result" | "resolvedAt">;
export interface EventLite { id: string; provider: ProviderId; title: string; category: Category; image: string | null; volume: number | null; volume24h: number | null; liquidity: number | null; sourceUrl: string; count: number; names: string; days: Record<string, number>; markets: Lite[] }
export interface ResolvedLite { market: Lite; title: string; category: Category; image: string | null }
export interface Index { generatedAt: string | null; total: number; events: EventLite[]; resolved: ResolvedLite[]; providers: Snapshot["providers"]; excluded: Record<string, number> }
export interface Snapshot {
  generatedAt: string | null;
  events: EventGroup[];
  resolved: Market[];
  excluded: Record<string, number>;
  providers: { id: ProviderId; ok: boolean; error?: string; markets: number }[];
}
export interface ProviderAdapter {
  id: ProviderId; name: string; enabled: boolean;
  discover(): Promise<{ markets: Market[]; resolved: Market[]; excluded: Record<string, number>; groups: Map<string, Partial<EventGroup>> }>;
  detail(externalId: string, ttl?: number): Promise<MarketDetail | null>;
  book(m: MarketDetail, ttl?: number): Promise<Book | null>;
  history(m: MarketDetail): Promise<Point[] | null>;
  /** Every contract of one event that belongs to 2027. */
  event?(externalId: string): Promise<Market[] | null>;
  quotes(externalIds: string[]): Promise<Market[]>;
}
