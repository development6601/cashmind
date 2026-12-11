import type { Metadata } from "next";
import { PaymentLinksPage } from "@/components/pages/billing";

export const metadata: Metadata = { title: "Payment links" };

export default function Page() {
  return <PaymentLinksPage />;
}
