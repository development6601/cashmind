import type { Metadata } from "next";
import { ExpenseDetailPage } from "@/components/pages/finance";

export const metadata: Metadata = { title: "Expense" };

export default function Page() {
  return <ExpenseDetailPage />;
}
