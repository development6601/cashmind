import type { Metadata } from "next";
import { AdminTicketsPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Support tickets" };

export default function Page() {
  return <AdminTicketsPage />;
}
