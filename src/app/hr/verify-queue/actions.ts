"use server";

import { revalidatePath } from "next/cache";
import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { recomputeTrustScore } from "@/lib/trust-score";

async function loadIdentityMatch(verifyQueueItemId: string) {
  const item = await prisma.verifyQueueItem.findUniqueOrThrow({
    where: { id: verifyQueueItemId },
    include: { identityMatch: { include: { sourceRecord: true } } },
  });
  if (item.sourceType !== "IDENTITY_MATCH" || !item.identityMatch) {
    throw new Error("Verify Queue item is not an identity match");
  }
  return item.identityMatch;
}

// "Confirm match" — HR decides the ambiguous record does belong to a real
// person and resolves it into the Single View by creating that employee.
export async function confirmMatch(verifyQueueItemId: string) {
  await requireHr();
  const match = await loadIdentityMatch(verifyQueueItemId);
  const record = match.sourceRecord;

  const employee = await prisma.employee.create({
    data: { branchId: record.branchId, fullName: record.rawFullName, roleTitle: record.rawRoleTitle },
  });

  await prisma.$transaction([
    prisma.sourceRecord.update({ where: { id: record.id }, data: { employeeId: employee.id } }),
    prisma.identityMatch.update({
      where: { id: match.id },
      data: { employeeId: employee.id, status: "CONFIRMED", resolvedAt: new Date() },
    }),
    prisma.verifyQueueItem.delete({ where: { id: verifyQueueItemId } }),
  ]);

  await recomputeTrustScore(record.branchId);
  revalidatePath("/hr/verify-queue");
  revalidatePath("/hr/trust-score");
  revalidatePath("/hr");
}

// "Not a match" — record is rejected outright; it stays unmerged and never
// becomes an Employee.
export async function rejectMatch(verifyQueueItemId: string) {
  await requireHr();
  const match = await loadIdentityMatch(verifyQueueItemId);

  await prisma.$transaction([
    prisma.identityMatch.update({
      where: { id: match.id },
      data: { status: "REJECTED", resolvedAt: new Date() },
    }),
    prisma.verifyQueueItem.delete({ where: { id: verifyQueueItemId } }),
  ]);

  await recomputeTrustScore(match.sourceRecord.branchId);
  revalidatePath("/hr/verify-queue");
  revalidatePath("/hr/trust-score");
  revalidatePath("/hr");
}

// "Mark as separate person" — same resolution mechanics as confirm, but
// recorded distinctly since HR is asserting this is a genuinely distinct
// identity rather than a straightforward confirmation.
export async function markSeparatePerson(verifyQueueItemId: string) {
  await requireHr();
  const match = await loadIdentityMatch(verifyQueueItemId);
  const record = match.sourceRecord;

  const employee = await prisma.employee.create({
    data: { branchId: record.branchId, fullName: record.rawFullName, roleTitle: record.rawRoleTitle },
  });

  await prisma.$transaction([
    prisma.sourceRecord.update({ where: { id: record.id }, data: { employeeId: employee.id } }),
    prisma.identityMatch.update({
      where: { id: match.id },
      data: { employeeId: employee.id, status: "SEPARATE_PERSON", resolvedAt: new Date() },
    }),
    prisma.verifyQueueItem.delete({ where: { id: verifyQueueItemId } }),
  ]);

  await recomputeTrustScore(record.branchId);
  revalidatePath("/hr/verify-queue");
  revalidatePath("/hr/trust-score");
  revalidatePath("/hr");
}

// Resolves a branch manager's dispute of a Skill Radar finding. HR looked at
// it and confirms the original finding stands after review.
export async function resolveSkillGapDispute(verifyQueueItemId: string) {
  await requireHr();
  const item = await prisma.verifyQueueItem.findUniqueOrThrow({
    where: { id: verifyQueueItemId },
    include: { skillGapFinding: true },
  });
  if (item.sourceType !== "SKILL_GAP_FINDING" || !item.skillGapFinding) {
    throw new Error("Verify Queue item is not a skill gap finding");
  }

  await prisma.$transaction([
    prisma.skillGapFinding.update({
      where: { id: item.skillGapFinding.id },
      data: { disputed: false, confirmedAt: new Date() },
    }),
    prisma.verifyQueueItem.delete({ where: { id: verifyQueueItemId } }),
  ]);

  revalidatePath("/hr/verify-queue");
}
