"use client";

export default function HrError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-sm text-muted-foreground">
        This didn&apos;t load. Refresh, or check back in a few minutes.
      </p>
      <button
        onClick={reset}
        className="text-sm underline text-muted-foreground hover:text-foreground"
      >
        Try again
      </button>
    </div>
  );
}
