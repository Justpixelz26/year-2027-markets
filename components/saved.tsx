"use client";
import Link from "next/link";
import { fresh, useQuotes, useSnapshot, useWatch } from "@/lib/client";
import type { Lite } from "@/lib/types";
import { Head, Loading, Row, Updated } from "./bits";
export function Watchlist() {
  const { list } = useWatch(), snap = useSnapshot(), { map, at } = useQuotes(list.map((s) => s.id));
  const known = new Map<string, { m: Lite; title: string; image: string | null }>(); for (const e of snap.data?.events ?? []) for (const m of e.markets) known.set(m.id, { m, title: e.title, image: e.image });
  const rows = list.map((s) => { const k = known.get(s.id), q = map.get(s.id); return k ? { ...k, m: fresh(k.m, q), s } : q ? { m: q as Lite, title: q.eventTitle, image: q.image, s } : null; }).filter((x) => !!x);
  return <><div className="head" style={{ marginBottom: "1.75rem" }}><div><h1>Watchlist</h1><p className="muted">Saved in this browser. No wallet or account needed.</p></div>{!!list.length && <Updated at={at} error={snap.error} />}</div>
    {!list.length ? <div className="note"><p>Nothing saved yet. Tap the star beside any market to follow how its odds move.</p><Link className="btn main" href="/markets" style={{ marginTop: "1rem" }}>Browse markets</Link></div> : rows.length ? <table className="tbl"><Head extra={<th className="hide-s">Since you saved it</th>} /><tbody>{rows.map(({ m, title, image, s }) => { const c = m.probability !== null && s.p !== null ? Math.round((m.probability - s.p) * 1000) / 10 : null; return <Row key={m.id} m={m} title={title} image={image} extra={<td className="small">{c === null ? "Not available" : c === 0 ? "No change" : <span className={c > 0 ? "up" : "down"}>{c > 0 ? "Up" : "Down"} {Math.abs(c)} pts</span>}</td>} />; })}</tbody></table> : at || snap.error ? <p className="note">Your saved markets could not be loaded just now. They are still saved.</p> : <Loading rows={list.length} />}</>;
}
