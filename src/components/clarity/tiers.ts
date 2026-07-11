import { ClarityTier } from "@/generated/prisma/enums";

export { ClarityTier };

// Single source of truth for the Clarity Layer confidence signal
// (PRD Section 4.7). Label, tooltip copy, and color all come from here so
// every screen renders confidence identically.
export const CLARITY_TIER_INFO: Record<
  ClarityTier,
  { label: string; tooltip: string; className: string }
> = {
  CONFIRMED: {
    label: "Confirmed",
    tooltip: "We're sure — this comes from a verified source.",
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-400",
  },
  LIKELY: {
    label: "Likely",
    tooltip: "Probably right, based on strong patterns in similar records.",
    className: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-400",
  },
  POSSIBLE: {
    label: "Possible",
    tooltip: "Worth a second look — the signal is weak or mixed.",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400",
  },
  NO_DATA_YET: {
    label: "No data yet",
    tooltip: "We don't have enough information yet.",
    className: "bg-muted text-muted-foreground",
  },
};
