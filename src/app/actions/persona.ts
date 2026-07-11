"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { setPersona, clearPersona } from "@/lib/session";

export async function chooseHr() {
  await setPersona({ role: "HR" });
  redirect("/hr");
}

export async function chooseBranchManager(formData: FormData) {
  const branchId = formData.get("branchId") as string;
  const branch = await prisma.branch.findUniqueOrThrow({ where: { id: branchId } });
  await setPersona({ role: "BRANCH_MANAGER", branchId: branch.id, branchName: branch.name });
  redirect("/branch");
}

export async function switchPersona() {
  await clearPersona();
  redirect("/");
}
