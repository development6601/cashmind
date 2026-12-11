import type { Metadata } from "next";
import { SubscriptionPage } from "@/components/pages/settings";

export const metadata: Metadata = { title: "Subscription" };

export default function Page() {
  return <SubscriptionPage />;
}
