import Link from "next/link";
import { requireBranchManager } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ClarityBadge } from "@/components/clarity/clarity-badge";
import { Button } from "@/components/ui/button";
import { confirmFinding, disputeFinding } from "./actions";

export default async function BranchSkillRadarPage() {
  const { branchId } = await requireBranchManager();

  const branch = await prisma.branch.findUniqueOrThrow({ where: { id: branchId } });

  if (!branch.foundationMet) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">My team&apos;s skills</h1>
        <p className="text-sm text-muted-foreground">
          Not ready yet. We need cleaner employee data for this branch before
          we can show skill gaps.
        </p>
      </div>
    );
  }

  const findings = await prisma.skillGapFinding.findMany({
    where: { branchId },
    include: { employee: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">My team&apos;s skills</h1>
        <p className="text-sm text-muted-foreground">
          Where your team could use more training.
        </p>
      </div>

      {findings.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No gaps found for your team right now.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {findings.map((finding) => (
            <div
              key={finding.id}
              className="flex items-center justify-between gap-4 rounded-md border px-4 py-3"
            >
              <div className="flex items-center gap-4">
                <div>
                  <Link
                    href={`/branch/team/${finding.employeeId}`}
                    className="text-sm font-medium hover:underline"
                  >
                    {finding.employee.fullName}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {finding.skillName}
                    {finding.disputed && " · Disputed, awaiting HR review"}
                    {finding.confirmedAt && !finding.disputed && " · Confirmed by you"}
                  </p>
                </div>
                <ClarityBadge tier={finding.confidenceTier} />
              </div>
              <div className="flex gap-2">
                <form action={confirmFinding.bind(null, finding.id)}>
                  <Button type="submit" size="sm">
                    Looks right
                  </Button>
                </form>
                <form action={disputeFinding.bind(null, finding.id)}>
                  <Button type="submit" size="sm" variant="outline">
                    This doesn&apos;t look right
                  </Button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
