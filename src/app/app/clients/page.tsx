import type { Metadata } from "next";
import { ClientsPage } from "@/components/pages/billing";

export const metadata: Metadata = { title: "Clients" };

export default function Page() {
  return <ClientsPage />;
}
