import type { Metadata } from "next";
import { AdminDashboardPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Platform" };

export default function Page() {
  return <AdminDashboardPage />;
}
