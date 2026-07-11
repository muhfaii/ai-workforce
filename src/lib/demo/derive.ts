import "server-only";
import type { EmployeeMasterRow, SkillResolvedRow, HrisEmployeeRow, AtsCandidateRow } from "./load";
import { ClarityTier } from "@/generated/prisma/enums";

// Reuses the app's own Clarity Layer tiers so this demo speaks the same
// confidence vocabulary as the rest of the product, rather than inventing
// a parallel one.
// Same floor as the pipeline's own REVIEW_THRESHOLD (0.60) — a composite
// score below this always needs a human, regardless of tier label.
export function scoreToTier(score: number): ClarityTier {
  if (score >= 0.95) return ClarityTier.CONFIRMED;
  if (score >= 0.85) return ClarityTier.LIKELY;
  if (score >= 0.6) return ClarityTier.POSSIBLE;
  return ClarityTier.NO_DATA_YET;
}

export interface EmployeeDecision {
  id: string;
  fullName: string;
  branch: string;
  standardizedRole: string;
  identityConfidence: number;
  identityMethod: string;
  roleConfidence: number;
  skillDataConfidence: number;
  overallScore: number;
  tier: ClarityTier;
  flagged: boolean;
  reviewReasons: string[];
  dateConflict: boolean;
  skillSummary: { verified: number; inferred: number; noDataYet: boolean };
}

export function buildEmployeeDecisions(
  master: EmployeeMasterRow[],
  skillsResolved: SkillResolvedRow[]
): EmployeeDecision[] {
  const skillsByEmployee = new Map<string, SkillResolvedRow[]>();
  for (const row of skillsResolved) {
    const list = skillsByEmployee.get(row.employee_id) ?? [];
    list.push(row);
    skillsByEmployee.set(row.employee_id, list);
  }

  return master.map((row) => {
    const rows = skillsByEmployee.get(row.unified_id) ?? [];
    const verified = rows.filter((r) => r.status === "Verified").length;
    const inferred = rows.filter((r) => r.status === "Inferred").length;
    const noDataYet = rows.length === 0 || rows.every((r) => r.status === "No data yet");

    const overallScore = Number(row.overall_confidence_score);

    return {
      id: row.unified_id,
      fullName: row.full_name,
      branch: row.branch,
      standardizedRole: row.standardized_role,
      identityConfidence: Number(row.identity_confidence),
      identityMethod: row.identity_match_method,
      roleConfidence: Number(row.role_confidence),
      skillDataConfidence: Number(row.skill_data_confidence),
      overallScore,
      tier: scoreToTier(overallScore),
      flagged: row.flagged_for_human_review === "True",
      reviewReasons: row.review_reasons ? row.review_reasons.split("; ") : [],
      dateConflict: row.start_date_conflict_flag === "True",
      skillSummary: { verified, inferred, noDataYet },
    };
  });
}

export interface EmployeeSkillDetail {
  skill: string;
  status: string; // "Verified" | "Inferred" | "No data yet"
  tier: ClarityTier;
  confidence: number | null;
}

export interface EmployeeDetail extends EmployeeDecision {
  rawJobTitle: string;
  rawBranch: string;
  rawStatus: string;
  hrisStartDate: string;
  atsCandidateId: string | null;
  atsStartDate: string | null;
  skills: EmployeeSkillDetail[];
}

function skillStatusToTier(status: string, confidence: number | null): ClarityTier {
  if (status === "Verified") return ClarityTier.CONFIRMED;
  if (status === "No data yet" || confidence === null) return ClarityTier.NO_DATA_YET;
  // Inferred: reuse the same confidence bands as the pipeline's own
  // confidence_band column (High/Medium/Low) rather than inventing new cutoffs.
  if (confidence >= 0.75) return ClarityTier.LIKELY;
  return ClarityTier.POSSIBLE;
}

// Combines the raw HRIS row (Dataset A) with the resolved decision record
// (Dataset B) for one employee — this is what the messy-vs-clean contrast
// looks like for a single person, not just the aggregate stats.
export function buildEmployeeDetail(
  id: string,
  hris: HrisEmployeeRow[],
  master: EmployeeMasterRow[],
  skillsResolved: SkillResolvedRow[],
  ats: AtsCandidateRow[] = []
): EmployeeDetail | null {
  const masterRow = master.find((r) => r.unified_id === id);
  const hrisRow = hris.find((r) => r.employee_id === id);
  if (!masterRow || !hrisRow) return null;

  const atsRow = ats.find((r) => r.candidate_id === masterRow.ats_candidate_id);

  const [decision] = buildEmployeeDecisions([masterRow], skillsResolved);
  const skills: EmployeeSkillDetail[] = skillsResolved
    .filter((r) => r.employee_id === id)
    .map((r) => {
      const confidence = r.confidence ? Number(r.confidence) : null;
      return {
        skill: r.skill,
        status: r.status,
        tier: skillStatusToTier(r.status, confidence),
        confidence,
      };
    });

  return {
    ...decision,
    rawJobTitle: hrisRow.job_title,
    rawBranch: hrisRow.branch || "(blank)",
    rawStatus: hrisRow.employee_status,
    hrisStartDate: hrisRow.start_date,
    atsCandidateId: masterRow.ats_candidate_id || null,
    atsStartDate: atsRow?.offer_start_date || null,
    skills,
  };
}
