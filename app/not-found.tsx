import Link from "next/link";
import { Page } from "@/components/shell";
export default () => <Page><h1>This page doesn't exist</h1><p style={{ margin: "1rem 0 1.5rem" }}>The link may be old, or the market may have moved.</p><Link className="btn main" href="/markets">Browse markets</Link></Page>;
