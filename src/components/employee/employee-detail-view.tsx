import Link from "next/link";
import { ClarityBadge } from "@/components/clarity/clarity-badge";
import { CompletenessMeter } from "@/components/clarity/completeness-meter";
import { GenericReviewCallout } from "@/components/clarity/review-drawer";
import { SkillConfidenceBar } from "@/components/employee/skill-confidence-bar";
import { SkillFitStatusPill } from "@/components/employee/skill-fit-status-pill";
import { Button } from "@/components/ui/button";
import { ClarityTier } from "@/components/clarity/tiers";
import { computeSkillFitStatus } from "@/lib/skill-fit";
import { computeSkillCoverage } from "@/lib/skill-coverage";
import { approveAndAssign, sendToBranchFirst, proposeReskillingPlan } from "@/app/hr/action-plan/actions";

export interface EmployeeDetailData {
  id: string;
  fullName: string;
  roleTitle: string | null;
  branchName: string;
  branchFoundationMet: boolean;
  // Required skills for this employee's role, if any are on record — powers
  // the "X of Y role skills assessed" line. Empty when the role has no
  // curated requirement list yet.
  requiredSkillNames: string[];
  identityMatches: {
    id: string;
    confidenceTier: ClarityTier;
    sourceSystem: string;
  }[];
  skillFindings: {
    id: string;
    skillName: string;
    confidenceTier: ClarityTier;
    disputed: boolean;
    confirmedAt: Date | null;
    hasActionPlan: boolean;
  }[];
  actionPlans: {
    id: string;
    decisionStatement: string;
    confidenceTier: ClarityTier;
    completeCount: number;
    totalCount: number;
    status: string;
  }[];
}

export function EmployeeDetailView({
  employee,
  canManageActionPlan,
  backHref,
  backLabel,
}: {
  employee: EmployeeDetailData;
  canManageActionPlan: boolean;
  backHref: string;
  backLabel: string;
}) {
  const disputedFindings = employee.skillFindings.filter((f) => f.disputed);
  const skillTiers = employee.skillFindings.map((f) => f.confidenceTier);
  const skillFitStatus = computeSkillFitStatus(employee.branchFoundationMet, skillTiers);
  const gapsNeedingAction = skillTiers.filter((t) => t === "CONFIRMED" || t === "LIKELY").length;
  const possibleGaps = skillTiers.filter((t) => t === "POSSIBLE").length;
  const noDataGaps = skillTiers.filter((t) => t === "NO_DATA_YET").length;
  const coverage =
    employee.requiredSkillNames.length > 0
      ? computeSkillCoverage(
          employee.requiredSkillNames,
          employee.skillFindings.map((f) => f.skillName)
        )
      : undefined;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href={backHref} className="text-sm text-muted-foreground hover:underline">
          ← {backLabel}
        </Link>
        <h1 className="text-2xl font-semibold">{employee.fullName}</h1>
        <p className="text-sm text-muted-foreground">
          {employee.branchName}
          {employee.roleTitle && ` · ${employee.roleTitle}`}
        </p>
        <SkillFitStatusPill status={skillFitStatus} className="mt-2" />
      </div>

      {disputedFindings.length > 0 && (
        <div className="flex flex-col gap-2">
          {disputedFindings.map((f) => (
            <GenericReviewCallout
              key={f.id}
              message={`${f.skillName} disputed by branch manager, awaiting HR review`}
              title="Disputed skill finding"
              description={`${employee.fullName} — ${f.skillName}`}
            />
          ))}
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Identity &amp; trust</h2>
        {employee.identityMatches.length === 0 ? (
          <p className="text-sm text-muted-foreground">No source records linked yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {employee.identityMatches.map((match) => (
              <div
                key={match.id}
                className="flex items-center justify-between gap-4 rounded-md border px-4 py-3"
              >
                <span className="text-sm">{match.sourceSystem}</span>
                <ClarityBadge tier={match.confidenceTier} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Skills</h2>
        {employee.skillFindings.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {gapsNeedingAction} gap{gapsNeedingAction === 1 ? "" : "s"} needing action
            {possibleGaps > 0 && ` · ${possibleGaps} possible`}
            {noDataGaps > 0 && ` · ${noDataGaps} no data yet`}
          </p>
        )}
        <SkillConfidenceBar tiers={skillTiers} coverage={coverage} />
        {employee.skillFindings.length > 0 && (
          <div className="flex flex-col gap-2">
            {employee.skillFindings.map((f) => {
              const canPropose =
                canManageActionPlan &&
                !f.hasActionPlan &&
                (f.confidenceTier === "CONFIRMED" || f.confidenceTier === "LIKELY");
              return (
                <div
                  key={f.id}
                  className="flex items-center justify-between gap-4 rounded-md border px-4 py-3"
                >
                  <div>
                    <p className="text-sm">{f.skillName}</p>
                    {f.disputed && (
                      <p className="text-xs text-muted-foreground">Disputed, awaiting HR review</p>
                    )}
                    {f.confirmedAt && !f.disputed && (
                      <p className="text-xs text-muted-foreground">Confirmed by branch manager</p>
                    )}
                    {f.hasActionPlan && (
                      <p className="text-xs text-muted-foreground">Reskilling plan proposed</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <ClarityBadge tier={f.confidenceTier} />
                    {canPropose && (
                      <form action={proposeReskillingPlan.bind(null, f.id)}>
                        <Button type="submit" size="sm" variant="outline">
                          Propose reskilling plan
                        </Button>
                      </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Reskilling plan</h2>
        {employee.actionPlans.length === 0 ? (
          <p className="text-sm text-muted-foreground">No plans proposed yet.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {employee.actionPlans.map((plan) => {
              const incomplete = plan.totalCount - plan.completeCount;
              return (
                <div key={plan.id} className="flex flex-col gap-4 rounded-md border p-5">
                  <p className="text-lg font-semibold">{plan.decisionStatement}</p>

                  <div className="flex gap-8">
                    <ClarityBadge tier={plan.confidenceTier} />
                    <CompletenessMeter
                      complete={plan.completeCount}
                      total={plan.totalCount}
                      scope="Data completeness for this decision"
                    />
                  </div>

                  {incomplete > 0 && (
                    <GenericReviewCallout
                      message={`${incomplete} employees have incomplete records`}
                      title="Incomplete records"
                      description={plan.decisionStatement}
                    />
                  )}

                  {canManageActionPlan && (
                    <div className="flex gap-2">
                      <form action={approveAndAssign.bind(null, plan.id)}>
                        <Button type="submit" size="sm" disabled={plan.status !== "PROPOSED"}>
                          Approve and assign
                        </Button>
                      </form>
                      <form action={sendToBranchFirst.bind(null, plan.id)}>
                        <Button
                          type="submit"
                          size="sm"
                          variant="outline"
                          disabled={plan.status !== "PROPOSED"}
                        >
                          Send to branch first
                        </Button>
                      </form>
                    </div>
                  )}

                  {plan.status !== "PROPOSED" && (
                    <p className="text-xs text-muted-foreground">
                      Status: {plan.status === "APPROVED" ? "Approved" : "Sent to branch"}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
