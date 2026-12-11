import type { Metadata } from "next";
import { CollectionsPage } from "@/components/pages/billing";

export const metadata: Metadata = { title: "Collections" };

export default function Page() {
  return <CollectionsPage />;
}
