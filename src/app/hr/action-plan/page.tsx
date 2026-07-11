import Link from "next/link";
import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { isActionPlanUnlocked } from "@/lib/action-plan-gate";
import { ClarityBadge } from "@/components/clarity/clarity-badge";
import { CompletenessMeter } from "@/components/clarity/completeness-meter";
import { ReviewCallout } from "@/components/clarity/review-callout";
import { Button } from "@/components/ui/button";
import { approveAndAssign, sendToBranchFirst } from "./actions";

export default async function ActionPlanPage() {
  await requireHr();

  const unlocked = await isActionPlanUnlocked();
  if (!unlocked) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Reskilling plan</h1>
        <p className="text-sm text-muted-foreground">
          Not available yet. We need Skill Radar to reach enough confidence
          before we can suggest a plan.
        </p>
      </div>
    );
  }

  const plans = await prisma.actionPlan.findMany({
    include: { skillGapFinding: { include: { branch: true, employee: true } } },
    orderBy: { createdAt: "desc" },
  });

  // Skill gap findings that are NO_DATA_YET never get an Action Plan
  // proposed for them — that's the "can't recommend anything" state,
  // surfaced here so steerco sees the full range (PRD open item 3).
  const noDataFindings = await prisma.skillGapFinding.count({
    where: { confidenceTier: "NO_DATA_YET" },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Reskilling plan</h1>
      </div>

      {plans.length === 0 && noDataFindings === 0 ? (
        <p className="text-sm text-muted-foreground">No plans proposed yet.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {plans.map((plan) => {
            const incomplete = plan.totalCount - plan.completeCount;
            return (
              <div key={plan.id} className="flex flex-col gap-4 rounded-md border p-5">
                <div>
                  <p className="text-xs text-muted-foreground">
                    {plan.skillGapFinding.branch.name} ·{" "}
                    <Link
                      href={`/hr/employees/${plan.skillGapFinding.employeeId}`}
                      className="hover:underline"
                    >
                      {plan.skillGapFinding.employee.fullName}
                    </Link>
                  </p>
                  <p className="text-lg font-semibold">{plan.decisionStatement}</p>
                </div>

                <div className="flex gap-8">
                  <ClarityBadge tier={plan.confidenceTier} />
                  <CompletenessMeter
                    complete={plan.completeCount}
                    total={plan.totalCount}
                    scope="Data completeness for this decision"
                  />
                </div>

                {incomplete > 0 && (
                  <ReviewCallout
                    message={`${incomplete} employees have incomplete records`}
                    ctaLabel="Review →"
                  />
                )}

                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    <form action={approveAndAssign.bind(null, plan.id)}>
                      <Button type="submit" size="sm" disabled={plan.status !== "PROPOSED"}>
                        Approve and assign
                      </Button>
                    </form>
                    <form action={sendToBranchFirst.bind(null, plan.id)}>
                      <Button type="submit" size="sm" variant="outline" disabled={plan.status !== "PROPOSED"}>
                        Send to branch first
                      </Button>
                    </form>
                  </div>
                  <a href="#" className="text-xs text-muted-foreground hover:underline">
                    See full data trail
                  </a>
                </div>

                {plan.status !== "PROPOSED" && (
                  <p className="text-xs text-muted-foreground">
                    Status: {plan.status === "APPROVED" ? "Approved" : "Sent to branch"}
                  </p>
                )}
              </div>
            );
          })}

          {noDataFindings > 0 && (
            <div className="flex flex-col gap-2 rounded-md border p-5">
              <p className="text-sm font-medium">
                {noDataFindings} finding{noDataFindings > 1 ? "s" : ""} with no data yet
              </p>
              <p className="text-sm text-muted-foreground">
                Not available yet. We need Skill Radar to reach enough
                confidence before we can suggest a plan.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
