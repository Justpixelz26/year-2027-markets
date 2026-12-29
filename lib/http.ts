/**
 * Read-only JSON client: timeout, exponential backoff, and one shared request per URL in flight.
 * Answers are kept in memory for `ttl` seconds and then thrown away, so an old price is never served as a new one.
 */
const kept = new Map<string, { until: number; data: unknown }>();
const inflight = new Map<string, Promise<unknown>>();
export class UpstreamError extends Error {
  status: number;
  constructor(status: number, host: string) { super(`${host} answered ${status}`); this.status = status; }
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function getJson(url: string, opts: { ttl?: number; timeout?: number; tries?: number; headers?: Record<string, string> } = {}): Promise<unknown> {
  const old = kept.get(url); if (old && old.until > Date.now()) return Promise.resolve(old.data);
  const hit = inflight.get(url);
  if (hit) return hit;
  const run = (async () => {
    const { ttl = 30, timeout = 12000, tries = 3 } = opts;
    let last: unknown;
    for (let i = 0; i < tries; i++) {
      try {
        const res = await fetch(url, { headers: { accept: "application/json", ...opts.headers }, signal: AbortSignal.timeout(timeout), cache: "no-store" });
        if (res.ok) {
          const data = await res.json(), size = Number(res.headers.get("content-length") ?? 0);
          if (ttl > 0 && size < 1e6) { if (kept.size > 300) { const now = Date.now(); for (const [k, v] of kept) if (v.until < now) kept.delete(k); if (kept.size > 300) kept.clear(); } kept.set(url, { until: Date.now() + ttl * 1000, data }); }
          return data;
        }
        last = new UpstreamError(res.status, new URL(url).hostname);
        if (res.status < 500 && res.status !== 429) throw last;
        const after = Number(res.headers.get("retry-after"));
        if (after > 0 && after < 10) await wait(after * 1000);
      } catch (e) {
        if (e instanceof UpstreamError && e.status < 500 && e.status !== 429) throw e;
        last = e;
      }
      if (i < tries - 1) await wait(300 * 2 ** i + Math.random() * 150);
    }
    throw last;
  })().finally(() => inflight.delete(url));
  inflight.set(url, run);
  return run;
}

/* Coercion: anything malformed becomes null instead of a made-up value. */
export const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
export const arr = (v: unknown): unknown[] => {
  if (Array.isArray(v)) return v;
  if (typeof v === "string") { try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch { return []; } }
  return [];
};
export const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : null);
export const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
export const money = (v: unknown): number | null => { const n = num(v); return n !== null && n >= 0 ? n : null; };
export const price = (v: unknown): number | null => { const n = num(v); return n !== null && n >= 0 && n <= 1 ? n : null; };
export const iso = (v: unknown): string | null => {
  if (v === null || v === undefined || v === "") return null;
  const d = new Date(typeof v === "string" && /^\d{4}-\d\d-\d\d \d/.test(v) ? v.replace(" ", "T").replace(/\+00$/, "Z") : (v as string | number));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
export const httpsUrl = (v: unknown): string | null => { const s = str(v); return s && /^https:\/\//.test(s) ? s : null; };
export const plain = (v: unknown): string | null => {
  const s = str(v); if (!s) return null;
  return s.replace(/<br\s*\/?>|<\/p>|<\/li>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, "\n\n").trim();
};
