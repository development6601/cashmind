import type { Metadata } from "next";
import { AdminOrgsPage } from "@/components/pages/platform";

export const metadata: Metadata = { title: "Organizations" };

export default function Page() {
  return <AdminOrgsPage />;
}
