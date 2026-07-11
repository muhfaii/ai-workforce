import { AlertTriangle, CircleHelp, CircleDashed, CheckCircle2 } from "lucide-react";
import type { SkillFitSummary } from "@/lib/skill-fit";

// The headcount split a CHRO actually needs: how many people need
// reskilling vs. are already skill-fit, with the two "we're not sure yet"
// buckets kept visible rather than folded into either side — so the
// numbers reconcile to the true total instead of implying false certainty.
export function SkillFitSummaryStrip({ summary }: { summary: SkillFitSummary }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <Stat
        icon={AlertTriangle}
        label="Need reskilling"
        value={summary.needsReskilling}
        total={summary.total}
      />
      <Stat
        icon={CircleHelp}
        label="Need verification"
        value={summary.needsVerification}
        total={summary.total}
      />
      <Stat
        icon={CircleDashed}
        label="Not enough data"
        value={summary.notEnoughData}
        total={summary.total}
      />
      <Stat icon={CheckCircle2} label="Skill-fit" value={summary.skillFit} total={summary.total} />
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  total,
}: {
  icon: typeof AlertTriangle;
  label: string;
  value: number;
  total: number;
}) {
  return (
    <div className="flex items-start gap-2 rounded-md border p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div>
        <p className="text-sm font-medium">
          {value} <span className="text-muted-foreground">of {total}</span>
        </p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
