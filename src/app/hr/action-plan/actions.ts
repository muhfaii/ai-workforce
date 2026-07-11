"use server";

import { revalidatePath } from "next/cache";
import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

export async function approveAndAssign(actionPlanId: string) {
  await requireHr();
  await prisma.actionPlan.update({ where: { id: actionPlanId }, data: { status: "APPROVED" } });
  revalidatePath("/hr/action-plan");
  revalidatePath("/hr/employees");
}

export async function sendToBranchFirst(actionPlanId: string) {
  await requireHr();
  await prisma.actionPlan.update({ where: { id: actionPlanId }, data: { status: "SENT_TO_BRANCH" } });
  revalidatePath("/hr/action-plan");
  revalidatePath("/hr/employees");
}

// Bulk version of approveAndAssign — the directory's bulk-select toolbar
// only ever offers plans already in PROPOSED status (enforced here too, not
// just client-side), so this can't silently approve something already sent
// to a branch or re-approve an already-approved plan.
export async function bulkApproveActionPlans(actionPlanIds: string[]) {
  await requireHr();
  if (actionPlanIds.length === 0) return;
  await prisma.actionPlan.updateMany({
    where: { id: { in: actionPlanIds }, status: "PROPOSED" },
    data: { status: "APPROVED" },
  });
  revalidatePath("/hr/action-plan");
  revalidatePath("/hr/employees");
}

// The missing first step: until now, Action Plan could only list plans that
// already existed (seeded) — there was no way to actually create one from
// the UI. Only makes sense for a CONFIRMED or LIKELY gap; a Possible/No-data
// finding isn't solid enough ground to propose training against yet.
export async function proposeReskillingPlan(skillGapFindingId: string) {
  await requireHr();

  const finding = await prisma.skillGapFinding.findUniqueOrThrow({
    where: { id: skillGapFindingId },
    include: { employee: true },
  });

  if (finding.confidenceTier !== "CONFIRMED" && finding.confidenceTier !== "LIKELY") {
    throw new Error("Can only propose a plan for a Confirmed or Likely gap.");
  }

  const existing = await prisma.actionPlan.findFirst({ where: { skillGapFindingId } });
  if (existing) return;

  // Scoped to this one decision, this one employee — completeness is 1 of 1
  // by construction, not a stand-in for a branch-wide number (changelog fix #1).
  await prisma.actionPlan.create({
    data: {
      skillGapFindingId,
      decisionStatement: `Enroll ${finding.employee.fullName} in ${finding.skillName} training`,
      confidenceTier: finding.confidenceTier,
      completeCount: 1,
      totalCount: 1,
      status: "PROPOSED",
    },
  });

  revalidatePath(`/hr/employees/${finding.employeeId}`);
  revalidatePath("/hr/employees");
  revalidatePath("/hr/action-plan");
}
