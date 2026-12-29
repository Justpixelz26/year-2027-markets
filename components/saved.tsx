"use client";
import Link from "next/link";
import { fresh, useQuotes, useSnapshot, useWatch } from "@/lib/client";
import type { Market } from "@/lib/types";
import { Head, Loading, Row, Updated } from "./bits";
export function Watchlist() {
  const { list } = useWatch(), snap = useSnapshot(), { map, at } = useQuotes(list.map((s) => s.id)), known = new Map<string, Market>([...(snap.data?.events.flatMap((e) => e.markets) ?? []), ...(snap.data?.resolved ?? [])].map((m) => [m.id, m]));
  const rows = list.map((s) => { const k = known.get(s.id), q = map.get(s.id), m = k ? fresh(k, q) : q; return m && { m, s }; }).filter((x) => !!x);
  return <><div className="bar" style={{ justifyContent: "space-between", alignItems: "end", marginBottom: "2rem" }}><div><h1>Watchlist</h1><p className="muted" style={{ marginTop: ".6rem" }}>Saved in this browser. No wallet or account needed.</p></div>{!!list.length && <Updated at={at} error={snap.error} />}</div>
    {!list.length ? <div className="note"><p>Nothing saved yet. Tap the star beside any market to follow how its odds move.</p><Link className="btn main" href="/markets" style={{ marginTop: "1rem" }}>Browse markets</Link></div> : rows.length ? <table className="tbl"><Head extra={<th>Since you saved it</th>} /><tbody>{rows.map(({ m, s }) => { const c = m.probability !== null && s.p !== null ? Math.round((m.probability - s.p) * 1000) / 10 : null; return <Row key={m.id} m={m} extra={<td className="small" style={{ fontWeight: 600 }}>{c === null ? "Not available" : c === 0 ? "No change" : `${c > 0 ? "Up" : "Down"} ${Math.abs(c)} pts`}</td>} />; })}</tbody></table> : <Loading rows={list.length} />}</>;
}
