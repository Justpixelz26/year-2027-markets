import { eligibility } from "@/lib/eligibility";
import { json } from "@/lib/guard";
export async function GET(req: Request) { return json(eligibility(req.headers.get("x-vercel-ip-country"), req.headers.get("x-vercel-ip-country-region")), "private, no-store"); }
