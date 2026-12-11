import type { Metadata } from "next";
import { ExpensesPage } from "@/components/pages/finance";

export const metadata: Metadata = { title: "Expenses" };

export default function Page() {
  return <ExpensesPage />;
}
