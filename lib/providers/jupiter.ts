import { arr, getJson, num, obj, str } from "../http.ts";
import { fromMicro } from "../normalize.ts";
/**
 * Jupiter lists Polymarket contracts under "POLY-<Polymarket id>". That is the same contract through another door,
 * so its volume and liquidity are never added to Polymarket's.
 */
const BASE = process.env.JUPITER_PREDICTION_URL ?? "https://api.jup.ag/prediction/v1";
export const jupHeaders = (): Record<string, string> => (process.env.JUPITER_API_KEY ? { "x-api-key": process.env.JUPITER_API_KEY } : {});
const unit = (v: unknown) => { const n = fromMicro(num(v)); return n !== null && n > 0 && n < 1 ? n : null; };
export interface Route { marketId: string; buyYes: number | null; buyNo: number | null; sellYes: number | null; sellNo: number | null; status: string; at: string }

export function parseRoute(v: unknown, polymarketId: string): Route | null {
  const m = obj(obj(v).data ?? v), p = obj(m.pricing), id = str(m.marketId);
  if (id !== `POLY-${polymarketId}`) return null;
  return { marketId: id, buyYes: unit(p.buyYesPriceUsd), buyNo: unit(p.buyNoPriceUsd), sellYes: unit(p.sellYesPriceUsd), sellNo: unit(p.sellNoPriceUsd), status: str(m.status) ?? "unknown", at: new Date().toISOString() };
}
export async function jupiterRoute(polymarketId: string): Promise<Route | null> {
  if (!/^\d{1,12}$/.test(polymarketId)) return null;
  return parseRoute(await getJson(`${BASE}/markets/POLY-${polymarketId}`, { ttl: 45, tries: 2, timeout: 7000, headers: jupHeaders() }), polymarketId);
}
export interface Position { id: string; marketId: string; title: string; side: "Yes" | "No"; contracts: string | null; cost: number | null; averagePrice: number | null; value: number | null; pnl: number | null; realized: number | null; payout: number | null; claimable: boolean; claimed: boolean; openedAt: string | null }
export interface HistoryItem { id: string; type: string; title: string; side: "Yes" | "No" | null; amount: number | null; fee: number | null; at: string | null; signature: string | null }
const title = (x: Record<string, unknown>) => [str(obj(x.eventMetadata).title), str(obj(x.marketMetadata).title)].filter((s, i, a) => s && a.indexOf(s) === i).join(": ") || str(x.marketId) || "Unknown market";
const when = (v: unknown) => { const n = num(v); return n ? new Date(n * 1000).toISOString() : null; };
export function parsePosition(v: unknown): Position | null {
  const x = obj(v), id = str(x.pubkey); if (!id) return null; const usd = (k: string) => fromMicro(num(x[k]));
  return { id, marketId: str(x.marketId) ?? "", title: title(x), side: x.isYes === true ? "Yes" : "No", contracts: str(x.contractsDecimal), cost: usd("totalCostUsd"), averagePrice: usd("avgPriceUsd"), value: usd("valueUsd"), pnl: usd("pnlUsdAfterFees") ?? usd("pnlUsd"), realized: usd("realizedPnlUsd"), payout: usd("payoutUsd"), claimable: x.claimable === true, claimed: x.claimed === true, openedAt: when(x.openedAt) };
}
export async function jupiterPortfolio(owner: string) {
  const q = `ownerPubkey=${owner}&start=0&end=100`;
  const positions = obj(await getJson(`${BASE}/positions?${q}`, { ttl: 20, headers: jupHeaders() }));
  if (!process.env.JUPITER_API_KEY) await new Promise((r) => setTimeout(r, 2100)); // keyless limit is one request every two seconds
  const history = await getJson(`${BASE}/history?${q}`, { ttl: 20, headers: jupHeaders() }).then(obj).catch(() => null);
  return {
    positions: arr(positions.data ?? positions.positions).map(parsePosition).filter((p): p is Position => !!p),
    // Opening and closing an order account moves no money, so only fills, payouts and results are listed.
    history: history && arr(history.data ?? history.history).map(obj).filter((x) => !/^order_(created|closed)$/.test(str(x.eventType) ?? "")).map((x): HistoryItem => ({ id: String(x.id ?? x.signature), type: (str(x.eventType) ?? "activity").replace(/_/g, " "), title: title(x), side: x.isYes === true ? "Yes" : x.isYes === false ? "No" : null, amount: fromMicro(num(x.payoutAmountUsd)) || fromMicro(num(x.netProceedsUsd)) || fromMicro(num(x.totalCostUsd)), fee: fromMicro(num(x.feeUsd)), at: when(x.timestamp), signature: str(x.signature) })),
  };
}
