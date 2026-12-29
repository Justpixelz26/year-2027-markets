import { unstable_cache } from "next/cache";
import { toIndex } from "./lite";
import { buildSnapshot } from "./snapshot";
/** One shared copy of the market list for every page. If a refresh fails, the last good copy stays. */
export const getIndex = unstable_cache(async () => toIndex(await buildSnapshot()), ["index-v3"], { revalidate: 240 });
