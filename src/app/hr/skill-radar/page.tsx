import Link from "next/link";
import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ClarityBadge } from "@/components/clarity/clarity-badge";
import { computeSkillFitStatus, summarizeSkillFitStatuses } from "@/lib/skill-fit";
import { SkillFitSummaryStrip } from "@/components/employee/skill-fit-summary-strip";

export default async function HrSkillRadarPage() {
  await requireHr();

  const [findings, employees] = await Promise.all([
    prisma.skillGapFinding.findMany({
      include: { branch: true, employee: true },
      orderBy: [{ branch: { name: "asc" } }, { createdAt: "desc" }],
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

  const byBranch = new Map<string, typeof findings>();
  for (const finding of findings) {
    const list = byBranch.get(finding.branch.name) ?? [];
    list.push(finding);
    byBranch.set(finding.branch.name, list);
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Skill gaps</h1>
        <p className="text-sm text-muted-foreground">
          Findings across every branch that has cleared its foundation
          threshold. Branches still gated on identity resolution don&apos;t
          appear here yet.
        </p>
      </div>

      <SkillFitSummaryStrip summary={skillFitSummary} />

      {findings.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No gaps found across the network right now.
        </p>
      ) : (
        Array.from(byBranch.entries()).map(([branchName, branchFindings]) => (
          <section key={branchName} className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold">{branchName}</h2>
            <div className="flex flex-col gap-2">
              {branchFindings.map((finding) => (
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
                    <p className="text-xs text-muted-foreground">
                      {finding.skillName}
                      {finding.disputed && " · Disputed, awaiting review"}
                    </p>
                  </div>
                  <ClarityBadge tier={finding.confidenceTier} />
                </div>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
