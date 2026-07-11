import Link from "next/link";
import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ClarityBadge } from "@/components/clarity/clarity-badge";
import { ScoreWithTrend } from "@/components/clarity/score-with-trend";
import { Button } from "@/components/ui/button";
import { computeSkillFitStatus, summarizeSkillFitStatuses } from "@/lib/skill-fit";
import { SkillFitSummaryStrip } from "@/components/employee/skill-fit-summary-strip";

export default async function HrHomePage() {
  await requireHr();

  const [branchesOnFoundation, totalBranches, alerts, waitingForReview, networkList, employees] =
    await Promise.all([
      prisma.branch.count({ where: { foundationMet: true } }),
      prisma.branch.count(),
      prisma.pulseAlert.findMany({
        include: { branch: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.verifyQueueItem.count(),
      prisma.branch.findMany({
        include: { pulseScore: true },
        orderBy: { name: "asc" },
        take: 8,
      }),
      prisma.employee.findMany({
        include: { branch: true, skillGapFindings: true },
      }),
    ]);

  const skillFitSummary = summarizeSkillFitStatuses(
    employees.map((e) =>
      computeSkillFitStatus(
        e.branch.foundationMet,
        e.skillGapFindings.map((f) => f.confidenceTier)
      )
    )
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Network overview</h1>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Metric label="Branches on foundation" value={`${branchesOnFoundation} / ${totalBranches}`} />
        <Metric label="Pulse alerts today" value={alerts.length} />
        <Metric label="Waiting for your review" value={waitingForReview} />
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Reskilling headcount</h2>
        <SkillFitSummaryStrip summary={skillFitSummary} />
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Needs a look</h2>
        {alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No alerts today. We&apos;ll tell you here if a branch needs attention.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-4 rounded-md border px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium">{alert.branch.name}</p>
                  <p className="text-xs text-muted-foreground">{alert.reason}</p>
                </div>
                <ClarityBadge tier={alert.tier} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Branch pulse</h2>
          <Button variant="outline" size="sm" render={<Link href="/hr/branch-pulse" />}>
            View all {totalBranches} branches
          </Button>
        </div>
        <div className="flex flex-col gap-2">
          {networkList.map((branch) => (
            <div
              key={branch.id}
              className="flex items-center justify-between gap-4 rounded-md border px-4 py-3"
            >
              <span className="text-sm">{branch.name}</span>
              {branch.foundationMet && branch.pulseScore ? (
                <ScoreWithTrend value={branch.pulseScore.score} trendDelta={branch.pulseScore.trendDelta} />
              ) : (
                <span className="text-xs text-muted-foreground">Not ready yet</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md border px-4 py-3">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
