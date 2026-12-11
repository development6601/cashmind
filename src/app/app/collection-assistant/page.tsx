import type { Metadata } from "next";
import { CollectionAssistantPage } from "@/components/pages/intelligence";

export const metadata: Metadata = { title: "Collection assistant" };

export default function Page() {
  return <CollectionAssistantPage />;
}
