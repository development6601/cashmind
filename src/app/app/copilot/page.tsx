import type { Metadata } from "next";
import { CopilotPage } from "@/components/pages/intelligence";

export const metadata: Metadata = { title: "Finance copilot" };

export default function Page() {
  return <CopilotPage />;
}
