"use client";
import { useEffect, useRef, useState } from "react";
import type { Point } from "@/lib/types";
const R: [string, number][] = [["1 week", 7], ["1 month", 30], ["3 months", 91], ["All", 0]];
export function Chart({ points, live, height = 320, simple }: { points: Point[]; live: number | null; height?: number; simple?: boolean }) {
  const box = useRef<HTMLDivElement>(null), series = useRef<{ update(p: { time: never; value: number }): void } | null>(null), [days, setDays] = useState(0);
  const cut = days ? points.filter((p) => p.t > points[points.length - 1].t - days * 86400) : points;
  useEffect(() => { let gone = false, off = () => {}; (async () => {
    const { createChart, AreaSeries, ColorType } = await import("lightweight-charts"); if (gone || !box.current) return;
    const c = createChart(box.current, { autoSize: true, layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#6B7078", fontFamily: "Geist Variable, sans-serif", fontSize: 12 }, grid: { vertLines: { visible: false }, horzLines: { color: "#EEF0F2" } }, rightPriceScale: { borderVisible: false }, handleScale: !simple, timeScale: { borderColor: "#E6E8EB", timeVisible: days === 7 }, handleScroll: simple ? false : { vertTouchDrag: false }, crosshair: { vertLine: { color: "#0B0C0E", labelBackgroundColor: "#0B0C0E" }, horzLine: { color: "#0B0C0E", labelBackgroundColor: "#0B0C0E" } } });
    const s = c.addSeries(AreaSeries, { lineColor: "#08774A", lineWidth: 2, topColor: "#08774A2E", bottomColor: "#08774A00", priceFormat: { type: "custom", minMove: 0.1, formatter: (v: number) => `${v.toFixed(v < 10 ? 1 : 0)}%` } });
    s.setData(cut.map((p) => ({ time: p.t as never, value: p.p * 100 }))); c.timeScale().fitContent(); series.current = s as never; off = () => { series.current = null; c.remove(); };
  })(); return () => { gone = true; off(); }; }, [points, days]); // eslint-disable-line
  useEffect(() => { const last = points[points.length - 1]; if (live !== null && last) try { series.current?.update({ time: Math.max(last.t, Math.floor(Date.now() / 60000) * 60) as never, value: live * 100 }); } catch { /* older than the chart */ } }, [live, points]);
  const a = cut[0]?.p, b = cut[cut.length - 1]?.p;
  return <><div ref={box} style={{ height }} role="img" aria-label={a !== undefined ? `Chance moved from ${Math.round(a * 100)}% to ${Math.round(b * 100)}% over the period shown` : "Price history"} />{!simple && <div className="chips" role="group" aria-label="Chart period" style={{ marginTop: ".5rem" }}>{R.map(([t, d]) => <button key={t} className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>{t}</button>)}</div>}</>;
}
