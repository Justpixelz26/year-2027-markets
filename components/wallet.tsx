"use client";
import { getWallets } from "@wallet-standard/app";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { get } from "@/lib/client";
// Uses the Solana Wallet Standard directly, so Phantom, Solflare and every other compatible wallet appear by themselves.
type W = ReturnType<ReturnType<typeof getWallets>["get"]>[number];
type Account = W["accounts"][number];
interface Ctx { address: string | null; account: Account | null; wallet: W | null; open: () => void; disconnect: () => void }
const C = createContext<Ctx>({ address: null, account: null, wallet: null, open() {}, disconnect() {} });
export const useWallet = () => useContext(C);
export const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
const usable = (w: W) => w.chains.some((c) => c.startsWith("solana:")) && "standard:connect" in w.features;
const remember = (n: string | null) => { try { n ? localStorage.setItem("wallet", n) : localStorage.removeItem("wallet"); } catch { /* not saved */ } };
export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<W[]>([]), [wallet, setWallet] = useState<W | null>(null), [account, setAccount] = useState<Account | null>(null), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState<string | null>(null), [bal, setBal] = useState<{ sol: number | null; usdc: number | null } | null>(null), [here, setHere] = useState("");
  const ref = useRef<HTMLDialogElement>(null), tried = useRef(false);
  const connect = useCallback(async (w: W, silent = false) => {
    setError(null); if (!silent) setBusy(w.name);
    try { const f = w.features["standard:connect"] as { connect(o?: { silent?: boolean }): Promise<{ accounts: readonly Account[] }> }; const { accounts } = await f.connect(silent ? { silent: true } : undefined); const a = accounts.find((a) => a.chains.some((c) => c.startsWith("solana:"))); if (a) { setWallet(w); setAccount(a); remember(w.name); if (!silent) ref.current?.close(); } else if (!silent) setError(`${w.name} shared no Solana account. Open the wallet, pick one, then try again.`); }
    catch { if (!silent) setError(`${w.name} did not connect. Unlock it and approve the request, then try again.`); } finally { setBusy(null); }
  }, []);
  useEffect(() => { setHere(location.href); const s = getWallets(), up = () => setList(s.get().filter(usable)); up(); const a = s.on("register", up), b = s.on("unregister", up); return () => { a(); b(); }; }, []);
  // Quietly restores a wallet this visitor connected before. A first visit never triggers a request.
  useEffect(() => { if (tried.current || account) return; let n: string | null = null; try { n = localStorage.getItem("wallet"); } catch { /* none */ } const w = n && list.find((w) => w.name === n); if (w) { tried.current = true; connect(w, true); } }, [list, account, connect]);
  useEffect(() => { const f = wallet?.features["standard:events"] as { on(e: "change", cb: (p: { accounts?: readonly Account[] }) => void): () => void } | undefined; return f?.on("change", (p) => { if (p.accounts) { const a = p.accounts[0] ?? null; setAccount(a); if (!a) setWallet(null); } }); }, [wallet]);
  useEffect(() => { setBal(null); if (account) get<typeof bal>(`/api/balance?wallet=${account.address}`).then(setBal).catch(() => setBal({ sol: null, usdc: null })); }, [account]);
  const disconnect = () => { (wallet?.features["standard:disconnect"] as { disconnect(): Promise<void> } | undefined)?.disconnect().catch(() => {}); setWallet(null); setAccount(null); remember(null); ref.current?.close(); };
  const amt = (n: number | null | undefined, d: number) => (n === undefined ? "Loading" : n === null ? "Not available" : n.toLocaleString("en-US", { maximumFractionDigits: d }));
  return <C.Provider value={{ address: account?.address ?? null, account, wallet, open: () => { setError(null); ref.current?.showModal(); }, disconnect }}>{children}
    <dialog ref={ref} aria-labelledby="wt" onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="bar" style={{ justifyContent: "space-between" }}><h2 id="wt">{account ? "Your wallet" : "Connect a wallet"}</h2><button className="star" aria-label="Close" onClick={() => ref.current?.close()}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
      {account ? <><dl className="dl" style={{ marginTop: "1rem" }}><dt>Wallet</dt><dd>{wallet?.name}</dd><dt>SOL</dt><dd>{amt(bal?.sol, 4)}</dd><dt>USDC</dt><dd>{amt(bal?.usdc, 2)}</dd></dl><p className="small" style={{ overflowWrap: "anywhere", margin: "1rem 0" }}>{account.address}</p><div className="bar"><a className="btn" href={`https://solscan.io/account/${account.address}`} target="_blank" rel="noreferrer">View on Solscan</a><button className="btn" onClick={disconnect}>Disconnect</button></div></>
        : <><p className="muted" style={{ marginTop: ".6rem" }}>This shares your public address so your positions can be shown. It can't move funds, and we never ask for a seed phrase.</p>
          {list.map((w) => <button key={w.name} className="wbtn" disabled={!!busy} onClick={() => connect(w)}><img src={w.icon} alt="" />{busy === w.name ? `Waiting for ${w.name}` : w.name}</button>)}
          {!list.length && <><p style={{ marginTop: "1rem" }}>No Solana wallet was found in this browser. On a phone, open this page inside your wallet app:</p><a className="wbtn" href={`https://phantom.app/ul/browse/${encodeURIComponent(here)}?ref=${encodeURIComponent(here)}`}>Open in Phantom</a><a className="wbtn" href={`https://solflare.com/ul/v1/browse/${encodeURIComponent(here)}?ref=${encodeURIComponent(here)}`}>Open in Solflare</a></>}
          {error && <p className="note warn" role="alert" style={{ marginTop: "1rem" }}>{error}</p>}</>}
    </dialog></C.Provider>;
}
export function WalletButton() { const w = useWallet(); return <button className="btn" onClick={w.open}>{w.address ? short(w.address) : "Connect"}</button>; }
