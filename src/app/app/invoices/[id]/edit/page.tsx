import type { Metadata } from "next";
import { InvoiceFormPage } from "@/components/pages/billing";

export const metadata: Metadata = { title: "Edit invoice" };

export default function Page() {
  return <InvoiceFormPage />;
}
