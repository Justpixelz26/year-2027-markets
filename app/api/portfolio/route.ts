import { isAddress, json, limited, tooMany } from "@/lib/guard";
import { jupiterPortfolio } from "@/lib/providers/jupiter";
export const maxDuration = 30;
export async function GET(req: Request) {
  if (limited(req, "portfolio", 12)) return tooMany();
  const w = new URL(req.url).searchParams.get("wallet"); if (!isAddress(w)) return json({ error: "That is not a Solana address." }, "no-store", 400);
  try { return json({ ...(await jupiterPortfolio(w)), at: new Date().toISOString() }, "private, no-store"); }
  catch (e) { console.error("portfolio", e); return json({ error: "Jupiter did not answer, so your positions can't be shown right now. They are not affected." }, "no-store", 502); }
}
