import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CLARITY_TIER_INFO, ClarityTier } from "./tiers";

// The only component allowed to carry color for the confidence signal
// (PRD 4.7). Labeled "Confidence" above it by default — never rendered bare
// on its own in a card or standalone context. Set `showLabel={false}` only
// when a column header (or equivalent) already says "Confidence" for every
// row, so the word isn't repeated on every single row of a table.
export function ClarityBadge({
  tier,
  className,
  showLabel = true,
}: {
  tier: ClarityTier;
  className?: string;
  showLabel?: boolean;
}) {
  const info = CLARITY_TIER_INFO[tier];

  const pill = (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className={cn(
              "inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-medium",
              info.className
            )}
          >
            {info.label}
          </span>
        }
      />
      <TooltipContent>{info.tooltip}</TooltipContent>
    </Tooltip>
  );

  if (!showLabel) {
    return <div className={className}>{pill}</div>;
  }

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <span className="text-xs text-muted-foreground">Confidence</span>
      {pill}
    </div>
  );
}
