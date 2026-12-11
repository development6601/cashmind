import type { Metadata } from "next";
import { InvoiceDetailPage } from "@/components/pages/billing";

export const metadata: Metadata = { title: "Invoice" };

export default function Page() {
  return <InvoiceDetailPage />;
}
