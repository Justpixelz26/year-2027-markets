"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ago, cents, day, marketHref, no, pct, providerName, usd, useNow, useWatch } from "@/lib/client";
import type { EventLite, Lite } from "@/lib/types";
export function Photo({ src, size = 44, wide }: { src: string | null; size?: number; wide?: boolean }) { const [bad, set] = useState(false); return src && !bad ? <Image className="ph" src={src} alt="" width={size} height={wide ? Math.round(size * .75) : size} style={wide ? undefined : { width: size, height: size }} onError={() => set(true)} /> : <span className="ph" style={{ width: wide ? "100%" : size, height: wide ? undefined : size }} />; }
export function Star({ m }: { m: Lite }) { const w = useWatch(), on = w.has(m.id); return <button className="star" aria-pressed={on} aria-label={`${on ? "Remove from" : "Add to"} watchlist: ${m.question}`} onClick={() => w.toggle(m.id, m.probability)}><svg viewBox="0 0 24 24"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z" strokeLinejoin="round" /></svg></button>; }
export function Updated({ at, error, staleAfter = 12 }: { at: string | null | undefined; error?: string | null; staleAfter?: number }) {
  const now = useNow(15_000); if (!now) return null;
  if (!at) return error ? <span className="live off small"><i />No data right now</span> : null;
  const old = now - Date.parse(at) > staleAfter * 60_000;
  return <span className={`live small${old ? " old" : ""}`}><i />{old ? "Out of date, last updated" : "Updated"} {ago(at, now)}</span>;
}
export const outcome = (m: Lite): [string, string] => (/^yes$/i.test(m.outcomes[0]) ? ["Yes", "No"] : m.outcomes);
export function Move({ v }: { v: number | null }) { if (v === null) return null; const p = Math.round(v * 1000) / 10; return p === 0 ? <span className="muted">0 pts</span> : <span className={p > 0 ? "up" : "down"}>{p > 0 ? "+" : "−"}{Math.abs(p)} pts</span>; }
export function EventCard({ e }: { e: EventLite }) {
  const m = e.markets[0], one = e.count === 1, [y, n] = outcome(m), all = Object.keys(e.days).sort(), today = new Date().toISOString().slice(0, 10), next = all.find((d) => d >= today) ?? all[0];
  return <article className="card"><header><Photo src={e.image} /><h3><Link href={marketHref(m.id)}>{e.title}</Link></h3>{one ? <span className="big">{pct(m.probability)}</span> : <Star m={m} />}</header>
    {one ? <div className="pairs"><Link className="buy y" href={`${marketHref(m.id)}?side=yes`}>{y} {cents(m.yesAsk)}</Link><Link className="buy n" href={`${marketHref(m.id)}?side=no`}>{n} {cents(no(m.yesBid))}</Link></div>
      : <div className="opts">{e.markets.slice(0, 2).map((o) => <div className="opt" key={o.id}><Link href={marketHref(o.id)}>{o.label ?? o.question}</Link><b>{pct(o.probability)}</b><Link className="buy y" href={`${marketHref(o.id)}?side=yes`} aria-label={`Buy yes on ${o.label} at ${cents(o.yesAsk)}`}>Yes</Link><Link className="buy n" href={`${marketHref(o.id)}?side=no`} aria-label={`Buy no on ${o.label} at ${cents(no(o.yesBid))}`}>No</Link></div>)}</div>}
    <footer><span>{e.volume24h !== null ? `${usd(e.volume24h)} today` : e.volume !== null ? `${usd(e.volume)} traded` : providerName(e.provider)}{e.count > 2 ? `, ${e.count} outcomes` : ""}</span><span className="tn">{all.length > 1 ? "Next closes" : "Closes"} {day(next ? `${next}T17:00:00Z` : m.tradingDeadline)}</span></footer></article>;
}
export function Row({ m, title, image, extra }: { m: Lite; title: string; image: string | null; extra?: React.ReactNode }) {
  return <tr><td><div className="q"><Photo src={image} size={40} /><div><Link href={marketHref(m.id)}>{m.label ? title : m.question}</Link><span className="muted small">{m.label}{m.label && <span className="only-s">, </span>}<span className="only-s">{m.status === "resolved" ? `settled ${day(m.resolvedAt)}` : `closes ${day(m.tradingDeadline)}`}</span></span></div></div></td><td><strong>{m.status === "resolved" ? m.result : pct(m.probability)}</strong></td><td className="hide-s yes">{cents(m.yesAsk)}</td><td className="hide-s no">{cents(no(m.yesBid))}</td>{extra ?? <td className="hide-m">{usd(m.volume24h)}</td>}<td className="hide-s">{day(m.tradingDeadline)}</td><td className="hide-s"><Star m={m} /></td></tr>;
}
export const Head = ({ extra }: { extra?: React.ReactNode }) => <thead><tr><th>Market</th><th>Chance</th><th className="hide-s">Buy yes</th><th className="hide-s">Buy no</th>{extra ?? <th className="hide-m">Volume today</th>}<th className="hide-s">Trading closes</th><th><span className="vh">Watchlist</span></th></tr></thead>;
export const Loading = ({ rows = 9, cards }: { rows?: number; cards?: boolean }) => <div role="status" aria-label="Loading" className={cards ? "cards" : ""}>{Array.from({ length: rows }, (_, i) => <div key={i} className="sk" style={{ height: cards ? 196 : 52, marginTop: cards ? 0 : 12 }} />)}</div>;
export const Trouble = ({ text, retry }: { text: string; retry: () => void }) => <div className="note warn bar" role="alert"><span style={{ flex: 1 }}>{text}</span><button className="btn" onClick={retry}>Try again</button></div>;
