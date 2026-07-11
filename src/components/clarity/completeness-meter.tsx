import { cn } from "@/lib/utils";

// Always neutral gray, never reuses confidence colors (PRD 4.7). `scope`
// is required so this can never be silently reused as a branch-wide number
// out of context (changelog fix #1).
export function CompletenessMeter({
  complete,
  total,
  scope,
  className,
}: {
  complete: number;
  total: number;
  scope: string;
  className?: string;
}) {
  const pct = total === 0 ? 0 : Math.round((complete / total) * 100);

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <span className="text-xs text-muted-foreground">{scope}</span>
      <div className="flex items-center gap-2">
        <div className="h-2 w-32 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-muted-foreground/50"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-xs font-medium text-foreground">
          {complete} of {total}
        </span>
      </div>
    </div>
  );
}
