import type { Metadata } from "next";
import { HealthPage } from "@/components/pages/overview";

export const metadata: Metadata = { title: "Financial health" };

export default function Page() {
  return <HealthPage />;
}
