import { Journey } from "@/components/journey/journey";
import { buildHome, type Home } from "@/lib/home";
export const revalidate = 600; export const maxDuration = 60;
const empty: Home = { generatedAt: null, markets: 0, events: 0, volume: null, days: {}, featured: [], top: [] };
// If a refresh fails, the previous page stays up. Only a first build without any provider shows the version without numbers.
export default async function Home() { let home = empty; try { home = await buildHome(); } catch (e) { if (process.env.NEXT_PHASE !== "phase-production-build") throw e; } return <Journey home={home} />; }
