import { prisma } from "@/lib/prisma";
import { isFoundationMet } from "@/lib/gating";

// Recomputes a branch's Verified/Inferred/Unknown breakdown from the actual
// SourceRecord/Employee merge state, and flips Branch.foundationMet if the
// threshold is crossed. Called after every Verify Queue resolution — the
// gate must be enforced server-side, not just implied by seeded flags.
export async function recomputeTrustScore(branchId: string) {
  const totalRecords = await prisma.sourceRecord.count({ where: { branchId } });
  const resolvedRecords = await prisma.sourceRecord.count({
    where: { branchId, employeeId: { not: null } },
  });

  const verifiedCount = resolvedRecords;
  const inferredCount = 0;
  const unknownCount = totalRecords - resolvedRecords;
  const foundationMet = isFoundationMet(verifiedCount, inferredCount, unknownCount);

  await prisma.$transaction([
    prisma.trustScoreSnapshot.upsert({
      where: { branchId },
      update: { verifiedCount, inferredCount, unknownCount },
      create: { branchId, verifiedCount, inferredCount, unknownCount },
    }),
    prisma.branch.update({ where: { id: branchId }, data: { foundationMet } }),
  ]);
}
