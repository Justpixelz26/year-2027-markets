import assert from "node:assert/strict";
import { test } from "node:test";
import { checkOrder } from "../lib/trading.ts";
import { eligibility } from "../lib/eligibility.ts";
import { limited, isAddress } from "../lib/guard.ts";
const good = { wallet: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", marketId: "POLY-9", side: "yes", usd: 25 };
test("trading stays off by default", () => { const r = checkOrder(good, "CH"); assert.equal(r.ok, false); if (!r.ok) assert.equal(r.status, 403); });
test("when on, location and amounts are enforced", () => {
  process.env.TRADING_ENABLED = "true"; process.env.JUPITER_API_KEY = "test";
  assert.equal(checkOrder(good, "CH").ok, true);
  for (const c of ["US", "KR", "AU", null]) assert.equal(checkOrder(good, c).ok, false, String(c));
  for (const x of [{ usd: 1 }, { usd: 1e6 }, { usd: "x" }, { side: "maybe" }, { marketId: "KALSHI-1" }, { wallet: "0xabc" }]) assert.equal(checkOrder({ ...good, ...x }, "CH").ok, false, JSON.stringify(x));
  delete process.env.TRADING_ENABLED; delete process.env.JUPITER_API_KEY;
});
test("eligibility", () => { assert.deepEqual(eligibility("US", "WA"), { country: "US", polymarket: false, jupiter: false }); assert.equal(eligibility("CA", "ON").polymarket, false); assert.equal(eligibility("CA", "MB").polymarket, true); assert.equal(eligibility(null, null).polymarket, null); });
test("rate limit and address check", () => { const r = new Request("http://x", { headers: { "x-real-ip": "1.1.1.1" } }); assert.equal(limited(r, "t", 2), false); assert.equal(limited(r, "t", 2), false); assert.equal(limited(r, "t", 2), true); assert.equal(isAddress("../../x"), false); });
