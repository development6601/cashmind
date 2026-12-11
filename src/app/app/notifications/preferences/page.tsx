import type { Metadata } from "next";
import { PreferencesPage } from "@/components/pages/settings";

export const metadata: Metadata = { title: "Notification settings" };

export default function Page() {
  return <PreferencesPage />;
}
