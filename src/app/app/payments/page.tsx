import type { Metadata } from "next";
import { PaymentsPage } from "@/components/pages/billing";

export const metadata: Metadata = { title: "Payments" };

export default function Page() {
  return <PaymentsPage />;
}
