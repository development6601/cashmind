import type { Metadata } from "next";
import { SupportTicketsPage } from "@/components/pages/support";

export const metadata: Metadata = { title: "Support tickets" };

export default function Page() {
  return <SupportTicketsPage />;
}
