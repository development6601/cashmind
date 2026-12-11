import type { Metadata } from "next";
import { AutomationPage } from "@/components/pages/billing";

export const metadata: Metadata = { title: "Email automation" };

export default function Page() {
  return <AutomationPage />;
}
