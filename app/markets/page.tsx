import type { Metadata } from "next";
import { Page } from "@/components/shell";
import { Markets } from "@/components/markets";
export const metadata: Metadata = { title: "Markets", description: "Search and compare live prediction markets that close in 2027." };
export default () => <Page><Markets /></Page>;
