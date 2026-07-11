import { requireBranchManager } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ClarityTier } from "@/components/clarity/tiers";
import { computeSkillFitStatus } from "@/lib/skill-fit";
import { EmployeeDirectoryTable, type DirectoryRow } from "@/app/hr/employees/employee-directory-table";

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

export default async function BranchTeamPage() {
  const { branchId } = await requireBranchManager();

  const employees = await prisma.employee.findMany({
    where: { branchId },
    include: { branch: true, skillGapFindings: true },
    orderBy: { fullName: "asc" },
  });

  // Branch managers never propose or approve plans (HR-only), so these
  // quick-action fields are always null here — kept on the row shape only
  // because EmployeeDirectoryTable is shared with /hr/employees.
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
    proposableFindingId: null,
    pendingPlanId: null,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">My team</h1>
        <p className="text-sm text-muted-foreground">
          Everyone on your team with a resolved identity.
        </p>
      </div>
      <EmployeeDirectoryTable rows={rows} basePath="/branch/team" />
    </div>
  );
}
