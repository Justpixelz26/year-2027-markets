import assert from "node:assert/strict";
import { test } from "node:test";
import { getJson } from "../lib/http.ts";
import { polymarket } from "../lib/providers/polymarket.ts";
const real = globalThis.fetch;
test("a saved answer expires instead of being served as new", async () => {
  let n = 0; globalThis.fetch = (async () => Response.json({ n: ++n })) as typeof fetch;
  const url = "https://example.test/a"; assert.deepEqual(await getJson(url, { ttl: 0.05 }), { n: 1 }); assert.deepEqual(await getJson(url, { ttl: 0.05 }), { n: 1 });
  await new Promise((r) => setTimeout(r, 70)); assert.deepEqual(await getJson(url, { ttl: 0.05 }), { n: 2 }); globalThis.fetch = real;
});
test("retries a busy provider, gives up on a missing page", async () => {
  let n = 0; globalThis.fetch = (async () => (++n < 3 ? new Response("", { status: 503 }) : Response.json({ ok: 1 }))) as typeof fetch; assert.deepEqual(await getJson("https://example.test/b", { ttl: 0 }), { ok: 1 });
  n = 0; globalThis.fetch = (async () => (n++, new Response("", { status: 404 }))) as typeof fetch; await assert.rejects(getJson("https://example.test/c")); assert.equal(n, 1); globalThis.fetch = real;
});
test("a settled market still gives the watchlist its result", async () => {
  const m = (id: string, closed: boolean) => ({ id, question: "Q" + id, outcomes: '["Yes","No"]', closed, outcomePrices: closed ? '["1","0"]' : '["0.4","0.6"]', bestBid: 0.4, bestAsk: 0.41, events: [{ id: "9", title: "E", slug: "e" }] });
  globalThis.fetch = (async (u: string) => Response.json(new URL(u).searchParams.get("closed") === "true" ? [m("2", true)] : [m("1", false)])) as unknown as typeof fetch;
  const q = await polymarket.quotes(["1", "2"]); globalThis.fetch = real; assert.deepEqual(q.map((x) => [x.externalId, x.status, x.result]), [["1", "open", null], ["2", "resolved", "Yes"]]);
});
