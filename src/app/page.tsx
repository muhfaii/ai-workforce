import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { chooseHr, chooseBranchManager } from "./actions/persona";
import { getPersona } from "@/lib/session";

export const metadata: Metadata = { title: "Choose a persona" };

// Reads from the database, so it must render per-request, not at build
// time — without this, `next build` tries to statically prerender this
// page and crashes on any deploy where the DB isn't reachable at build
// time (e.g. a /demo-only deploy with no DATABASE_URL configured at all).
export const dynamic = "force-dynamic";

export default async function PersonaPickerPage() {
  // "App home" (this route) is linked from every /demo/* screen. Once a
  // persona cookie is already set, send visitors straight to their
  // dashboard instead of making them pick again — the picker is only for
  // the first visit or after switchPersona() clears the cookie.
  const persona = await getPersona();
  if (persona?.role === "HR") redirect("/hr");
  if (persona?.role === "BRANCH_MANAGER") redirect("/branch");

  const branches = await prisma.branch.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="flex w-full max-w-md flex-col gap-8">
        <div className="text-center">
          <h1 className="text-xl font-semibold">Medika Nusantara</h1>
          <p className="text-sm text-muted-foreground">
            Prototype — pick a persona to view the dashboard as.
          </p>
        </div>

        <div className="flex flex-col gap-3 rounded-md border p-4">
          <p className="text-sm font-medium">Centralized HR</p>
          <p className="text-xs text-muted-foreground">
            Full network, all 90 branches.
          </p>
          <form action={chooseHr}>
            <Button type="submit" className="w-full">
              Continue as Centralized HR
            </Button>
          </form>
        </div>

        <div className="flex flex-col gap-3 rounded-md border p-4">
          <p className="text-sm font-medium">Branch manager</p>
          <p className="text-xs text-muted-foreground">
            Own branch only. Try Cikarang (foundation met) or Bandung
            (pre-foundation) to see both states.
          </p>
          <form action={chooseBranchManager} className="flex flex-col gap-2">
            <select
              name="branchId"
              required
              className="border rounded-md px-3 py-2 text-sm bg-background"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <Button type="submit" variant="outline" className="w-full">
              Continue as branch manager
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
