import type { Metadata } from "next";
import { TeamPage } from "@/components/pages/settings";

export const metadata: Metadata = { title: "Team" };

export default function Page() {
  return <TeamPage />;
}
