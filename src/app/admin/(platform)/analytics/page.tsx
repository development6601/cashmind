import type { Metadata } from "next";
import { AdminAnalyticsPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Analytics" };

export default function Page() {
  return <AdminAnalyticsPage />;
}
