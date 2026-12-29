"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { cents, providerName, usd, usePoll } from "@/lib/client";
import { estimateBuy, noBook } from "@/lib/orders";
import type { Route } from "@/lib/providers/jupiter";
import type { Book, MarketDetail } from "@/lib/types";
import { outcome } from "./bits";
import { useWallet } from "./wallet";
const d2 = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
type Stage = { s: "idle" } | { s: "busy"; text: string } | { s: "sent"; signature: string | null } | { s: "error"; text: string };
export function Ticket({ m, book, jupiter }: { m: MarketDetail; book: Book | null; jupiter: Route | null }) {
  const [side, setSide] = useState<"yes" | "no">("yes"), [text, setText] = useState("100"), amount = Number(text), [y, n] = outcome(m), name = side === "yes" ? y : n;
  useEffect(() => { if (new URLSearchParams(location.search).get("side") === "no") setSide("no"); }, []);
  const { data: region } = usePoll<{ country: string | null; polymarket: boolean | null; jupiter: boolean | null }>("/api/region", 0), { data: status } = usePoll<{ trading: boolean }>("/api/status", 0);
  const e = useMemo(() => book && estimateBuy(side === "yes" ? book.asks : noBook(book).asks, amount, m.feeRate, m.feeExponent), [book, side, amount, m.feeRate, m.feeExponent]);
  if (m.status !== "open") return <aside className="panel"><h2>Trading is closed</h2><p className="muted" style={{ marginTop: ".6rem" }}>This market no longer accepts orders.</p><a className="btn" style={{ marginTop: "1rem", width: "100%" }} href={m.sourceUrl} target="_blank" rel="noreferrer">View on {providerName(m.provider)}</a></aside>;
  const blocked = region?.polymarket === false, both = blocked && region?.jupiter === false;
  return <aside className="panel" id="ticket" aria-label="Order estimate"><h2>What would it cost?</h2>
    <div className="seg" style={{ marginTop: "1rem" }}><button className="y" aria-pressed={side === "yes"} onClick={() => setSide("yes")}>{y} {cents(book?.asks[0]?.price ?? m.yesAsk)}</button><button className="n" aria-pressed={side === "no"} onClick={() => setSide("no")}>{n} {cents(book?.bids[0] ? 1 - book.bids[0].price : m.noAsk)}</button></div>
    <label className="small" htmlFor="amt" style={{ display: "block", margin: "1rem 0 .3rem", fontWeight: 600 }}>Amount in dollars</label><input id="amt" className="field" style={{ width: "100%", fontSize: "1.125rem" }} inputMode="decimal" value={text} onChange={(x) => setText(x.target.value.replace(/[^\d.]/g, "").slice(0, 9))} />
    {e ? <><dl className="dl" style={{ marginTop: "1.1rem" }}><dt>Average price</dt><dd>{cents(e.average)}</dd><dt>Shares</dt><dd>{e.shares.toLocaleString("en-US", { maximumFractionDigits: 1 })}</dd><dt>Fee</dt><dd>{e.fee === null ? "Not available" : d2(e.fee)}</dd><dt>If {name} wins you get</dt><dd>{d2(e.payout)}</dd><dt>Most you can lose</dt><dd>{e.maxLoss === null ? "Amount plus fee" : d2(e.maxLoss)}</dd></dl>{!e.filled && <p className="note warn small" style={{ marginTop: ".9rem" }}>Only {d2(e.spent)} can be filled from the orders showing now.</p>}{m.minOrderShares !== null && e.shares < m.minOrderShares && <p className="note warn small" style={{ marginTop: ".9rem" }}>The minimum order is {m.minOrderShares} shares.</p>}</> : <p className="muted" style={{ marginTop: "1rem" }}>{amount > 0 ? "No one is selling this side right now." : "Enter an amount above zero."}</p>}
    {status?.trading && jupiter && region?.jupiter && e ? <Sign marketId={jupiter.marketId} side={side} usd={amount} name={name} quote={side === "yes" ? jupiter.buyYes : jupiter.buyNo} /> : <>
      <a className="btn main" style={{ marginTop: "1.1rem", width: "100%" }} href={m.sourceUrl} target="_blank" rel="noreferrer">{blocked ? "View" : "Trade"} on {providerName(m.provider)}</a>
      <p className="muted small" style={{ marginTop: ".8rem" }}>{both ? "Polymarket and Jupiter don't accept new trades from your location." : blocked ? "Polymarket doesn't accept new trades from your location." : "You trade on the provider's own site. Check that you are allowed to use it where you live."} This is an estimate from the live order book, not a quote. <Link href="/docs#trading">How trading works</Link></p></>}
  </aside>;
}
/** Only reachable when the server says trading is on. See docs/TRADING.md. */
function Sign({ marketId, side, usd: amount, name, quote }: { marketId: string; side: "yes" | "no"; usd: number; name: string; quote: number | null }) {
  const w = useWallet(), [st, set] = useState<Stage>({ s: "idle" }), [review, setReview] = useState(false);
  if (!w.address) return <button className="btn main" style={{ marginTop: "1.1rem", width: "100%" }} onClick={w.open}>Connect to trade</button>;
  async function go() {
    try {
      set({ s: "busy", text: "Preparing the order" });
      const r = await fetch("/api/trade", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallet: w.address, marketId, side, usd: amount }) }), j = await r.json(); if (!r.ok) throw new Error(j.error);
      set({ s: "busy", text: `Approve it in ${w.wallet!.name}` });
      const f = w.wallet!.features["solana:signAndSendTransaction"] as { signAndSendTransaction(i: object): Promise<{ signature: Uint8Array }[]> } | undefined; if (!f) throw new Error("This wallet can't send this kind of transaction.");
      const [{ signature }] = await f.signAndSendTransaction({ account: w.account, chain: "solana:mainnet", transaction: Uint8Array.from(atob(j.transaction), (c) => c.charCodeAt(0)) });
      set({ s: "sent", signature: b58(signature) });
    } catch (e) { set({ s: "error", text: (e as Error).message || "The order was not sent." }); }
  }
  if (st.s === "sent") return <div className="note" style={{ marginTop: "1rem" }}><strong>Order sent.</strong> Jupiter fills it separately, so check your portfolio for the result. {st.signature && <a href={`https://solscan.io/tx/${st.signature}`} target="_blank" rel="noreferrer">View the transaction</a>}</div>;
  return <div style={{ marginTop: "1.1rem" }}>{review ? <><p className="note small">You are buying <strong>{name}</strong> through Jupiter with <strong>{usd(amount, 2)} USDC</strong>. Jupiter's price is {cents(quote)}. Its fee is added when the order fills, and your wallet shows the final transaction.</p><button className="btn main" style={{ width: "100%", marginTop: ".75rem" }} disabled={st.s === "busy"} onClick={go}>{st.s === "busy" ? st.text : "Sign order"}</button></> : <button className="btn main" style={{ width: "100%" }} disabled={amount < 5} onClick={() => setReview(true)}>{amount < 5 ? "Minimum order is $5" : "Review order"}</button>}{st.s === "error" && <p className="note warn small" role="alert" style={{ marginTop: ".75rem" }}>{st.text}</p>}</div>;
}
const A = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const b58 = (b: Uint8Array) => { let n = 0n, o = ""; for (const x of b) n = n * 256n + BigInt(x); while (n) { o = A[Number(n % 58n)] + o; n /= 58n; } for (const x of b) { if (x) break; o = "1" + o; } return o; };
