import type { Metadata } from "next";
import { Page } from "@/components/shell";
import { CompareView } from "@/components/compare";
export const metadata: Metadata = { title: "Compare", description: "The same contract on different routes, with live prices and depth." };
export default () => <Page><CompareView /></Page>;
