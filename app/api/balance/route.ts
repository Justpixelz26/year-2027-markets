import { arr, num, obj } from "@/lib/http";
import { isAddress, json, limited, tooMany } from "@/lib/guard";
const RPC = process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com", USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const call = async (method: string, params: unknown[]) => { const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(8000), cache: "no-store" }); if (!r.ok) throw new Error(`rpc ${r.status}`); const j = obj(await r.json()); if (j.error) throw new Error("rpc error"); return obj(j.result); };
export async function GET(req: Request) {
  if (limited(req, "balance", 20)) return tooMany();
  const w = new URL(req.url).searchParams.get("wallet"); if (!isAddress(w)) return json({ error: "That is not a Solana address." }, "no-store", 400);
  const [sol, usdc] = await Promise.allSettled([call("getBalance", [w]), call("getTokenAccountsByOwner", [w, { mint: USDC }, { encoding: "jsonParsed" }])]);
  const lamports = sol.status === "fulfilled" ? num(sol.value.value) : null;
  return json({ sol: lamports === null ? null : lamports / 1e9, usdc: usdc.status === "fulfilled" ? arr(usdc.value.value).reduce<number>((s, a) => s + (num(obj(obj(obj(obj(obj(obj(a).account).data).parsed).info).tokenAmount).uiAmount) ?? 0), 0) : null }, "private, no-store");
}
