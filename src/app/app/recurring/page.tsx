import type { Metadata } from "next";
import { RecurringPage } from "@/components/pages/billing";

export const metadata: Metadata = { title: "Recurring payments" };

export default function Page() {
  return <RecurringPage />;
}
