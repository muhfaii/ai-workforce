import { AlertTriangle, CircleHelp, CircleDashed, CheckCircle2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { SKILL_FIT_STATUS_LABEL, SkillFitStatus } from "@/lib/skill-fit";

// Neutral by design — this is a third signal distinct from confidence
// (ClarityBadge) and human-review-needed (ReviewCallout, amber), so it does
// not get its own color per the product's locked color rule. Distinguished
// by icon only, same precedent as the roadmap build-status pills.
const STATUS_ICON: Record<SkillFitStatus, LucideIcon> = {
  NEEDS_RESKILLING: AlertTriangle,
  NEEDS_VERIFICATION: CircleHelp,
  NOT_ENOUGH_DATA: CircleDashed,
  SKILL_FIT: CheckCircle2,
};

export function SkillFitStatusPill({
  status,
  className,
}: {
  status: SkillFitStatus;
  className?: string;
}) {
  const Icon = STATUS_ICON[status];
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground",
        className
      )}
    >
      <Icon className="size-3" aria-hidden />
      {SKILL_FIT_STATUS_LABEL[status]}
    </span>
  );
}
