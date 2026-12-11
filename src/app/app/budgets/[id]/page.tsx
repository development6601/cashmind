import type { Metadata } from "next";
import { BudgetDetailPage } from "@/components/pages/finance";

export const metadata: Metadata = { title: "Budget" };

export default function Page() {
  return <BudgetDetailPage />;
}
