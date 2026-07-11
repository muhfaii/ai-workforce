import { requireBranchManager } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ScoreWithTrend } from "@/components/clarity/score-with-trend";

// Sitemap 2.1: branch managers only have Home + Skill Radar — Branch Pulse
// content for this persona lives here on Home, not a separate nav item.
export default async function BranchHomePage() {
  const { branchId, branchName } = await requireBranchManager();

  const branch = await prisma.branch.findUniqueOrThrow({
    where: { id: branchId },
    include: { pulseScore: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">My branch</h1>

      {!branch.foundationMet || !branch.pulseScore ? (
        <p className="text-sm text-muted-foreground">
          Not ready yet. We need cleaner employee data for this branch before
          we can show branch health.
        </p>
      ) : (
        <div className="rounded-md border p-6">
          <p className="text-xs text-muted-foreground">{branchName}</p>
          <p className="text-xs text-muted-foreground">
            Health score · Compared to last month
          </p>
          <ScoreWithTrend
            value={branch.pulseScore.score}
            trendDelta={branch.pulseScore.trendDelta}
            className="mt-2"
          />
        </div>
      )}
    </div>
  );
}
