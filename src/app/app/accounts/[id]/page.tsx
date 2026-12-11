import type { Metadata } from "next";
import { AccountDetailPage } from "@/components/pages/finance";

export const metadata: Metadata = { title: "Account" };

export default function Page() {
  return <AccountDetailPage />;
}
