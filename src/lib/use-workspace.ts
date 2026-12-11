"use client";

import { useDemoState } from "@/lib/demo-store";
import { selectWorkspace } from "@/lib/finance";
import { can } from "@/lib/permissions";
import { useSession } from "@/lib/session";
import type { Permission } from "@/types/demo";
import { useMemo } from "react";

export function useWorkspace() {
  const session = useSession();
  const state = useDemoState();
  const orgId = session?.organizationId ?? "";
  const userId = session?.id ?? "";
  const data = useMemo(() => selectWorkspace(state, orgId, userId), [state, orgId, userId]);
  const org = state.organizations.find((item) => item.id === orgId);
  const allow = (permission: Permission) =>
    session ? can(session.role, permission, state, orgId) : false;
  return { session, state, org, allow, ...data };
}
