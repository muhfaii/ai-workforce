import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ClarityTier } from "@/components/clarity/tiers";
import { computeSkillFitStatus } from "@/lib/skill-fit";
import { EmployeeDirectoryTable, type DirectoryRow } from "./employee-directory-table";

const TIER_SEVERITY: Record<ClarityTier, number> = {
  NO_DATA_YET: 0,
  POSSIBLE: 1,
  LIKELY: 2,
  CONFIRMED: 3,
};

function worstTier(tiers: ClarityTier[]): ClarityTier | null {
  if (tiers.length === 0) return null;
  return tiers.reduce((worst, t) =>
    TIER_SEVERITY[t] < TIER_SEVERITY[worst] ? t : worst
  );
}

// A pending (PROPOSED) plan takes priority as the "next step" for a row —
// if one exists, that's what the inline action acts on. Otherwise, the first
// Confirmed/Likely finding with no plan yet is what "Propose plan" creates.
function findQuickActionState(
  findings: { id: string; confidenceTier: ClarityTier; actionPlans: { id: string; status: string }[] }[]
) {
  const pending = findings.flatMap((f) => f.actionPlans).find((p) => p.status === "PROPOSED");
  if (pending) return { proposableFindingId: null, pendingPlanId: pending.id };
  const proposable = findings.find(
    (f) =>
      (f.confidenceTier === "CONFIRMED" || f.confidenceTier === "LIKELY") &&
      f.actionPlans.length === 0
  );
  return { proposableFindingId: proposable?.id ?? null, pendingPlanId: null };
}

export default async function EmployeesPage() {
  await requireHr();

  const employees = await prisma.employee.findMany({
    include: { branch: true, skillGapFindings: { include: { actionPlans: true } } },
    orderBy: { fullName: "asc" },
  });

  const rows: DirectoryRow[] = employees.map((e) => ({
    id: e.id,
    fullName: e.fullName,
    branchName: e.branch.name,
    roleTitle: e.roleTitle,
    worstTier: worstTier(e.skillGapFindings.map((f) => f.confidenceTier)),
    flagged: e.skillGapFindings.some((f) => f.disputed),
    skillFitStatus: computeSkillFitStatus(
      e.branch.foundationMet,
      e.skillGapFindings.map((f) => f.confidenceTier)
    ),
    ...findQuickActionState(e.skillGapFindings),
  }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Employees</h1>
        <p className="text-sm text-muted-foreground">
          Every employee with a resolved identity, across all branches.
        </p>
      </div>
      <EmployeeDirectoryTable rows={rows} canManageActionPlan />
    </div>
  );
}
