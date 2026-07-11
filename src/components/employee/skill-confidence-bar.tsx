import { cn } from "@/lib/utils";
import { CLARITY_TIER_INFO, ClarityTier } from "@/components/clarity/tiers";
import type { SkillCoverage } from "@/lib/skill-coverage";

const TIER_ORDER: ClarityTier[] = ["CONFIRMED", "LIKELY", "POSSIBLE", "NO_DATA_YET"];

// A compact proportion view across this employee's skill findings. Deliberately
// not a numeric/percentage chart — skill confidence is categorical, and
// charting it as a percentage would fabricate precision the data doesn't
// have. Reuses the exact same locked colors as ClarityBadge (CLARITY_TIER_INFO)
// so this is the same visual language, just aggregated — never a second
// color system.
export function SkillConfidenceBar({
  tiers,
  coverage,
  className,
}: {
  tiers: ClarityTier[];
  // Optional: "X of Y role skills assessed" context, when a required-skill
  // list exists for this employee's role. Stays neutral gray, same as
  // CompletenessMeter — this is a count, not a confidence signal.
  coverage?: SkillCoverage;
  className?: string;
}) {
  const total = tiers.length;
  const counts = TIER_ORDER.map((tier) => ({
    tier,
    count: tiers.filter((t) => t === tier).length,
  }));

  const coverageLine = coverage && (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">
        {coverage.assessedCount} of {coverage.totalRequired} role skills assessed
      </span>
      {coverage.unassessedSkillNames.length > 0 && (
        <span className="text-xs text-muted-foreground">
          Not yet assessed: {coverage.unassessedSkillNames.join(", ")}
        </span>
      )}
    </div>
  );

  if (total === 0) {
    return (
      <div className={cn("flex flex-col gap-2", className)}>
        {coverageLine}
        <p className="text-sm text-muted-foreground">No skill findings recorded yet.</p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {coverageLine}
      <div className="flex h-3 w-full overflow-hidden rounded-full">
        {counts
          .filter(({ count }) => count > 0)
          .map(({ tier, count }) => (
            <div
              key={tier}
              className={CLARITY_TIER_INFO[tier].className}
              style={{ width: `${(count / total) * 100}%` }}
              title={`${CLARITY_TIER_INFO[tier].label}: ${count}`}
            />
          ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {counts
          .filter(({ count }) => count > 0)
          .map(({ tier, count }) => (
            <span key={tier} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={cn("inline-block size-2 rounded-full", CLARITY_TIER_INFO[tier].className)} />
              {CLARITY_TIER_INFO[tier].label} ({count})
            </span>
          ))}
      </div>
    </div>
  );
}
