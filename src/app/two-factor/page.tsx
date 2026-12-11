import type { Metadata } from "next";
import { TwoFactorPage } from "@/components/pages/access";

export const metadata: Metadata = { title: "Two-factor" };

export default function Page() {
  return <TwoFactorPage />;
}
