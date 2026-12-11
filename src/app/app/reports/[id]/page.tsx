import type { Metadata } from "next";
import { ReportViewerPage } from "@/components/pages/reporting";

export const metadata: Metadata = { title: "Report" };

export default function Page() {
  return <ReportViewerPage />;
}
