import type { Metadata } from "next";
import { Detail } from "@/components/detail";
import { Page } from "@/components/shell";
import { adapterFor } from "@/lib/providers";
type P = { params: Promise<{ provider: string; id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { provider, id } = await params, a = adapterFor(`${provider}:${id}`); const m = a ? await a.adapter.detail(a.externalId).catch(() => null) : null; return { title: m?.question ?? "Market" }; }
export default async function P({ params }: P) { const { provider, id } = await params; return <Page><Detail id={`${provider}:${decodeURIComponent(id)}`} /></Page>; }
