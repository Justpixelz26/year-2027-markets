import assert from "node:assert/strict";
import { test } from "node:test";
import { outcomeTitle, pickCrypto, series, topicOf } from "../lib/topic.ts";
import { about2027 } from "../lib/year.ts";
import type { EventLite } from "../lib/types.ts";
const c = (question: string, deadline: string, opensAt = "2026-12-28T00:00:00Z") => about2027({ question, eventTitle: "", deadline, opensAt, crypto: true }).keep;
test("crypto keeps dated price markets that sit fully in 2027", () => {
  assert.equal(c("Will the price of Bitcoin be above $48,000 on January 1?", "2027-01-01T17:00:00Z"), true);
  assert.equal(c("Will Bitcoin have 3 green days the week of January 11?", "2027-01-18T00:00:00Z"), true);
  assert.equal(c("What price will Bitcoin hit December 20-26?", "2027-12-27T05:00:00Z"), true, "December 2027");
});
test("crypto still drops 2026 questions and minute rounds", () => {
  assert.equal(c("What price will Bitcoin hit December 28-January 3?", "2027-01-04T05:00:00Z"), false);
  assert.equal(c("Will Bitcoin have 3 green days the week of December 28?", "2027-01-04T05:00:00Z"), false);
  assert.equal(c("Will Kraken's valuation hit (HIGH) $20B by December 31?", "2027-01-05T04:59:00Z"), false);
  assert.equal(c("Will Kraken's valuation hit $20B by December 31, 2027?", "2028-01-01T04:59:00Z"), true);
  assert.equal(c("Bitcoin Up or Down", "2027-01-03T05:00:00Z"), false);
});
test("coins", () => {
  for (const [t, want] of [["Will Satoshi move any Bitcoin by...?", "Bitcoin"], ["Ethereal FDV above ___ one day after launch?", "Token launches"], ["Ethereum above ___ on January 4?", "Ethereum"], ["When will Solana hit $150?", "Solana"], ["XRP price on January 3?", "XRP"], ["Kraken IPO by ___ ?", "More crypto"]]) assert.equal(topicOf(t), want);
  assert.equal(series("Bitcoin above ___ on January 3?"), series("Bitcoin above ___ on January 4?"));
  assert.notEqual(series("When will Bitcoin hit $100k?"), series("When will Ethereum hit $4k?"));
});
test("front page picks have no repeats and no other subjects", () => {
  const e = (title: string, category = "Crypto") => ({ title, category, image: "x", volume24h: 5, markets: [{ probability: .5 }] }) as unknown as EventLite;
  assert.deepEqual(pickCrypto([e("Bitcoin above ___ on January 3?"), e("Bitcoin above ___ on January 4?"), e("NBA champion", "Sports"), e("When will Solana hit $150?")], 9).map((x) => x.title), ["Bitcoin above ___ on January 3?", "When will Solana hit $150?"]);
});
test("outcome titles fill the blank", () => {
  assert.equal(outcomeTitle("Bitcoin above ___ on January 1?", "48,000"), "Bitcoin above 48,000 on January 1?");
  assert.equal(outcomeTitle("Will Base launch a token by ___ ?", "June 30, 2027"), "Will Base launch a token by June 30, 2027?");
  assert.equal(outcomeTitle("Will Satoshi move any Bitcoin by...?", "June 30, 2027"), "Will Satoshi move any Bitcoin by June 30, 2027?");
  assert.equal(outcomeTitle("Solana price on January 3?", "50-60"), "Solana price on January 3: 50-60");
  assert.equal(outcomeTitle("Kraken IPO?", null), "Kraken IPO?");
});
