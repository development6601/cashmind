import type { Metadata } from "next";
import { AdminBillingPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Platform billing" };

export default function Page() {
  return <AdminBillingPage />;
}
