import type { Metadata } from "next";
import { AccountsPage } from "@/components/pages/finance";

export const metadata: Metadata = { title: "Bank accounts" };

export default function Page() {
  return <AccountsPage />;
}
