import type { Metadata } from "next";
import { NotificationsPage } from "@/components/pages/settings";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return <NotificationsPage />;
}
