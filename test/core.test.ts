import assert from "node:assert/strict";
import { test } from "node:test";
import { about2027, deadlineDay } from "../lib/year.ts";
import { categorize, fromCents, fromMicro, probabilityOf, sides } from "../lib/normalize.ts";
import { compareTerms, terms } from "../lib/match.ts";
import { estimateBuy, noBook } from "../lib/orders.ts";
import { normalize as poly } from "../lib/providers/polymarket.ts";
import { normalize as lim } from "../lib/providers/limitless.ts";
import { parsePosition, parseRoute } from "../lib/providers/jupiter.ts";
const c = (question: string, deadline: string | null, x = {}) => about2027({ question, eventTitle: "", deadline, ...x });

test("keeps real 2027 questions, including late December 31 New York time", () => {
  assert.equal(c("Will David Lisnard win the 2027 French presidential election?", "2027-04-19T03:59:00Z").keep, true);
  assert.equal(c("Will the Fed increase interest rates by 25 bps after the January 2027 meeting?", "2027-01-28T04:59:00Z").keep, true);
  assert.equal(c("Will China do X by December 31, 2027?", "2028-01-01T04:59:00Z").keep, true);
  assert.equal(c("Will Trump veto the chip export bill?", "2027-04-01T03:59:00Z").keep, true, "no year in the title");
  assert.equal(c("Will Arsenal win the 2026-27 English Premier League?", "2027-05-30T23:59:00Z").keep, true, "season");
});
test("rejects titles that only mention 2027", () => {
  assert.equal(c("Will China unban Bitcoin by 2027?", "2027-01-01T04:59:00Z").keep, false);
  assert.equal(c("US national Bitcoin reserve before 2027?", "2027-01-01T05:00:00Z").keep, false, "exact midnight");
  assert.equal(c("US national Bitcoin reserve before 2027?", "2027-01-01T12:00:00Z").keep, false);
  assert.equal(c("Will Avengers: Doomsday be the top grossing movie of 2026?", "2027-01-08T04:59:00Z").keep, false);
  assert.equal(c("Will Bitcoin replace SHA-256 before 2031?", "2031-01-01T04:59:00Z").keep, false);
  assert.equal(c("ETH Up or Down", "2027-01-03T05:00:00Z").keep, false);
  assert.equal(c("Something", null).keep, false);
  assert.equal(c("Elon Musk # tweets December 29 - January 5, 2027?", "2027-01-05T17:00:00Z").keep, false, "weekly round");
  assert.equal(c("What price will Bitcoin hit December 28-January 3?", "2027-01-04T05:00:00Z").keep, false);
  assert.equal(c("Will the Fed cut on January 27, 2027?", "2027-01-28T04:59:00Z").keep, true);
});
test("deadline day", () => { assert.equal(deadlineDay("2028-01-01T04:59:00Z"), "2027-12-31"); assert.equal(deadlineDay("2027-01-01T05:00:00Z"), "2026-12-31"); });
test("prices normalize across units and sides", () => {
  assert.equal(fromMicro(850000), 0.85); assert.equal(fromCents(38), 0.38); assert.equal(fromMicro(null), null);
  assert.deepEqual(sides(0.28, 0.281), { yesBid: 0.28, yesAsk: 0.281, noBid: 0.719, noAsk: 0.72 });
  assert.deepEqual(sides(null, null), { yesBid: null, yesAsk: null, noBid: null, noAsk: null });
  assert.equal(probabilityOf(0.2, 0.9, null), null, "a wide, empty market has no odds"); assert.equal(probabilityOf(0.2, 0.9, 0.4), 0.4);
});
test("missing numbers stay unavailable", () => {
  const m = poly({ id: "1", question: "Q?", outcomes: '["Yes","No"]', endDate: "2027-04-01T03:59:00Z" }, { id: "2", title: "E", slug: "e" })!;
  for (const k of ["volume", "volume24h", "liquidity", "yesBid", "yesAsk", "last", "probability", "feeRate", "openInterest", "resolutionDate"] as const) assert.equal(m[k], null, k);
  assert.equal(poly({ id: "1", question: "Q?", outcomes: '["A","B","C"]' }, {}), null); assert.equal(poly({ id: "../x", question: "Q?", outcomes: ["Yes", "No"] }, {}), null);
});
test("reversed outcomes are turned around", () => {
  const m = poly({ id: "1", question: "Q?", outcomes: '["No","Yes"]', bestBid: 0.7, bestAsk: 0.72, clobTokenIds: '["n","y"]' }, {})!;
  assert.deepEqual([m.yesBid, m.yesAsk, m.tokenYes, m.outcomes[0]], [0.28, 0.3, "y", "Yes"]);
});
test("resolved result", () => { const m = poly({ id: "1", question: "Q?", outcomes: '["Yes","No"]', outcomePrices: '["0","1"]', closed: true, closedTime: "2027-01-05 12:00:00+00" }, {})!; assert.deepEqual([m.result, m.status, m.probability, m.resolvedAt], ["No", "resolved", 0, "2027-01-05T12:00:00.000Z"]); });
test("Limitless placeholder prices are not odds", () => {
  const raw = { slug: "a", title: "↑ 62,000", prices: [0.5, 0.5], volumeFormatted: "0.000000", status: "FUNDED", tradePrices: { buy: { market: [0.999, 0.999] }, sell: { market: [0.001, 0.001] } } };
  const m = lim(raw, null)!; assert.deepEqual([m.probability, m.yesBid, m.yesAsk, m.volume], [null, null, null, 0]);
});
test("Jupiter route must be the same contract", () => {
  const r = { marketId: "POLY-9", status: "open", pricing: { buyYesPriceUsd: 38000, sellYesPriceUsd: 37000, buyNoPriceUsd: 963000 } };
  assert.equal(parseRoute(r, "9")!.buyYes, 0.038); assert.equal(parseRoute(r, "10"), null); assert.equal(parseRoute(r, "9")!.sellNo, null);
  const p = parsePosition({ pubkey: "x", isYes: true, totalCostUsd: "25000000", valueUsd: null })!; assert.deepEqual([p.cost, p.value], [25, null]);
});
test("order estimate walks the book and keeps unknown fees unknown", () => {
  const asks = [{ price: 0.25, size: 100 }, { price: 0.3, size: 100 }];
  const e = estimateBuy(asks, 40, 0.04, 1)!; assert.ok(Math.abs(e.shares - 150) < 1e-9); assert.ok(e.filled); assert.ok(Math.abs(e.fee! - (100 * 0.04 * 0.1875 + 50 * 0.04 * 0.21)) < 1e-5);
  assert.equal(estimateBuy(asks, 500, null, null)!.filled, false); assert.equal(estimateBuy(asks, 10, null, null)!.maxLoss, null); assert.equal(estimateBuy([], 10, 0, 1), null);
  assert.equal(noBook({ bids: [{ price: 0.2, size: 1 }], asks, at: "" }).asks[0].price, 0.8);
});
test("touching a price is not the same as closing above it", () => {
  const touch = { provider: "a", question: "Will Bitcoin reach $150,000 in 2027?", rules: "Yes if any Binance 1-minute candle for BTC/USDT has a High of $150,000 or more, ET timezone.", deadline: "2028-01-01T04:59:00Z" };
  const close = { ...touch, provider: "b", question: "Will Bitcoin close above $150,000 on December 31, 2027?", rules: "Yes if the final Binance close price at 12:00 ET on December 31 is above $150,000." };
  assert.equal(terms(touch).threshold, 150000); const r = compareTerms(touch, close); assert.equal(r.equivalent, false); assert.ok(r.similar); assert.ok(r.differences.includes("Touch or close"));
  assert.equal(compareTerms(touch, { ...touch, provider: "b" }).equivalent, true);
  assert.equal(compareTerms(touch, { ...touch, rules: touch.rules.replace("Binance", "Pyth") }).equivalent, false);
  assert.equal(compareTerms(touch, { ...touch, rules: null }).equivalent, false, "unread rules never match");
  assert.equal(compareTerms(touch, { ...touch, deadline: "2027-07-01T03:59:00Z" }).equivalent, false);
});
test("categories", () => { assert.equal(categorize(["Crypto", "Bitcoin"], "x"), "Crypto"); assert.equal(categorize([], "NBA: 2027 Champion"), "Sports"); assert.equal(categorize(["Economy"], "Fed Decision in January?"), "Economics"); assert.equal(categorize([], "Zebra"), "Other"); });
