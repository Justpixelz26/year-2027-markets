"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cents, day, marketHref, pct, providerName, time, usd, usePoll, useSnapshot } from "@/lib/client";
import { useLiveBook } from "@/lib/live";
import { probabilityOf } from "@/lib/normalize";
import { depthUsd } from "@/lib/orders";
import type { Route } from "@/lib/providers/jupiter";
import type { Book, Lite, MarketDetail, Point } from "@/lib/types";
import { Loading, Move, outcome, Photo, Star, Trouble, Updated } from "./bits";
import { Chart } from "./chart";
import { Ticket } from "./ticket";
interface D { market: MarketDetail; book: Book | null; history: Point[] | null; jupiter: Route | null }
export function Detail({ id }: { id: string }) {
  const { data, error, reload } = usePoll<D>(`/api/market?id=${encodeURIComponent(id)}`, 60_000);
  if (!data) return error ? <><h1 style={{ marginBottom: "1.5rem" }}>Market not loaded</h1><Trouble text={error} retry={reload} /><p style={{ marginTop: "1.5rem" }}><Link href="/markets">Browse all markets</Link></p></> : <Loading />;
  return <View d={data} error={error} />;
}
function View({ d, error }: { d: D; error: string | null }) {
  const m = d.market, open = m.status === "open", { book, mode } = useLiveBook(m.id, m.provider === "polymarket" ? m.tokenYes : null, d.book, open), snap = useSnapshot().data, [all, setAll] = useState(false);
  const bid = book?.bids[0]?.price ?? null, ask = book?.asks[0]?.price ?? null, p = open && book ? probabilityOf(bid, ask, m.last) : m.probability, [y, n] = outcome(m);
  const group = snap?.events.find((e) => e.id === m.eventId), sib = usePoll<{ markets: Lite[] }>(group && group.count > 1 ? `/api/event?id=${encodeURIComponent(m.eventId)}` : null, 60_000).data, related = useMemo(() => (snap?.events ?? []).filter((e) => e.category === (group?.category ?? m.category) && e.id !== m.eventId).slice(0, 4), [snap, group, m.category, m.eventId]);
  const siblings = group && group.count > 1 ? (sib?.markets ?? group.markets).filter((x) => x.status !== "resolved").sort((a, b) => (b.probability ?? -1) - (a.probability ?? -1)) : null;
  return <><p className="small"><Link href="/markets">Markets</Link> / <Link href={`/markets?category=${group?.category ?? m.category}`}>{group?.category ?? m.category}</Link></p>
    <div className="detail" style={{ marginTop: "1.25rem" }}><div className="d1">
      <div className="q" style={{ alignItems: "flex-start" }}><Photo src={m.image} size={64} /><div style={{ flex: 1 }}><h1 style={{ fontSize: "clamp(1.5rem,2.7vw,2.1rem)" }}>{m.question}</h1></div><Star m={m} /></div>
      {error && <p className="note warn" style={{ marginTop: "1rem" }}>This page could not refresh. The numbers below may be out of date.</p>}
      {m.status === "resolved" ? <p className="note" style={{ marginTop: "1.25rem" }}><strong>Resolved: {m.result ?? "result not available"}.</strong> {m.resolvedAt && `Settled ${day(m.resolvedAt, true)}.`}</p> : m.status === "paused" && <p className="note warn" style={{ marginTop: "1.25rem" }}>{providerName(m.provider)} is not accepting orders on this market right now.</p>}
      <div className="bar" style={{ gap: "1rem", margin: "1.75rem 0 1rem" }}><span className="num" style={{ fontSize: "3.25rem", fontWeight: 600, letterSpacing: "-.055em", lineHeight: 1 }}>{pct(p)}</span><span className="muted">chance of {/^yes$/i.test(m.outcomes[0]) ? "yes" : m.outcomes[0]} <Move v={m.change24h} />{m.change24h !== null && " today"}<br />{open && (mode === "live" ? <span className="live small"><i />Live</span> : <Updated at={book?.at ?? m.updatedAt} staleAfter={3} />)}</span></div>
      {d.history ? <Chart points={d.history} live={open ? p : null} /> : <p className="note">{providerName(m.provider)} has no price history for this market.</p>}
      <div className="facts"><div className="small muted">24h volume<b>{usd(m.volume24h)}</b></div><div className="small muted">Total volume<b>{usd(m.volume)}</b></div><div className="small muted">Liquidity<b>{usd(m.liquidity)}</b></div><div className="small muted">Open interest<b>{usd(m.openInterest)}</b></div></div>
      </div><Ticket m={m} book={book} jupiter={d.jupiter} /><div className="d2">
      {siblings && <section className="sec"><h2>All outcomes</h2><table className="tbl" style={{ marginTop: ".75rem" }}><tbody>{(all ? siblings : siblings.slice(0, 6)).map((s) => <tr key={s.id}><td>{s.id === m.id ? <strong>{s.label ?? s.question}</strong> : <Link href={marketHref(s.id)}>{s.label ?? s.question}</Link>}</td><td><strong>{pct(s.probability)}</strong></td><td className="yes hide-s">{cents(s.yesAsk)}</td><td className="no hide-s">{cents(s.yesBid === null ? null : 1 - s.yesBid)}</td></tr>)}</tbody></table>{siblings.length > 6 && !all && <button className="btn" style={{ marginTop: "1rem" }} onClick={() => setAll(true)}>Show all {siblings.length}</button>}</section>}
      {open && <section className="sec"><h2>Order book</h2>{book && (book.bids.length || book.asks.length) ? <><p className="muted" style={{ margin: ".5rem 0 1rem" }}>Orders waiting for {y}. {depthUsd(book.asks, 0.02) !== null && `${usd(depthUsd(book.asks, 0.02))} is for sale within 2¢ of the best price.`}</p><BookView b={book} /></> : <p className="muted" style={{ marginTop: ".5rem" }}>No order book is available for this market.</p>}</section>}
      <section className="sec"><h2>Ways to trade this contract</h2><table className="tbl" style={{ marginTop: ".75rem" }}><thead><tr><th>Route</th><th>Buy {y}</th><th>Buy {n}</th></tr></thead><tbody><tr><td><a href={m.sourceUrl} target="_blank" rel="noreferrer">{providerName(m.provider)}</a></td><td className="yes">{cents(ask ?? m.yesAsk)}</td><td className="no">{cents(bid !== null ? 1 - bid : m.noAsk)}</td></tr>{m.provider === "polymarket" && <tr><td><a href="https://jup.ag/prediction" target="_blank" rel="noreferrer">Jupiter, on Solana</a></td>{d.jupiter ? <><td className="yes">{cents(d.jupiter.buyYes)}</td><td className="no">{cents(d.jupiter.buyNo)}</td></> : <td colSpan={2} className="muted">No price from Jupiter</td>}</tr>}</tbody></table><p className="muted small" style={{ marginTop: ".75rem" }}>Jupiter lists the same Polymarket contract, so its volume isn't added to the totals here. Prices are before fees.</p></section>
      <section className="sec"><h2>How it resolves</h2>{m.description ? <p className="rules" style={{ marginTop: ".75rem" }}>{m.description}</p> : <p className="muted">The provider did not publish rules for this market.</p>}{m.resolutionSource && <p style={{ marginTop: ".75rem" }}><a href={m.resolutionSource} target="_blank" rel="noreferrer nofollow">Resolution source</a></p>}</section>
      <section className="sec"><h2>Timeline</h2><dl className="dl" style={{ marginTop: ".75rem", maxWidth: 520 }}><dt>Opened</dt><dd>{time(m.opensAt)}</dd>{m.eventDate && <><dt>Event</dt><dd>{time(m.eventDate)}</dd></>}<dt>Trading closes</dt><dd>{time(m.tradingDeadline)}</dd><dt>Expected resolution</dt><dd>{m.resolvedAt ? time(m.resolvedAt) : "Not published by the provider"}</dd></dl></section>
      {!!related.length && <section className="sec"><h2>Related markets</h2><ul className="list">{related.map((e) => { const r = e.markets[0]; return <li key={e.id} className="bar" style={{ justifyContent: "space-between", padding: ".7rem 0", borderTop: "1px solid var(--line)", flexWrap: "nowrap" }}><div className="q"><Photo src={e.image} size={36} /><div><Link href={marketHref(r.id)}>{e.title}</Link></div></div><span className="tn">{r.label && <span className="muted small hide-s">{r.label} </span>}<strong>{pct(r.probability)}</strong></span></li>; })}</ul></section>}
    </div></div></>;
}
function BookView({ b }: { b: Book }) {
  const bids = b.bids.slice(0, 8), asks = b.asks.slice(0, 8), max = Math.max(...bids.map((l) => l.size), ...asks.map((l) => l.size), 1);
  return <div className="book">{([["Buyers", bids, "b"], ["Sellers", asks, "a"]] as const).map(([t, ls, c]) => <div key={t}><div className="lv small muted">{c === "b" ? <><span>Shares</span><span>{t} pay</span></> : <><span>{t} ask</span><span>Shares</span></>}</div>{ls.map((l) => { const s = <span>{Math.round(l.size).toLocaleString("en-US")}</span>, p = <span style={{ fontWeight: 600 }}>{cents(l.price)}</span>; return <div key={l.price} className={`lv ${c}`}><i style={{ width: `${(l.size / max) * 100}%` }} />{c === "b" ? <>{s}{p}</> : <>{p}{s}</>}</div>; })}{!ls.length && <p className="muted small">None</p>}</div>)}</div>;
}
