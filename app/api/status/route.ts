import { json } from "@/lib/guard";
import { access, active } from "@/lib/providers";
import { tradingEnabled } from "@/lib/trading";
export async function GET() { return json({ enabled: active().map((a) => a.id), trading: tradingEnabled(), providers: access }, "public, s-maxage=60"); }
