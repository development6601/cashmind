import type { Metadata } from "next";
import { AdminSubscriptionsPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Subscriptions" };

export default function Page() {
  return <AdminSubscriptionsPage />;
}
