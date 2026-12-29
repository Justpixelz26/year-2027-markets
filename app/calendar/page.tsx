import type { Metadata } from "next";
import { Page } from "@/components/shell";
import { Calendar } from "@/components/calendar";
export const metadata: Metadata = { title: "Calendar", description: "Every 2027 market by the day trading closes." };
export default () => <Page><Calendar /></Page>;
