import type { ProviderAdapter } from "../types.ts";
import { limitless } from "./limitless.ts";
import { polymarket } from "./polymarket.ts";
/** Add a provider by writing one adapter and listing it here. */
export const adapters: ProviderAdapter[] = [polymarket, limitless];
export const active = () => adapters.filter((a) => a.enabled);
export function adapterFor(id: string): { adapter: ProviderAdapter; externalId: string } | null {
  const i = id.indexOf(":"); if (i < 1) return null;
  const adapter = active().find((a) => a.id === id.slice(0, i));
  return adapter ? { adapter, externalId: id.slice(i + 1) } : null;
}
export type Access = "live" | "waiting" | "blocked" | "planned";
export const access: { name: string; state: Access; role: string; note: string; url: string }[] = [
  { name: "Polymarket", state: "live", role: "Markets, prices, order books, history and results", note: "Public market data API, no key needed.", url: "https://docs.polymarket.com" },
  { name: "Jupiter Prediction", state: "live", role: "Second route to the same Polymarket contracts, and Solana positions", note: "Prices and positions are read-only here. Trading through this site is switched off.", url: "https://developers.jup.ag/docs/prediction" },
  { name: "Limitless", state: "waiting", role: "Second independent exchange", note: "The connection is built and switched off. Limitless requires written permission before its content is shown elsewhere.", url: "https://docs.limitless.exchange" },
  { name: "Kalshi", state: "blocked", role: "US-regulated exchange", note: "Kalshi's developer agreement limits its API to a member's own trading and bars sharing the data without written authorization.", url: "https://docs.kalshi.com" },
];
