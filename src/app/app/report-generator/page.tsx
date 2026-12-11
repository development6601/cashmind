import type { Metadata } from "next";
import { ReportGeneratorPage } from "@/components/pages/intelligence";

export const metadata: Metadata = { title: "Report generator" };

export default function Page() {
  return <ReportGeneratorPage />;
}
