import type { Metadata } from "next";
import { AdminAnnouncementsPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Announcements" };

export default function Page() {
  return <AdminAnnouncementsPage />;
}
