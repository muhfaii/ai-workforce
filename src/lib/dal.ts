import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getPersona } from "@/lib/session";

// This is the real authorization boundary — proxy.ts is optimistic only.
export const requireHr = cache(async () => {
  const persona = await getPersona();
  if (!persona) redirect("/");
  if (persona.role !== "HR") redirect("/branch");
  return persona;
});

// Returns the branch manager's own branchId — every query for this persona
// must filter by it. This is a security boundary, not just nav-hiding.
export const requireBranchManager = cache(async () => {
  const persona = await getPersona();
  if (!persona) redirect("/");
  if (persona.role !== "BRANCH_MANAGER") redirect("/hr");
  return persona;
});
