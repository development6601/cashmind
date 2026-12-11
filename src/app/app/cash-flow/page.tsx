import type { Metadata } from "next";
import { CashFlowPage } from "@/components/pages/finance";

export const metadata: Metadata = { title: "Cash flow" };

export default function Page() {
  return <CashFlowPage />;
}
