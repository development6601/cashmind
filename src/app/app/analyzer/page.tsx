import type { Metadata } from "next";
import { AnalyzerPage } from "@/components/pages/intelligence";

export const metadata: Metadata = { title: "Health analyzer" };

export default function Page() {
  return <AnalyzerPage />;
}
