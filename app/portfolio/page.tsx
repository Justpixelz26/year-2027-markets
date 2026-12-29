import type { Metadata } from "next";
import { Page } from "@/components/shell";
import { Portfolio } from "@/components/portfolio";
export const metadata: Metadata = { title: "Portfolio", description: "Your Jupiter prediction positions, read from your wallet address." };
export default () => <Page><Portfolio /></Page>;
