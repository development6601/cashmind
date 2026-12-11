import { AdminShell } from "@/components/app/AppShell";
import type { ReactNode } from "react";

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
