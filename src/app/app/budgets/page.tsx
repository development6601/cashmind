import type { Metadata } from "next";
import { BudgetsPage } from "@/components/pages/finance";

export const metadata: Metadata = { title: "Budgets" };

export default function Page() {
  return <BudgetsPage />;
}
