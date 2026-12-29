import { num, obj, str } from "./http.ts";
import { eligibility } from "./eligibility.ts";
import { isAddress } from "./guard.ts";
import { jupHeaders } from "./providers/jupiter.ts";
/**
 * Builds an unsigned Jupiter order. Switched off, and it has never been run against the live service.
 * Do not set TRADING_ENABLED until every item in docs/TRADING.md is done.
 */
export const tradingEnabled = () => process.env.TRADING_ENABLED === "true" && !!process.env.JUPITER_API_KEY;
export const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export interface OrderInput { wallet: string; marketId: string; side: "yes" | "no"; usd: number }
export function checkOrder(body: unknown, country: string | null): { ok: true; order: OrderInput } | { ok: false; status: number; error: string } {
  if (!tradingEnabled()) return { ok: false, status: 403, error: "Trading through this site is switched off." };
  // An unknown location is treated as not allowed.
  if (eligibility(country, null).jupiter !== true) return { ok: false, status: 403, error: "Jupiter does not accept new trades from your location." };
  const b = obj(body), wallet = str(b.wallet), marketId = str(b.marketId), usd = num(b.usd);
  if (!isAddress(wallet) || !marketId || !/^POLY-\d{1,12}$/.test(marketId) || (b.side !== "yes" && b.side !== "no")) return { ok: false, status: 400, error: "The order is incomplete." };
  if (usd === null || usd < 5 || usd > 500) return { ok: false, status: 400, error: "Enter an amount from $5 to $500." };
  return { ok: true, order: { wallet, marketId, side: b.side, usd } };
}
export async function buildOrder(o: OrderInput) {
  const res = await fetch("https://api.jup.ag/prediction/v1/orders", { method: "POST", cache: "no-store", signal: AbortSignal.timeout(12000), headers: { "content-type": "application/json", ...jupHeaders() }, body: JSON.stringify({ ownerPubkey: o.wallet, marketId: o.marketId, isYes: o.side === "yes", isBuy: true, depositAmount: String(Math.round(o.usd * 1e6)), depositMint: USDC }) });
  const j = obj(await res.json().catch(() => ({}))), transaction = str(j.transaction);
  if (!res.ok || !transaction) throw new Error(`jupiter order ${res.status}`);
  return { transaction, order: obj(j.order), expires: obj(j.txMeta) };
}
