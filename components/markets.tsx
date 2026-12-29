"use client";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { day, fresh, marketHref, pct, providerName, usd, usePoll, useQuotes, useSnapshot } from "@/lib/client";
import type { EventLite, Lite, Point } from "@/lib/types";
import { EventCard, Head, Loading, Move, Photo, Row, Trouble, Updated } from "./bits";
import { Chart } from "./chart";
const CATS = ["All", "Crypto", "AI", "Sports", "Economics", "Finance", "Entertainment", "Technology", "Space", "World", "Politics", "Other"], STEP = 24;
const QUIET = new Set(["World", "Politics"]);
export function Markets() {
  const { data, error, reload } = useSnapshot();
  const [q, setQ] = useState(""), [cat, setCat] = useState("All"), [sort, setSort] = useState("trending"), [min, setMin] = useState("0"), [close, setClose] = useState("any"), [status, setStatus] = useState("open"), [prov, setProv] = useState("all"), [n, setN] = useState(STEP), dq = useDeferredValue(q);
  useEffect(() => { const p = new URLSearchParams(location.search); setQ(p.get("q") ?? ""); if (CATS.includes(p.get("category") ?? "")) setCat(p.get("category")!); }, []);
  useEffect(() => { setN(STEP); }, [dq, cat, sort, min, close, status, prov]);
  const words = dq.toLowerCase().split(/\s+/).filter(Boolean), hit = (t: string) => { const l = t.toLowerCase(); return words.every((w) => l.includes(w)); };
  const rows = useMemo(() => {
    const limit = { any: Infinity, month: 31, quarter: 92 }[close]! * 864e5, now = Date.now(), first = (e: EventLite) => Date.parse(`${Object.keys(e.days).sort()[0] ?? "9999-01-01"}T23:59:00-05:00`);
    return (data?.events ?? []).filter((e) => (cat === "All" || e.category === cat) && (prov === "all" || e.provider === prov) && (min === "0" || (e.volume24h ?? -1) >= +min) && (sort !== "liquidity" || e.liquidity !== null) && (limit === Infinity || first(e) - now < limit) && e.markets.some((m) => m.status === (status === "paused" ? "paused" : "open")) && (!words.length || hit(`${e.title} ${e.markets.map((m) => m.question).join(" ")} ${e.names}`)))
      .sort((a, b) => sort === "closing" ? first(a) - first(b) : sort === "liquidity" ? b.liquidity! - a.liquidity! : sort === "volume" ? (b.volume ?? 0) - (a.volume ?? 0) : (b.volume24h ?? 0) - (a.volume24h ?? 0));
  }, [data, dq, cat, sort, min, close, status, prov]); // eslint-disable-line
  const plain = !words.length && cat === "All" && status === "open" && sort === "trending" && min === "0" && close === "any";
  const top = useMemo(() => data?.events.find((e) => !QUIET.has(e.category) && (e.markets[0].probability ?? 0) > .1 && e.markets[0].probability! < .9), [data]);
  const movers = useMemo(() => (data?.events ?? []).filter((e) => !QUIET.has(e.category)).flatMap((e) => e.markets.map((m) => ({ e, m }))).filter((x) => x.m.change24h && (x.m.volume24h ?? 0) > 1000 && x.m.probability !== null).sort((a, b) => Math.abs(b.m.change24h!) - Math.abs(a.m.change24h!)).filter((x, i, a) => a.findIndex((y) => y.e.id === x.e.id) === i).slice(0, 5), [data]);
  const shown = rows.filter((e) => !(plain && e.id === top?.id)).slice(0, n), { map, at } = useQuotes(shown.slice(0, 18).flatMap((e) => e.markets.slice(0, 2).map((m) => m.id))), up = (e: EventLite): EventLite => ({ ...e, markets: e.markets.map((m) => fresh(m, map.get(m.id))) });
  const down = data?.providers.filter((p) => !p.ok) ?? [], done = (data?.resolved ?? []).filter((r) => (cat === "All" || r.category === cat) && (!words.length || hit(`${r.title} ${r.market.question}`)));
  return <>
    <div className="head" style={{ marginBottom: "1.5rem" }}><div><h1>2027 markets</h1>{!!data?.total && <p className="muted">{data.events.length.toLocaleString("en-US")} events and {data.total.toLocaleString("en-US")} outcomes you can follow right now.</p>}</div><Updated at={at ?? data?.generatedAt} error={error} /></div>
    {error && <Trouble text={data?.generatedAt ? "New prices could not be loaded. You are seeing the last ones we received." : error} retry={reload} />}
    {down.map((p) => <p key={p.id} className="note warn" style={{ marginBottom: "1rem" }}>{providerName(p.id)} is not answering, so its markets are missing for now.</p>)}
    {plain && top && <section className="lead"><Lead e={top} />{!!movers.length && <div className="movers"><h2>Biggest moves today</h2><ol>{movers.map(({ e, m }) => <li key={m.id}><Photo src={e.image} size={36} /><Link href={marketHref(m.id)}>{m.label ? `${e.title.replace(/\s*\.\.\.\?$|\?$/, "")}: ${m.label}` : m.question}</Link><div className="num">{pct(m.probability)}<Move v={m.change24h} /></div></li>)}</ol></div>}</section>}
    <div className="chips" role="group" aria-label="Category">{CATS.filter((c) => c === "All" || c === cat || !data || data.events.some((e) => e.category === c)).map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
    <div className="bar" style={{ margin: ".9rem 0 1.25rem" }}><label className="vh" htmlFor="s">Search markets</label><input id="s" className="field search" type="search" placeholder="Search events, teams, companies or people" value={q} onChange={(e) => setQ(e.target.value)} />
      <select className="field" aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}><option value="trending">Trending today</option><option value="volume">Most traded</option><option value="liquidity">Most liquid</option><option value="closing">Closing soon</option></select>
      <select className="field" aria-label="Closing date" value={close} onChange={(e) => setClose(e.target.value)}><option value="any">Any date</option><option value="month">Within a month</option><option value="quarter">Within 3 months</option></select>
      <select className="field" aria-label="Volume today" value={min} onChange={(e) => setMin(e.target.value)}><option value="0">Any volume</option><option value="1000">$1K+ today</option><option value="10000">$10K+ today</option><option value="100000">$100K+ today</option></select>
      <select className="field" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="open">Open</option><option value="paused">Paused</option><option value="resolved">Resolved</option></select>
      {(data?.providers.length ?? 0) > 1 && <select className="field" aria-label="Provider" value={prov} onChange={(e) => setProv(e.target.value)}><option value="all">All providers</option>{data!.providers.map((p) => <option key={p.id} value={p.id}>{providerName(p.id)}</option>)}</select>}</div>
    {!data && !error ? <Loading cards /> : status === "resolved" ? (done.length ? <table className="tbl"><Head /><tbody>{done.map((r) => <Row key={r.market.id} m={r.market} title={r.title} image={r.image} />)}</tbody></table> : <p className="note">No 2027 market in this list has settled yet.</p>)
      : shown.length ? <div className="cards">{shown.map((e) => <EventCard key={e.id} e={up(e)} />)}</div> : data?.generatedAt ? <div className="note"><p>No markets match those filters.</p><button className="btn" style={{ marginTop: ".75rem" }} onClick={() => { setQ(""); setCat("All"); setMin("0"); setClose("any"); setStatus("open"); setProv("all"); }}>Clear filters</button></div> : data ? <Trouble text="The market list is still being prepared. This takes under a minute." retry={reload} /> : null}
    {status !== "resolved" && rows.length > n && <button className="btn" style={{ margin: "1.5rem auto 0", display: "flex" }} onClick={() => setN(n + STEP)}>Show more ({rows.length - n} left)</button>}
    {plain && !!data?.resolved.length && <section className="sec"><h2>Recently resolved</h2><ul className="list">{data.resolved.slice(0, 5).map((r) => <li key={r.market.id} className="q" style={{ padding: ".65rem 0", borderTop: "1px solid var(--line)" }}><Photo src={r.image} size={36} /><div style={{ flex: 1 }}><Link href={marketHref(r.market.id)}>{r.market.question}</Link></div><strong>{r.market.result}</strong><span className="muted small tn">{day(r.market.resolvedAt)}</span></li>)}</ul></section>}</>;
}
function Lead({ e }: { e: EventLite }) {
  const m = e.markets[0], { data } = usePoll<{ market: Lite; history: Point[] | null }>(`/api/market?id=${encodeURIComponent(m.id)}`, 60_000), now = data ? data.market.probability : m.probability;
  return <article className="leadcard"><div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}><Photo src={e.image} size={64} /><h2><Link href={marketHref(m.id)}>{e.title}</Link></h2><div className="opts">{e.markets.slice(0, 3).map((o) => <div className="opt" key={o.id}><Link href={marketHref(o.id)}>{o.label ?? "Yes"}</Link><b>{pct(o.id === m.id ? now : o.probability)}</b><Link className="buy y" href={`${marketHref(o.id)}?side=yes`}>Yes</Link><Link className="buy n" href={`${marketHref(o.id)}?side=no`}>No</Link></div>)}</div><p className="muted small" style={{ marginTop: "auto" }}>{usd(e.volume24h)} traded today on {providerName(e.provider)}</p></div>
    <div style={{ minWidth: 0 }}><p className="small muted" style={{ marginBottom: ".5rem" }}>{m.label ?? "Yes"}, chance over time</p>{data?.history ? <Chart points={data.history} live={now} height={244} simple /> : data ? <p className="note">No price history for this market.</p> : <div className="sk" style={{ height: 244 }} />}</div></article>;
}
