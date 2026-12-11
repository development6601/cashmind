import type { Metadata } from "next";
import { OrgSettingsPage } from "@/components/pages/settings";

export const metadata: Metadata = { title: "Company settings" };

export default function Page() {
  return <OrgSettingsPage />;
}
