import type { Metadata } from "next";
import { TransactionDetailPage } from "@/components/pages/finance";

export const metadata: Metadata = { title: "Transaction" };

export default function Page() {
  return <TransactionDetailPage />;
}
