import type { Metadata } from "next";
import { Page } from "@/components/shell";
import { Markets } from "@/components/markets";
export const metadata: Metadata = { title: "Markets", description: "Live crypto prediction markets that close in 2027, plus sports, AI, the economy and more." };
export default () => <Page><Markets /></Page>;
