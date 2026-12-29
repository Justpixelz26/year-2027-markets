"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { brand } from "@/lib/brand";
import { cents, day, fresh, marketHref, pct, providerName, usd, useQuotes } from "@/lib/client";
import type { Home as Data } from "@/lib/home";
import { estimateBuy } from "@/lib/orders";
import { outcomeTitle } from "@/lib/topic";
import type { EventLite } from "@/lib/types";
import { EventCard, outcome, Photo, Updated } from "../bits";
import { Chart } from "../chart";
import { Footer, Header } from "../shell";
import type { Phone } from "./phone";
const AT = [0, .15, .32, .48, .64, .8], SPEND = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
// Where each floating market sits around the phone: x and y as a share of the screen, how near it is, and whether it passes behind.
const SPOT = [[.5, .2, 1, 0], [.83, .15, .85, 1], [.86, .43, 1.05, 0], [.47, .53, .82, 1], [.84, .74, .95, 0], [.5, .82, 1.02, 0]];
const lead = (e: EventLite) => outcomeTitle(e.title, e.markets[0].label);
export function Home({ data }: { data: Data }) {
  const stick = useRef<HTMLDivElement>(null), tour = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), screen = useRef<HTMLDivElement>(null), hold = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null), fade = useRef<HTMLDivElement>(null), tiles = useRef<(HTMLAnchorElement | null)[]>([]);
  const [src, setSrc] = useState<string | null>(null), [on, setOn] = useState(false), [flat, setFlat] = useState(false), [clock, setClock] = useState("9:41"), step = useRef(-1), live = useRef(false), s = data.story, { map, at } = useQuotes(data.board.flatMap((e) => e.markets.map((m) => m.id))), board = data.board.map((e) => ({ ...e, markets: e.markets.map((m) => fresh(m, map.get(m.id))) })), open = s ? marketHref(s.market.id) : "/markets";
  useEffect(() => {
    document.body.classList.add("isHome"); setClock(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/, ""));
    const still = matchMedia("(prefers-reduced-motion:reduce)").matches, texts = [...stick.current!.querySelectorAll<HTMLElement>(".t")]; let phone: Phone | null = null, gone = false, y0 = -1;
    const say = (n: number) => { const go = [{ go: "/markets", y: 0 }, { go: "/markets", y: 1010 }, { go: open, y: 0 }, { go: open, to: "#ticket" }, { go: "/calendar", y: 0 }][n]; frame.current?.contentWindow?.postMessage(go, location.origin); };
    const paint = (p: number, w: number, h: number) => {
      texts.forEach((t, i) => { const a = AT[i], b = AT[i + 1], o = Math.min(i ? Math.max(0, (p - a + .012) / .03) : 1, Math.max(0, (b - .035 - p) / .03), 1); t.style.opacity = String(Math.max(0, o)); t.style.visibility = o > .01 ? "visible" : "hidden"; });
      let n = 0; for (let i = 0; i < 5; i++) if (p >= AT[i] - .025) n = i; if (live.current && n !== step.current) { step.current = n; say(n); }
      tiles.current.forEach((el, i) => { if (!el) return; const [x, y, z] = SPOT[i], out = Math.min(1, p / .09), t = performance.now() / 1000, dx = (x - .69) * out * 420, dy = (y - .5) * out * 380 - (still ? 0 : Math.sin(t * .7 + i * 1.7) * 5); el.style.transform = `translate(${(x * w - 118 + dx).toFixed(1)}px,${(y * h - 26 + dy).toFixed(1)}px) scale(${(z + out * .12).toFixed(3)})`; el.style.opacity = String(Math.max(0, 1 - out * 1.15)); el.style.visibility = out > .86 ? "hidden" : "visible"; });
      if (fade.current) fade.current.style.opacity = String(Math.min(1, Math.max(0, (p - .915) / .05)));
    };
    const read = () => { const r = tour.current!.getBoundingClientRect(), v = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); if (v === y0) return; y0 = v; if (phone) phone.target = v; };
    addEventListener("scroll", read, { passive: true }); addEventListener("resize", read);
    (async () => { try { await document.fonts.load('700 40px "Geist Variable"').catch(() => {}); const { Phone } = await import("./phone"); if (gone) return; phone = new Phone(stick.current!, canvas.current!, screen.current!, brand.name, still); phone.onFrame = paint; y0 = -1; read(); setTimeout(() => !gone && setSrc("/markets"), 1200); } catch (e) { console.error(e); setFlat(true); } })();
    const box = hold.current!, el = screen.current!;
    return () => { gone = true; removeEventListener("scroll", read); removeEventListener("resize", read); phone?.destroy(); box.append(el); document.body.classList.remove("isHome"); };
  }, [open]);
  const n = (x: number) => x.toLocaleString("en-US");
  return <><Header home /><main id="main" className={`h${flat ? " flat" : ""}`}>
    <section className="tour" ref={tour}><div className="stick" ref={stick}>
      {data.tiles.slice(0, 6).map((e, i) => <Link key={e.id} href={marketHref(e.markets[0].id)} className="tile" style={{ zIndex: SPOT[i][3] ? 0 : 3, visibility: "hidden" }} ref={(x) => { tiles.current[i] = x; }}><Photo src={e.image} size={42} /><span>{lead(e)}</span><b>{pct(e.markets[0].probability)}</b></Link>)}
      <canvas ref={canvas} aria-hidden style={{ zIndex: 1 }} />
      <div ref={hold} className="hold"><div className="screen" ref={screen} aria-hidden><div className="sb"><span>{clock}</span><svg width="66" height="14" viewBox="0 0 66 14" fill="#0B0C0E"><path d="M0 9h3v4H0zM5 6.5h3V13H5zM10 4h3v9h-3zM15 1h3v12h-3z" /><path d="M31 3.2c2.3 0 4.4.9 5.9 2.4l1.3-1.4A10.3 10.3 0 0 0 31 1.2c-2.8 0-5.3 1.1-7.2 3l1.3 1.4A8.300 8.300 0 0 1 31 3.200zm0 4c1.200 0 2.300.500 3.100 1.300l1.400-1.400A6.300 6.300 0 0 0 31 5.200c-1.800 0-3.400.700-4.500 1.900l1.400 1.400c.8-.8 1.900-1.300 3.100-1.300zm0 3.600L29.200 12.600 31 13l1.800-.400z" /><rect x="44.500" y="1.500" width="18" height="11" rx="3" fill="none" stroke="#0B0C0E" opacity=".4" /><rect x="46" y="3" width="13" height="8" rx="1.600" /><rect x="63.500" y="5" width="1.500" height="4" rx=".7" opacity=".5" /></svg></div><div className="isl" />
        <div className="poster">{data.board.slice(0, 4).map((e) => <EventCard key={e.id} e={e} />)}</div>
        {src && <iframe ref={frame} src={src} title="This site on a phone" tabIndex={-1} className={on ? "on" : ""} style={{ top: 54, height: 790 }} onLoad={() => { setTimeout(() => { live.current = true; step.current = -1; setOn(true); }, 900); }} />}<div className="gl" /></div></div>
      <div className="t"><h1>See the odds on crypto in 2027</h1><p>Live prices on {data.crypto.total ? n(data.crypto.total) : "hundreds of"} predictions about Bitcoin, Ethereum, Solana, token launches and more, set by people trading real money.</p><div className="bar"><Link className="btn main big" href="/markets">Browse crypto markets</Link></div></div>
      <div className="t later"><h2>Every crypto market in one place</h2><p>Search {data.crypto.events ? n(data.crypto.events) : "hundreds of"} crypto events or pick a coin. Sports, AI and the economy are one tap away.</p></div>
      <div className="t later"><h2>See how the odds got here</h2><p>Open any market for its full price history, the orders waiting on each side, and the exact rules that decide it.</p></div>
      <div className="t later"><h2>Check the cost before you trade</h2><p>Enter an amount. The estimate uses the orders waiting right now, then shows the fee and the most you can lose.</p></div>
      <div className="t later"><h2>Know when it closes</h2><p>Every 2027 deadline on one calendar. Pick a day to see what gets decided.</p></div>
      <div className="whitefade" ref={fade} /></div></section>
    <section className="band" style={{ paddingTop: "3.5rem" }}><div className="wrap"><div className="head"><div><h2>Trading now</h2><p className="muted">The busiest crypto predictions. Tap a price to see what it would cost.</p></div><Updated at={at ?? data.generatedAt} staleAfter={30} /></div>{board.length ? <div className="cards">{board.map((e) => <EventCard key={e.id} e={e} />)}</div> : <p className="note">Markets are loading. <Link href="/markets">Open the market list</Link></p>}<Link className="btn big" style={{ marginTop: "1.75rem" }} href="/markets">See all {data.crypto.events || ""} crypto events</Link></div></section>
    {!!data.soon.length && <section className="band dark"><div className="wrap"><div className="head"><div><h2>Decided soonest</h2><p>The next crypto markets to stop trading.</p></div><Link className="btn" href="/calendar">Open calendar</Link></div></div><div className="rail" tabIndex={0} role="group" aria-label="Markets closing soonest">{data.soon.map((e) => { const m = e.markets[0], d = Object.keys(e.days).sort()[0]; return <Link key={e.id} href={marketHref(m.id)}><span className="pic"><Photo src={e.image} size={256} wide /></span><span className="d">{day(`${d}T17:00:00Z`)}</span><h3>{e.title}</h3><span className="p"><span>{m.label ?? "Yes"}</span><b>{pct(m.probability)}</b></span></Link>; })}</div></section>}
    {s && <Story s={s} />}
    {!!data.other.length && <section className="band"><div className="wrap"><div className="head"><div><h2>Beyond crypto</h2><p className="muted">{n(data.events - data.crypto.events)} more events in sports, AI, the economy and other subjects.</p></div></div><div className="cards">{data.other.map((e) => <EventCard key={e.id} e={e} />)}</div><Link className="btn big" style={{ marginTop: "1.75rem" }} href="/markets?category=All">See every subject</Link></div></section>}
    <section className="band end" style={{ background: "var(--bg)" }}><div className="wrap"><h2>Follow the year as it happens</h2><p className="muted">Save markets without an account, or connect a Solana wallet to see the positions you hold through Jupiter.</p><Link className="btn main big" href="/markets">Browse crypto markets</Link></div></section>
  </main><Footer /></>;
}
function Story({ s }: { s: NonNullable<Data["story"]> }) {
  const [i, set] = useState(3), m = s.market, [y] = outcome(m), e = useMemo(() => estimateBuy(s.book.asks, SPEND[i], s.feeRate, s.feeExponent), [s, i]), a = s.history[0], d2 = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  return <section className="band"><div className="wrap storyg"><div style={{ minWidth: 0 }}><div className="q" style={{ marginBottom: "1.5rem", alignItems: "flex-start" }}><Photo src={s.image} size={64} /><div><h2 style={{ fontSize: "clamp(1.6rem,2.6vw,2.2rem)" }}><Link href={marketHref(m.id)}>{m.question}</Link></h2></div></div><Chart points={s.history} live={null} height={330} simple /></div>
    <div><p style={{ fontSize: "1.1875rem", lineHeight: 1.45, marginBottom: "1.5rem" }}>It traded at {pct(a.p)} on {new Date(a.t * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}. Now it's {pct(m.probability)}. See what a bet on {y.toLowerCase() === "yes" ? "yes" : y} would cost at the orders waiting on {providerName(m.provider)}.</p><div className="calc"><label htmlFor="sp" style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><span>Amount</span><b className="big">{usd(SPEND[i])}</b></label><input id="sp" type="range" min={0} max={SPEND.length - 1} value={i} aria-valuetext={usd(SPEND[i])} onChange={(x) => set(+x.target.value)} />{e && <dl className="dl"><dt>Average price</dt><dd>{cents(e.average)}</dd><dt>Fee</dt><dd>{e.fee === null ? "Not available" : d2(e.fee)}</dd><dt>You get if it happens</dt><dd>{d2(e.payout)}</dd><dt>Most you can lose</dt><dd>{e.maxLoss === null ? "Amount plus fee" : d2(e.maxLoss)}</dd></dl>}{e && !e.filled && <p className="small" style={{ marginTop: ".8rem" }}>Only {d2(e.spent)} of this can be filled from the orders shown.</p>}</div></div></div></section>;
}
