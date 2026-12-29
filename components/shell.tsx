"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { brand } from "@/lib/brand";
import { WalletButton } from "./wallet";
const items = [["/markets", "Markets", "M4 18V9M10 18V5M16 18v-7M22 18H2"], ["/compare", "Compare", "M7 4v16M17 4v16M3 9h8M13 15h8"], ["/calendar", "Calendar", "M4 6h16v14H4zM4 11h16M9 3v5M15 3v5"], ["/watchlist", "Watchlist", "M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"], ["/portfolio", "Portfolio", "M3 7h18v13H3zM8 7V4h8v3M3 13h18"]];
export const Mark = () => <Link href="/" className="mark" aria-label={`${brand.name}, home`}>{brand.logo ? <img src={brand.logo} alt="" /> : brand.name}</Link>;
export function Header({ home = false }: { home?: boolean }) {
  const [on2, setOn] = useState(false), router = useRouter();
  useEffect(() => { if (!home) return; const f = () => setOn(scrollY > innerHeight * (innerWidth < 720 ? 3.75 : 4.4)); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, [home]);
  // The homepage phone runs these pages in a frame and tells them where to go. Only this site can send it messages.
  useEffect(() => { if (window.self === window.top) return; document.documentElement.style.scrollbarWidth = "none"; const h = (e: MessageEvent) => { if (e.origin !== location.origin || typeof e.data?.go !== "string" || !/^\/(markets|market\/|calendar|compare)/.test(e.data.go)) return; const move = () => { const t = e.data.to && document.querySelector(e.data.to); scrollTo({ top: t ? t.getBoundingClientRect().top + scrollY - 76 : e.data.y ?? 0, behavior: "smooth" }); }; if (location.pathname !== e.data.go) { router.push(e.data.go, { scroll: true }); if (e.data.to || e.data.y) setTimeout(move, 1400); } else move(); }; addEventListener("message", h); return () => removeEventListener("message", h); }, [router]);
  const p = usePathname(), on = (h: string) => (p === h || (h === "/markets" && p.startsWith("/market/")) ? { "aria-current": "page" as const } : {});
  return <><a href="#main" className="skip">Skip to content</a><header className={`top${home ? " home" : ""}${on2 ? " on" : ""}`}><div className="wrap"><Mark /><nav className="nav" aria-label="Main">{items.map(([h, t]) => <Link key={h} href={h} {...on(h)}>{t}</Link>)}<Link href="/docs" {...on("/docs")}>Docs</Link></nav>{home ? <Link className="btn main" href="/markets">Markets</Link> : <WalletButton />}</div></header>
    {!home && <nav className="tabs" aria-label="Sections">{items.map(([h, t, d]) => <Link key={h} href={h} {...on(h)}><svg viewBox="0 0 24 24" aria-hidden><path d={d} strokeLinejoin="round" strokeLinecap="round" /></svg>{t}</Link>)}</nav>}</>;
}
export function Footer() {
  return <footer className="site"><div className="wrap small"><p>Prices come from the providers named beside them and can be late or wrong. This site takes no bets and holds no funds. Prediction markets can lose you everything you put in, and they aren't available everywhere. Not affiliated with Polymarket, Jupiter, Limitless or Kalshi.</p><div style={{ display: "grid", gap: ".4rem" }}><Link href="/docs">How it works</Link><Link href="/docs#risks">Risks</Link>{brand.x && <a href={`https://x.com/${brand.x}`} rel="noreferrer" target="_blank">X</a>}</div>
    {brand.contract && <Token />}</div></footer>;
}
function Token() { const c = brand.contract!; return <div style={{ flexBasis: "100%" }}><strong>{brand.ticker ?? "Token"} contract</strong><p style={{ overflowWrap: "anywhere" }}>{c}</p><div className="bar"><button className="btn" onClick={(e) => { const b = e.currentTarget; navigator.clipboard.writeText(c).then(() => { b.textContent = "Copied"; }).catch(() => { b.textContent = "Select and copy the address"; }); }}>Copy address</button><a className="btn" href={`https://solscan.io/token/${c}`} target="_blank" rel="noreferrer">View on Solscan</a></div></div>; }
export function Page({ children }: { children: React.ReactNode }) { return <><Header /><main id="main" className="page wrap">{children}</main><Footer /></>; }
