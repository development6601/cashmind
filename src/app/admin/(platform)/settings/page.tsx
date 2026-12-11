import type { Metadata } from "next";
import { AdminSettingsPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Global settings" };

export default function Page() {
  return <AdminSettingsPage />;
}
