"use client";
import { useEffect, useRef, useState } from "react";
import type { Point } from "@/lib/types";
const R: [string, number][] = [["1 week", 7], ["1 month", 30], ["3 months", 91], ["All", 0]];
export function Chart({ points, live }: { points: Point[]; live: number | null }) {
  const box = useRef<HTMLDivElement>(null), series = useRef<{ update(p: { time: never; value: number }): void } | null>(null), [days, setDays] = useState(0);
  const cut = days ? points.filter((p) => p.t > points[points.length - 1].t - days * 86400) : points;
  useEffect(() => { let gone = false, off = () => {}; (async () => {
    const { createChart, AreaSeries, ColorType } = await import("lightweight-charts"); if (gone || !box.current) return;
    const c = createChart(box.current, { autoSize: true, layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#48646A", fontFamily: "Archivo Variable, sans-serif", fontSize: 12 }, grid: { vertLines: { visible: false }, horzLines: { color: "#DDE6E5" } }, rightPriceScale: { borderVisible: false }, timeScale: { borderColor: "#C8D4D3", timeVisible: days === 7 }, handleScroll: { vertTouchDrag: false }, crosshair: { vertLine: { color: "#08282D", labelBackgroundColor: "#08282D" }, horzLine: { color: "#08282D", labelBackgroundColor: "#08282D" } } });
    const s = c.addSeries(AreaSeries, { lineColor: "#FF5A1F", lineWidth: 2, topColor: "#FF5A1F33", bottomColor: "#FF5A1F05", priceFormat: { type: "custom", minMove: 0.1, formatter: (v: number) => `${v.toFixed(1)}%` } });
    s.setData(cut.map((p) => ({ time: p.t as never, value: p.p * 100 }))); c.timeScale().fitContent(); series.current = s as never; off = () => { series.current = null; c.remove(); };
  })(); return () => { gone = true; off(); }; }, [points, days]); // eslint-disable-line
  useEffect(() => { const last = points[points.length - 1]; if (live !== null && last) try { series.current?.update({ time: Math.max(last.t, Math.floor(Date.now() / 60000) * 60) as never, value: live * 100 }); } catch { /* older than the chart */ } }, [live, points]);
  const a = cut[0]?.p, b = cut[cut.length - 1]?.p;
  return <><div ref={box} style={{ height: 320 }} role="img" aria-label={a !== undefined ? `Chance moved from ${Math.round(a * 100)}% to ${Math.round(b * 100)}% over the period shown` : "Price history"} /><div className="chips" role="group" aria-label="Chart period" style={{ marginTop: ".5rem" }}>{R.map(([t, d]) => <button key={t} className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>{t}</button>)}</div></>;
}
