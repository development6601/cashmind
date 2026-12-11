import type { Metadata } from "next";
import { AdminUsersPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Users" };

export default function Page() {
  return <AdminUsersPage />;
}
