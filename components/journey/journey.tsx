"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { cents, marketHref, pct, providerName, usd } from "@/lib/client";
import type { Home } from "@/lib/home";
import { estimateBuy } from "@/lib/orders";
import { Disc, outcome } from "../bits";
import { Footer, Header } from "../shell";
import type { Data, Scene } from "./scene";
const BG = ["#DCE6E5", "#FFC7AC", "#EFF3F2", "#A3C7C8", "#DCE6E5", "#FF5A1F"];
const STEPS = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000];
const d = (t: number) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(t * 1000);
const nice = (k: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric" }).format(new Date(k + "T12:00Z"));
export function Journey({ home }: { home: Home }) {
  const canvas = useRef<HTMLCanvasElement>(null), root = useRef<HTMLElement>(null), a = useRef<HTMLDivElement>(null), b = useRef<HTMLDivElement>(null), tip = useRef<HTMLAnchorElement>(null), tagA = useRef<HTMLSpanElement>(null), tagB = useRef<HTMLSpanElement>(null), scene = useRef<Scene | null>(null);
  const [pick, setPick] = useState(0), [step, setStep] = useState(5), [ready, setReady] = useState(false), [flat, setFlat] = useState(false), f = home.featured[pick], full = !!f;
  const est = useMemo(() => f && estimateBuy(f.book.asks.slice(0, 40), STEPS[step], f.feeRate, f.feeExponent), [f, step]);
  const days = useMemo(() => Array.from({ length: 365 }, (_, i) => home.days[new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)]?.n ?? 0), [home.days]);
  const data: Data = useMemo(() => ({ days, p: f?.market.probability ?? 0, history: f?.history ?? [{ t: 0, p: 0 }, { t: 1, p: 0 }], book: f?.book ?? { bids: [{ price: .4, size: 1 }], asks: [{ price: .6, size: 1 }], at: "" }, eaten: est?.shares ?? 0 }), [days, f, est]);
  const first = useRef(data); first.current = data;
  useEffect(() => { if (scene.current) scene.current.setData(data); }, [data]);
  useEffect(() => {
    document.body.classList.add("journey"); const still = matchMedia("(prefers-reduced-motion:reduce)").matches, secs = [...root.current!.querySelectorAll<HTMLElement>("[data-k]")]; let gone = false;
    const copies = secs.map((s) => s.querySelector<HTMLElement>(".copy")!); let f0 = 0, raf = 0;
    // Each section holds still for a little over half its height, then hands its discs to the next one.
    const read = () => { let v = 0, local = 0; for (const s of secs) { const r = s.getBoundingClientRect(), k = +s.dataset.k!, next = +(s.dataset.next ?? k), p = -r.top / r.height; if (p >= 0) { const t = Math.min(1, Math.max(0, (p - .52) / .46)); v = k + (still ? Math.round(t) : t) * (next - k); local = Math.min(1, p / .6); } } return [v, local]; };
    const paint = (v: number) => { const i = Math.min(4, Math.floor(v)), m = v - i; if (a.current && b.current) { a.current.style.background = BG[i]; b.current.style.background = BG[i + 1]; const e = Math.min(1, Math.max(0, (m - .18) / .64)); b.current.style.clipPath = `circle(${(e * e * (3 - 2 * e) * 122).toFixed(2)}% at 62% 58%)`; }
      secs.forEach((s, n) => { const k = +s.dataset.k!, dist = Math.abs(v - k), o = Math.min(1, Math.max(0, 1.45 - dist * 4.6)); copies[n].style.opacity = String(o); copies[n].style.visibility = o < .02 ? "hidden" : "visible"; });
      const sc = scene.current; for (const [el, i] of [[tagA, 0], [tagB, 364]] as const) if (el.current) { const on = Math.abs(v - 3) < .06 && sc; el.current.style.opacity = on ? "1" : "0"; if (on) { const [x, y] = sc.where(i); el.current.style.transform = `translate(${Math.min(innerWidth - 90, Math.max(12, x - (i ? 40 : 8)))}px,${y + (innerWidth < 720 ? 16 : 34)}px)`; } } };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const [v, l] = read(); f0 = v; if (scene.current) { scene.current.target = v; scene.current.localTarget = l; } else paint(v); }); };
    onScroll(); paint(0); addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll);
    (async () => { try { await Promise.all([document.fonts.load('800 60px "Archivo Variable"'), document.fonts.load('700 20px "Archivo Variable"')]).catch(() => {}); const { Scene } = await import("./scene"); if (gone || !canvas.current) return; const s = new Scene(canvas.current, first.current, still); scene.current = s; const [v, l] = read(); s.target = v; s.localTarget = l; s.onFrame = paint;
      s.onHover = (i, x, y) => { const el = tip.current; if (!el) return; if (i === null) { el.style.opacity = "0"; return; } const k = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), h = home.days[k]; el.textContent = h ? `${nice(k)}: ${h.n} market${h.n > 1 ? "s" : ""} close. Busiest: ${h.top}` : `${nice(k)}: nothing closes`; el.style.opacity = "1"; el.style.transform = `translate(${Math.min(innerWidth - 270, Math.max(12, x - 125))}px,${Math.max(80, y - 84)}px)`; }; setReady(true); } catch (e) { console.error(e); setFlat(true); } })();
    void f0; return () => { gone = true; cancelAnimationFrame(raf); removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); scene.current?.destroy(); scene.current = null; document.body.classList.remove("journey"); };
  }, [home.days]);
  const busiest = Object.entries(home.days).sort((x, y) => y[1].n - x[1].n)[0], m = f?.market, [y] = m ? outcome(m) : ["Yes"], hist = f?.history;
  const picker = <div className="picks" role="group" aria-label="Choose a market">{home.featured.map((x, i) => <button key={x.market.id} aria-pressed={i === pick} onClick={() => setPick(i)}><Disc p={x.market.probability} /><span>{x.market.question}</span></button>)}</div>;
  return <><Header over /><main id="main" ref={root} className={`j${ready ? " ready" : ""}${flat ? " flat" : ""}`}>
    <div className="stage" aria-hidden><div ref={a} className="bg" /><div ref={b} className="bg" /><canvas ref={canvas} /></div>
    <Link ref={tip} href="/calendar" className="tip" tabIndex={-1} aria-hidden /><span ref={tagA} className="tag">{hist && <><b>{pct(hist[0].p)}</b>{d(hist[0].t)}</>}</span><span ref={tagB} className="tag"><b>{pct(m?.probability ?? null)}</b>now</span>
    <section data-k="0" data-next="1" className="s s0"><div className="copy"><h1>See what 2027 looks like, in live odds</h1><div><p>Real prices from prediction markets on crypto, AI, sports, the economy and more. Each disc is one day of the year.</p><Link className="btn main" href="/markets">Open markets</Link></div></div></section>
    <section data-k="1" data-next={full ? 2 : 5} className="s"><div className="copy"><h2>{home.markets ? `${home.markets.toLocaleString("en-US")} markets close during 2027` : "Every deadline in 2027, on one calendar"}</h2><p>The higher a day rises, the more markets stop trading on it.{busiest && ` The busiest is ${nice(busiest[0])}, with ${busiest[1].n.toLocaleString("en-US")}.`}</p><Link href="/calendar" className="btn">Open the calendar</Link></div></section>
    {full && m && <><section data-k="2" data-next="3" className="s"><div className="copy"><h2>The market says {pct(m.probability)}</h2><p>That's {Math.round(m.probability! * 100)} orange discs in every 100. People set this number by buying and selling with real money.</p>{picker}</div></section>
      <section data-k="3" data-next="4" className="s"><div className="copy"><h2>Watch opinion change</h2><p>{m.question} It stood at {pct(hist![0].p)} on {d(hist![0].t)} and is at {pct(m.probability)} now. The line follows real prices from that market.</p><Link href={marketHref(m.id)} className="btn">See the full history</Link></div></section>
      <section data-k="4" data-next="5" className="s"><div className="copy"><h2>Know the price before you trade</h2><p>Orange stacks are shares of {y} for sale and dark stacks are buyers. Spend more and the discs you'd buy lift off, cheapest first.</p><label htmlFor="spend">Spend <b>{usd(STEPS[step])}</b></label><input id="spend" type="range" min={0} max={STEPS.length - 1} value={step} aria-valuetext={usd(STEPS[step])} onChange={(e) => setStep(+e.target.value)} />
        {est && <p className="out">{est.filled ? "You pay" : `Only ${usd(est.spent)} is for sale here, at`} <b>{cents(est.average)}</b> a share on average. The first one costs {cents(f.book.asks[0].price)}.</p>}<p className="small">{m.question} Price before fees, from {providerName(m.provider)}'s order book.</p></div></section></>}
    <section data-k="5" className="s s5"><div className="copy"><h2>Follow the whole year from one screen</h2><p>Search every market, compare routes, save the ones you care about and check your positions.</p><Link className="btn main" href="/markets">Open markets</Link>
      {!!home.top.length && <ul>{home.top.slice(0, 5).map((t) => <li key={t.id}><Link href={marketHref(t.id)}><span>{t.title}{t.label && <em>{t.label}</em>}</span><b>{pct(t.probability)}</b></Link></li>)}</ul>}</div></section>
  </main><Footer /></>;
}
