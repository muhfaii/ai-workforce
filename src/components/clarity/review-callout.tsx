import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Amber, full-width, actionable — reserved exclusively for items that
// require a person to act. Never used to just label a passive state
// (PRD 4.7). Only rendered by callers when action is actually required.
export function ReviewCallout({
  message,
  ctaLabel,
  onReview,
  className,
}: {
  message: string;
  ctaLabel: string;
  onReview?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-full items-center justify-between gap-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-500/10",
        className
      )}
    >
      <span className="text-sm font-medium text-amber-900 dark:text-amber-300">
        {message}
      </span>
      <Button
        variant="outline"
        size="sm"
        onClick={onReview}
        className="border-amber-400 text-amber-900 hover:bg-amber-100 dark:text-amber-300"
      >
        {ctaLabel}
      </Button>
    </div>
  );
}
