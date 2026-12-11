import type { Metadata } from "next";
import { DashboardPage } from "@/components/pages/overview";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <DashboardPage />;
}
