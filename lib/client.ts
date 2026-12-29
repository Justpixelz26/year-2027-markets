"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Index, Lite, Market } from "./types";
export const pct = (p: number | null) => (p === null ? "No quote" : p > 0 && p < 0.01 ? "<1%" : p < 1 && p > 0.99 ? ">99%" : `${Math.round(p * 100)}%`);
export const cents = (p: number | null) => (p === null ? "–" : `${(p * 100).toFixed(p * 100 % 1 > 0.04 && p * 100 % 1 < 0.96 ? 1 : 0)}¢`);
export const usd = (n: number | null, d = 0) => (n === null ? "Not available" : n >= 1e4 ? `$${new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n)}` : `$${n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`);
const NY = { timeZone: "America/New_York" } as const;
export const day = (iso: string | null, y = false) => (iso ? new Intl.DateTimeFormat("en-US", { ...NY, month: "short", day: "numeric", ...(y ? { year: "numeric" } : {}) }).format(Date.parse(iso) - 1000) : "Not available");
export const time = (iso: string | null) => (iso ? new Intl.DateTimeFormat("en-US", { ...NY, month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(Date.parse(iso)) + " ET" : "Not available");
export const ago = (iso: string, now: number) => { const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000)); return s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : `${Math.floor(s / 86400)} days ago`; };
export const marketHref = (id: string) => `/market/${id.replace(":", "/")}`;
export const providerName = (p: string) => ({ polymarket: "Polymarket", limitless: "Limitless", kalshi: "Kalshi" })[p] ?? p;

export async function get<T>(url: string): Promise<T> { const r = await fetch(url); const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error ?? "This could not be loaded. Check your connection and try again."); return j as T; }
/** Keeps the last good answer on screen when a refresh fails. Pauses while the tab is hidden. */
export function usePoll<T>(url: string | null, every: number) {
  const [data, set] = useState<T | null>(null), [error, fail] = useState<string | null>(null), n = useRef(0);
  const load = useCallback(async () => { if (!url) return; const me = ++n.current; try { const d = await get<T>(url); if (me === n.current) { set(d); fail(null); } } catch (e) { if (me === n.current) fail((e as Error).message); } }, [url]);
  useEffect(() => { set(null); fail(null); load(); if (!every) return; const t = setInterval(() => document.visibilityState === "visible" && load(), every); const v = () => document.visibilityState === "visible" && load(); document.addEventListener("visibilitychange", v); return () => { clearInterval(t); document.removeEventListener("visibilitychange", v); }; }, [load, every]);
  return { data, error, reload: load };
}
export const useSnapshot = () => usePoll<Index>("/api/index", 60_000);
export function useQuotes(ids: string[]) {
  const key = [...ids].sort().slice(0, 40).join(","), { data } = usePoll<{ markets: Market[]; at: string }>(key ? `/api/quotes?ids=${encodeURIComponent(key)}` : null, 20_000);
  return { map: new Map((data?.markets ?? []).map((m) => [m.id, m])), at: data?.at ?? null };
}
/** Newer numbers from a quote, laid over the market we already have. */
export const fresh = <T extends Lite>(m: T, q?: Market): T => (q ? { ...m, yesBid: q.yesBid, yesAsk: q.yesAsk, probability: q.probability, change24h: q.change24h, volume24h: q.volume24h ?? m.volume24h, status: q.status, result: q.result } : m);
export const no = (p: number | null) => (p === null ? null : Math.round((1 - p) * 1e4) / 1e4);
export const embedded = () => typeof window !== "undefined" && window.self !== window.top;

/* Watchlist: saved in this browser only. */
export interface Saved { id: string; p: number | null; at: string }
let cache: Saved[] | null = null; const none: Saved[] = [], subs = new Set<() => void>();
const read = (): Saved[] => { if (cache) return cache; try { const v = JSON.parse(localStorage.getItem("watch") ?? "[]"); cache = Array.isArray(v) ? v.filter((x) => typeof x?.id === "string") : []; } catch { cache = []; } return cache!; };
export function useWatch() {
  const list = useSyncExternalStore((f) => { subs.add(f); const s = () => { cache = null; f(); }; addEventListener("storage", s); return () => { subs.delete(f); removeEventListener("storage", s); }; }, read, () => none);
  return { list, has: (id: string) => list.some((s) => s.id === id), toggle: (id: string, p: number | null) => { cache = list.some((s) => s.id === id) ? list.filter((s) => s.id !== id) : [...list, { id, p, at: new Date().toISOString() }]; try { localStorage.setItem("watch", JSON.stringify(cache)); } catch { /* private window: kept until the tab closes */ } subs.forEach((f) => f()); } };
}
export function useNow(ms = 30_000) { const [n, s] = useState(0); useEffect(() => { s(Date.now()); const t = setInterval(() => s(Date.now()), ms); return () => clearInterval(t); }, [ms]); return n; }
