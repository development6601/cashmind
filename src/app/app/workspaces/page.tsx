import type { Metadata } from "next";
import { WorkspacesPage } from "@/components/pages/settings";

export const metadata: Metadata = { title: "Workspaces" };

export default function Page() {
  return <WorkspacesPage />;
}
