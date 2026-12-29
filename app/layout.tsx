import "@fontsource-variable/geist/wght.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { WalletProvider } from "@/components/wallet";
import { brand } from "@/lib/brand";
export const metadata: Metadata = { metadataBase: new URL(brand.url), title: { default: `${brand.name}: live crypto odds for the year ahead`, template: `%s | ${brand.name}` }, description: brand.description, openGraph: { type: "website", title: `${brand.name}: live crypto odds for the year ahead`, description: brand.description }, twitter: { card: "summary_large_image" } };
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };
export default function Root({ children }: { children: React.ReactNode }) { return <html lang="en"><body><WalletProvider>{children}</WalletProvider></body></html>; }
