import type { Metadata } from "next";
import { OverduePage } from "@/components/pages/billing";

export const metadata: Metadata = { title: "Overdue invoices" };

export default function Page() {
  return <OverduePage />;
}
