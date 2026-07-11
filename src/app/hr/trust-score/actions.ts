"use server";

import { revalidatePath } from "next/cache";
import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

export async function toggleRoleMapSignOff(roleMapEntryId: string, signedOff: boolean) {
  await requireHr();
  await prisma.roleMapEntry.update({
    where: { id: roleMapEntryId },
    data: { signedOff },
  });
  revalidatePath("/hr/trust-score");
}
