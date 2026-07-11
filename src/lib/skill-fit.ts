import { ClarityTier } from "@/generated/prisma/enums";

// A rollup on top of Skill Radar's per-skill confidence tiers, answering
// the CHRO-level question "how many people need reskilling vs. are fine"
// — which the raw tier badges don't answer directly, since a tier describes
// confidence in one finding, not a person's overall status.
export type SkillFitStatus =
  | "NEEDS_RESKILLING"
  | "NEEDS_VERIFICATION"
  | "NOT_ENOUGH_DATA"
  | "SKILL_FIT";

export const SKILL_FIT_STATUS_LABEL: Record<SkillFitStatus, string> = {
  NEEDS_RESKILLING: "Needs reskilling",
  NEEDS_VERIFICATION: "Needs verification",
  NOT_ENOUGH_DATA: "Not enough data",
  SKILL_FIT: "Skill-fit",
};

export const SKILL_FIT_STATUS_ORDER: SkillFitStatus[] = [
  "NEEDS_RESKILLING",
  "NEEDS_VERIFICATION",
  "NOT_ENOUGH_DATA",
  "SKILL_FIT",
];

// Deliberately no color here — per the product's locked rule, color only
// ever encodes confidence (ClarityBadge) or human-review-needed
// (ReviewCallout). This is a third, distinct signal, so it stays neutral
// and is distinguished by icon/label only (same precedent as the roadmap
// build-status pills).
export function computeSkillFitStatus(
  branchFoundationMet: boolean,
  findingTiers: ClarityTier[]
): SkillFitStatus {
  if (!branchFoundationMet) return "NOT_ENOUGH_DATA";
  if (findingTiers.some((t) => t === "CONFIRMED" || t === "LIKELY")) {
    return "NEEDS_RESKILLING";
  }
  if (findingTiers.some((t) => t === "POSSIBLE")) return "NEEDS_VERIFICATION";
  // No CONFIRMED/LIKELY/POSSIBLE findings. Zero findings at all means this
  // branch's Skill Radar looked and found nothing to flag — skill-fit.
  // Findings that exist but are all NO_DATA_YET mean it looked and couldn't
  // tell — not the same claim, so it stays "not enough data".
  if (findingTiers.length === 0) return "SKILL_FIT";
  return "NOT_ENOUGH_DATA";
}

export interface SkillFitSummary {
  needsReskilling: number;
  needsVerification: number;
  notEnoughData: number;
  skillFit: number;
  total: number;
}

export function summarizeSkillFitStatuses(statuses: SkillFitStatus[]): SkillFitSummary {
  return {
    needsReskilling: statuses.filter((s) => s === "NEEDS_RESKILLING").length,
    needsVerification: statuses.filter((s) => s === "NEEDS_VERIFICATION").length,
    notEnoughData: statuses.filter((s) => s === "NOT_ENOUGH_DATA").length,
    skillFit: statuses.filter((s) => s === "SKILL_FIT").length,
    total: statuses.length,
  };
}
