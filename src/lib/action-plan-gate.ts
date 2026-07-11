import { prisma } from "@/lib/prisma";

// Action Plan is a Phase 2 capability, gated behind Skill Radar confidence
// (PRD Section 1). Proxy for "Skill Radar has reached enough confidence
// network-wide": at least one Confirmed finding exists to act on.
export async function isActionPlanUnlocked(): Promise<boolean> {
  const confirmedCount = await prisma.skillGapFinding.count({
    where: { confidenceTier: "CONFIRMED" },
  });
  return confirmedCount > 0;
}
