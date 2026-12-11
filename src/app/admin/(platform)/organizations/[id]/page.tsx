import type { Metadata } from "next";
import { AdminOrgDetailPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Organization" };

export default function Page() {
  return <AdminOrgDetailPage />;
}
