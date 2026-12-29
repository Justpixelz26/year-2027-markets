"use client";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { cents, day, fresh, marketHref, pct, providerName, usd, useQuotes, useSnapshot } from "@/lib/client";
import type { EventGroup, Market } from "@/lib/types";
import { Disc, Head, Loading, outcome, Pic, Row, Star, Trouble, Updated } from "./bits";
const CATS = ["All", "Crypto", "AI", "Technology", "Economics", "Finance", "Sports", "Space", "Entertainment", "World", "Politics", "Other"];
const lead = (e: EventGroup) => e.markets.find((m) => m.probability !== null) ?? e.markets[0];
const STEP = 25;
export function Markets() {
  const { data, error, reload } = useSnapshot();
  const [q, setQ] = useState(""), [cat, setCat] = useState("All"), [sort, setSort] = useState("trending"), [min, setMin] = useState("0"), [close, setClose] = useState("any"), [status, setStatus] = useState("open"), [prov, setProv] = useState("all"), [n, setN] = useState(STEP), dq = useDeferredValue(q);
  useEffect(() => { const p = new URLSearchParams(location.search); setQ(p.get("q") ?? ""); if (CATS.includes(p.get("category") ?? "")) setCat(p.get("category")!); }, []);
  useEffect(() => { setN(STEP); }, [dq, cat, sort, min, close, status, prov]);
  const rows = useMemo(() => {
    if (!data) return [];
    const words = dq.toLowerCase().split(/\s+/).filter(Boolean), limit = { any: Infinity, month: 31, quarter: 92 }[close]! * 864e5, now = Date.now();
    if (status === "resolved") return data.resolved.filter((m) => (cat === "All" || m.category === cat) && words.every((w) => `${m.question} ${m.eventTitle}`.toLowerCase().includes(w))).map((m) => ({ m, count: 1 }));
    return data.events.filter((e) => (cat === "All" || e.category === cat) && (prov === "all" || e.provider === prov) && (min === "0" || (e.volume24h ?? -1) >= +min) && (sort !== "liquidity" || e.liquidity !== null))
      .map((e) => { const hit = words.length ? e.markets.find((m) => words.every((w) => m.question.toLowerCase().includes(w))) : null; return { e, m: hit ?? lead(e), ok: !words.length || !!hit || words.every((w) => e.title.toLowerCase().includes(w)) }; })
      .filter((x) => x.ok && (status === "all" || x.m.status === status) && (limit === Infinity || (x.m.tradingDeadline && Date.parse(x.m.tradingDeadline) - now < limit)))
      .sort((a, b) => sort === "closing" ? Date.parse(a.m.tradingDeadline ?? "9999") - Date.parse(b.m.tradingDeadline ?? "9999") : sort === "liquidity" ? b.e.liquidity! - a.e.liquidity! : sort === "volume" ? (b.e.volume ?? 0) - (a.e.volume ?? 0) : (b.e.volume24h ?? 0) - (a.e.volume24h ?? 0))
      .map(({ e, m }) => ({ m, count: e.markets.length }));
  }, [data, dq, cat, sort, min, close, status, prov]);
  const featured = useMemo(() => { const out: Market[] = [], used = new Set<string>(); for (const e of data?.events ?? []) { const m = e.markets.find((m) => m.probability !== null && m.probability > 0.1 && m.probability < 0.9); if (m && !used.has(e.category) && !["World", "Politics"].includes(e.category)) { used.add(e.category); out.push(m); } if (out.length === 4) break; } return out; }, [data]);
  const shown = rows.slice(0, n), { map, at } = useQuotes(status === "resolved" ? [] : [...new Set([...featured.map((m) => m.id), ...shown.map((r) => r.m.id)])]);
  const soon = useMemo(() => (data?.events ?? []).map(lead).filter((m) => m.tradingDeadline && Date.parse(m.tradingDeadline) > Date.now()).sort((a, b) => Date.parse(a.tradingDeadline!) - Date.parse(b.tradingDeadline!)).slice(0, 6), [data]);
  const down = data?.providers.filter((p) => !p.ok) ?? [], total = data?.events.reduce((s, e) => s + e.markets.length, 0) ?? 0;
  return <>
    <div className="bar" style={{ justifyContent: "space-between", alignItems: "end", marginBottom: "1.75rem" }}><div><h1>Markets for 2027</h1>{!!total && <p className="muted" style={{ marginTop: ".6rem" }}>{total.toLocaleString("en-US")} open contracts across {data!.events.length} events that close in 2027.</p>}</div><Updated at={at ?? data?.generatedAt} error={error} /></div>
    {error && <Trouble text={data?.generatedAt ? "New prices could not be loaded. You are seeing the last ones we received." : error} retry={reload} />}
    {down.map((p) => <p key={p.id} className="note warn" style={{ marginBottom: "1rem" }}>{providerName(p.id)} is not answering, so its markets are missing for now.</p>)}
    {!!featured.length && status !== "resolved" && !dq && cat === "All" && <section className="feat" aria-label="Featured markets">{featured.map((f) => { const m = fresh(f, map.get(f.id)), [y, no] = outcome(m); return <article key={m.id}><div className="bar" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}><Pic src={m.image} className="img" /><Star m={m} /></div><h3><Link href={marketHref(m.id)}>{m.question}</Link></h3><div className="bar grow"><Disc p={m.probability} size={34} /><span className="big">{pct(m.probability)}</span></div><div className="pair"><span className="y">{y}<b>{cents(m.yesAsk)}</b></span><span className="n">{no}<b>{cents(m.noAsk)}</b></span></div><p className="muted small">{providerName(m.provider)}, {usd(m.volume24h)} in 24 hours. Trading closes {day(m.tradingDeadline)}.</p></article>; })}</section>}
    <div className="two" style={{ marginTop: "2.5rem" }}><div>
      <div className="bar"><label className="vh" htmlFor="s">Search markets</label><input id="s" className="field search" type="search" placeholder="Search markets, teams, companies" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="field" aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}><option value="trending">Trending today</option><option value="volume">Most traded</option><option value="liquidity">Most liquid</option><option value="closing">Closing soon</option></select>
        <select className="field" aria-label="Closing date" value={close} onChange={(e) => setClose(e.target.value)}><option value="any">Any closing date</option><option value="month">Closes within a month</option><option value="quarter">Closes within 3 months</option></select>
        <select className="field" aria-label="24 hour volume" value={min} onChange={(e) => setMin(e.target.value)}><option value="0">Any volume</option><option value="1000">$1K+ today</option><option value="10000">$10K+ today</option><option value="100000">$100K+ today</option></select>
        <select className="field" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="open">Open</option><option value="paused">Paused</option><option value="resolved">Resolved</option></select>
        {(data?.providers.length ?? 0) > 1 && <select className="field" aria-label="Provider" value={prov} onChange={(e) => setProv(e.target.value)}><option value="all">All providers</option>{data!.providers.map((p) => <option key={p.id} value={p.id}>{providerName(p.id)}</option>)}</select>}</div>
      <div className="chips" role="group" aria-label="Category" style={{ marginBlock: ".75rem 1rem" }}>{CATS.map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      {!data && !error ? <Loading /> : rows.length ? <table className="tbl"><Head /><tbody>{shown.map(({ m, count }) => <Row key={m.id} m={fresh(m, map.get(m.id))} count={count} />)}</tbody></table> : data?.generatedAt ? <div className="note"><p>No markets match those filters.</p><button className="btn" style={{ marginTop: ".75rem" }} onClick={() => { setQ(""); setCat("All"); setMin("0"); setClose("any"); setStatus("open"); setProv("all"); }}>Clear filters</button></div> : data ? <Trouble text="The first set of markets is still loading. This takes under a minute." retry={reload} /> : null}
      {rows.length > n && <button className="btn" style={{ marginTop: "1.5rem" }} onClick={() => setN(n + STEP)}>Show {Math.min(STEP, rows.length - n)} more of {rows.length - n}</button>}
    </div><aside className="side">
      <section><h2>Closing next</h2><ul>{soon.map((m) => <li key={m.id}><Link href={marketHref(m.id)}>{m.eventTitle}</Link><div className="muted small">Trading closes {day(m.tradingDeadline)}</div></li>)}</ul><Link href="/calendar" className="small">See the full calendar</Link></section>
      <section><h2>Recently resolved</h2>{data?.resolved.length ? <ul>{data.resolved.slice(0, 6).map((m) => <li key={m.id}><Link href={marketHref(m.id)}>{m.question}</Link><div className="muted small">{m.result}, {day(m.resolvedAt, true)}</div></li>)}</ul> : <p className="muted" style={{ marginTop: ".6rem" }}>No 2027 market has settled yet.</p>}</section>
    </aside></div></>;
}
