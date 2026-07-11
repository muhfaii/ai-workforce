import Link from "next/link";
import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ScoreWithTrend } from "@/components/clarity/score-with-trend";
import { ClarityBadge } from "@/components/clarity/clarity-badge";

export default async function BranchPulseDetailPage({
  params,
}: {
  params: Promise<{ branchId: string }>;
}) {
  await requireHr();
  const { branchId } = await params;

  const branch = await prisma.branch.findUniqueOrThrow({
    where: { id: branchId },
    include: { pulseScore: true },
  });

  const findings = branch.foundationMet
    ? await prisma.skillGapFinding.findMany({
        where: { branchId },
        include: { employee: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      })
    : [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/hr/branch-pulse" className="text-sm text-muted-foreground hover:underline">
          ← Branch health
        </Link>
        <h1 className="text-2xl font-semibold">{branch.name}</h1>
      </div>

      {!branch.foundationMet || !branch.pulseScore ? (
        <p className="text-sm text-muted-foreground">
          Not ready yet. We need cleaner employee data for this branch before
          we can show branch health.
        </p>
      ) : (
        <>
          <div>
            <p className="text-xs text-muted-foreground">
              Health score · Compared to last month
            </p>
            <ScoreWithTrend value={branch.pulseScore.score} trendDelta={branch.pulseScore.trendDelta} />
          </div>

          <div className="flex flex-col gap-3">
            {findings.map((finding) => (
              <div
                key={finding.id}
                className="flex items-center justify-between gap-4 rounded-md border px-4 py-3"
              >
                <div>
                  <Link
                    href={`/hr/employees/${finding.employeeId}`}
                    className="text-sm font-medium hover:underline"
                  >
                    {finding.employee.fullName}
                  </Link>
                  <span className="text-sm text-muted-foreground"> — {finding.skillName}</span>
                </div>
                <ClarityBadge tier={finding.confidenceTier} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
