import type { Metadata } from "next";
import { AdminAuditPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Platform audit" };

export default function Page() {
  return <AdminAuditPage />;
}
