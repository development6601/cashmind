import type { Metadata } from "next";
import { RiskPage } from "@/components/pages/intelligence";

export const metadata: Metadata = { title: "Risk" };

export default function Page() {
  return <RiskPage />;
}
