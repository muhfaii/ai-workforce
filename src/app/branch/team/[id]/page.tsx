import { notFound } from "next/navigation";
import { requireBranchManager } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { EmployeeDetailView, type EmployeeDetailData } from "@/components/employee/employee-detail-view";

export default async function BranchTeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { branchId } = await requireBranchManager();
  const { id } = await params;

  const employee = await prisma.employee.findUnique({
    where: { id },
    include: {
      branch: true,
      identityMatches: { include: { sourceRecord: true } },
      skillGapFindings: { include: { actionPlans: true } },
    },
  });

  // Real authorization boundary — a branch manager can only ever see their
  // own team, regardless of what id is in the URL.
  if (!employee || employee.branchId !== branchId) {
    notFound();
  }

  const requiredSkills = employee.roleTitle
    ? await prisma.roleSkillRequirement.findMany({ where: { roleTitle: employee.roleTitle } })
    : [];

  const data: EmployeeDetailData = {
    id: employee.id,
    fullName: employee.fullName,
    roleTitle: employee.roleTitle,
    branchName: employee.branch.name,
    branchFoundationMet: employee.branch.foundationMet,
    requiredSkillNames: requiredSkills.map((r) => r.skillName),
    identityMatches: employee.identityMatches.map((m) => ({
      id: m.id,
      confidenceTier: m.confidenceTier,
      sourceSystem: m.sourceRecord.sourceSystem,
    })),
    skillFindings: employee.skillGapFindings.map((f) => ({
      id: f.id,
      skillName: f.skillName,
      confidenceTier: f.confidenceTier,
      disputed: f.disputed,
      confirmedAt: f.confirmedAt,
      hasActionPlan: f.actionPlans.length > 0,
    })),
    actionPlans: employee.skillGapFindings.flatMap((f) =>
      f.actionPlans.map((p) => ({
        id: p.id,
        decisionStatement: p.decisionStatement,
        confidenceTier: p.confidenceTier,
        completeCount: p.completeCount,
        totalCount: p.totalCount,
        status: p.status,
      }))
    ),
  };

  return (
    <EmployeeDetailView
      employee={data}
      canManageActionPlan={false}
      backHref="/branch/team"
      backLabel="My team"
    />
  );
}
