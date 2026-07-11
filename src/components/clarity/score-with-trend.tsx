import { cn } from "@/lib/utils";

// Plain number + neutral-gray directional arrow — structurally cannot
// render a colored number. This is what fixes changelog issue #2: severity
// is never a color, only direction (PRD 2.2, 4.1).
export function ScoreWithTrend({
  value,
  trendDelta,
  className,
}: {
  value: number;
  trendDelta: number;
  className?: string;
}) {
  const direction = trendDelta > 0 ? "up" : trendDelta < 0 ? "down" : "flat";
  const arrow = direction === "up" ? "▲" : direction === "down" ? "▼" : "—";

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="text-base font-semibold text-foreground">{value}</span>
      <span className="text-sm text-muted-foreground" aria-label={`Trend: ${direction}`}>
        {arrow}
      </span>
    </span>
  );
}
