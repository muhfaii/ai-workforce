"use server";

import { revalidatePath } from "next/cache";
import { requireBranchManager } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

async function assertOwnFinding(findingId: string, branchId: string) {
  const finding = await prisma.skillGapFinding.findUniqueOrThrow({ where: { id: findingId } });
  if (finding.branchId !== branchId) {
    throw new Error("Cannot act on another branch's finding");
  }
  return finding;
}

export async function confirmFinding(findingId: string) {
  const { branchId } = await requireBranchManager();
  await assertOwnFinding(findingId, branchId);

  await prisma.skillGapFinding.update({
    where: { id: findingId },
    data: { confirmedAt: new Date(), disputed: false },
  });
  revalidatePath("/branch/skill-radar");
}

// IA decision 2.2: dispute is inline, on the screen where the branch manager
// sees the finding. This is what creates the Verify Queue entry on the HR
// side — branch managers never see Verify Queue directly.
export async function disputeFinding(findingId: string) {
  const { branchId } = await requireBranchManager();
  await assertOwnFinding(findingId, branchId);

  await prisma.$transaction(async (tx) => {
    await tx.skillGapFinding.update({
      where: { id: findingId },
      data: { disputed: true, confirmedAt: null },
    });
    const existing = await tx.verifyQueueItem.findFirst({ where: { skillGapFindingId: findingId } });
    if (!existing) {
      await tx.verifyQueueItem.create({
        data: { sourceType: "SKILL_GAP_FINDING", skillGapFindingId: findingId },
      });
    }
  });
  revalidatePath("/branch/skill-radar");
}
