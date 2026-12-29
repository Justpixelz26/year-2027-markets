"use client";
import Link from "next/link";
import { ago, cents, day, marketHref, pct, providerName, usd, useNow, useWatch } from "@/lib/client";
import type { Market } from "@/lib/types";
export const Disc = ({ p, size = 22 }: { p: number | null; size?: number }) => <span aria-hidden className={`disc${p === null ? " none" : ""}`} style={{ "--p": (p ?? 0) * 100, "--d": `${size}px` } as React.CSSProperties} />;
export function Star({ m }: { m: Market }) { const w = useWatch(), on = w.has(m.id); return <button className="star" aria-pressed={on} aria-label={`${on ? "Remove from" : "Add to"} watchlist: ${m.question}`} onClick={() => w.toggle(m.id, m.probability)}><svg viewBox="0 0 24 24"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z" strokeLinejoin="round" /></svg></button>; }
export function Pic({ src, className }: { src: string | null; className?: string }) { return src ? <img className={className} src={src} alt="" loading="lazy" width={52} height={52} onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /> : <span className={className ?? "ph"} />; }
export function Updated({ at, error, staleAfter = 12 }: { at: string | null | undefined; error?: string | null; staleAfter?: number }) {
  const now = useNow(15_000); if (!now) return null;
  if (!at) return error ? <span className="live off small"><i />No data right now</span> : null;
  const old = now - Date.parse(at) > staleAfter * 60_000;
  return <span className={`live small${old ? " old" : ""}`} title={new Date(at).toLocaleString()}><i />{old ? "Out of date, last updated" : "Updated"} {ago(at, now)}</span>;
}
export const outcome = (m: Market) => (/^yes$/i.test(m.outcomes[0]) ? ["Yes", "No"] : m.outcomes);
export function Row({ m, count, extra }: { m: Market; count?: number; extra?: React.ReactNode }) {
  const [y, n] = outcome(m), title = m.label && m.label !== m.eventTitle ? m.eventTitle : m.question;
  return <tr>
    <td><div className="q"><Pic src={m.image} /><div><Link href={marketHref(m.id)}>{title}</Link><span className="muted small">{m.label && title !== m.question ? `${m.label}${count && count > 1 ? `, leading ${count} outcomes` : ""}. ` : ""}{providerName(m.provider)}<span className="only-s">, closes {day(m.tradingDeadline)}</span></span></div></div></td>
    <td><span className="odds"><Disc p={m.probability} />{pct(m.probability)}</span></td>
    <td className="hide-s yes" aria-label={`Buy ${y}`}>{cents(m.yesAsk)}</td><td className="hide-s no" aria-label={`Buy ${n}`}>{cents(m.noAsk)}</td>
    {extra ?? <><td className="hide-m">{usd(m.volume24h)}</td><td className="hide-m">{usd(m.liquidity)}</td></>}
    <td className="hide-s tn">{day(m.tradingDeadline)}</td><td className="hide-s"><Star m={m} /></td>
  </tr>;
}
export const Head = ({ extra }: { extra?: React.ReactNode }) => <thead><tr><th>Market</th><th>Chance</th><th className="hide-s">Buy yes</th><th className="hide-s">Buy no</th>{extra ?? <><th className="hide-m">24h volume</th><th className="hide-m">Liquidity</th></>}<th className="hide-s">Trading closes</th><th><span className="vh">Watchlist</span></th></tr></thead>;
export const Loading = ({ rows = 8 }: { rows?: number }) => <div role="status" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <div key={i} className="sk" style={{ height: 52, marginTop: 14 }} />)}</div>;
export const Trouble = ({ text, retry }: { text: string; retry: () => void }) => <div className="note warn bar" role="alert"><span style={{ flex: 1 }}>{text}</span><button className="btn" onClick={retry}>Try again</button></div>;
