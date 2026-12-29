import type { Metadata } from "next";
import { Page } from "@/components/shell";
import { Watchlist } from "@/components/saved";
export const metadata: Metadata = { title: "Watchlist", description: "Markets you saved in this browser." };
export default () => <Page><Watchlist /></Page>;
