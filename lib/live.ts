"use client";
import { useEffect, useState } from "react";
import { get } from "./client";
import type { Book, Level } from "./types";
/** Polymarket's public market stream, straight from the browser. Falls back to polling when it can't connect. */
export function useLiveBook(id: string, token: string | null, start: Book | null, open: boolean) {
  const [book, setBook] = useState(start), [mode, setMode] = useState<"connecting" | "live" | "polling">("connecting");
  useEffect(() => { setBook(start); }, [start]);
  useEffect(() => {
    if (!open || !token) return;
    let ws: WebSocket | null = null, ping: ReturnType<typeof setInterval>, again: ReturnType<typeof setTimeout>, poll: ReturnType<typeof setInterval> | null = null, tries = 0, done = false, frame = 0;
    const bids = new Map<number, number>(), asks = new Map<number, number>();
    const list = (m: Map<number, number>, dir: number): Level[] => [...m].map(([price, size]) => ({ price, size })).sort((a, b) => dir * (a.price - b.price));
    const show = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; setBook({ bids: list(bids, -1), asks: list(asks, 1), at: new Date().toISOString() }); }); };
    const fallback = () => { if (poll || done) return; setMode("polling"); const f = () => document.visibilityState === "visible" && get<{ book: Book | null }>(`/api/book?id=${encodeURIComponent(id)}`).then((r) => r.book && setBook(r.book)).catch(() => {}); poll = setInterval(f, 10_000); f(); };
    const connect = () => {
      try { ws = new WebSocket("wss://ws-subscriptions-clob.polymarket.com/ws/market"); } catch { return fallback(); }
      ws.onopen = () => { ws!.send(JSON.stringify({ assets_ids: [token], type: "market" })); ping = setInterval(() => ws?.readyState === 1 && ws.send("PING"), 10_000); };
      ws.onmessage = (e) => {
        if (typeof e.data !== "string" || e.data === "PONG") return; let msgs: unknown; try { msgs = JSON.parse(e.data); } catch { return; }
        for (const m of (Array.isArray(msgs) ? msgs : [msgs]) as Record<string, any>[]) {
          if (m?.event_type === "book" && m.asset_id === token) { for (const [k, map] of [["bids", bids], ["asks", asks]] as const) { map.clear(); for (const l of m[k] ?? []) { const p = +l.price, s = +l.size; if (p > 0 && p < 1 && s > 0) map.set(p, s); } } }
          else if (m?.event_type === "price_change") { for (const c of m.price_changes ?? []) if (c.asset_id === token) { const map = c.side === "BUY" ? bids : asks, p = +c.price, s = +c.size; if (!(p > 0 && p < 1)) continue; s > 0 ? map.set(p, s) : map.delete(p); } }
          else continue;
          tries = 0; if (poll) { clearInterval(poll); poll = null; } setMode("live"); show();
        }
      };
      ws.onclose = () => { clearInterval(ping); if (done) return; if (++tries >= 2) fallback(); again = setTimeout(connect, Math.min(60_000, 1000 * 2 ** tries)); };
    };
    connect();
    return () => { done = true; clearInterval(ping); clearTimeout(again); if (poll) clearInterval(poll); cancelAnimationFrame(frame); ws?.close(); };
  }, [id, token, open]);
  return { book, mode };
}
