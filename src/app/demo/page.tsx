import Link from "next/link";
import { FileWarning, ShieldCheck, ChevronRight } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Decision output demo" };

export default function DemoLandingPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Decision output demo</h1>
        <p className="text-sm text-muted-foreground">
          Same 200 employees, two states. Pick one to view.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <Link
          href="/demo/messy"
          className="flex items-start gap-3 rounded-md border p-5 hover:bg-muted/50"
        >
          <FileWarning className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="flex flex-1 flex-col gap-1">
            <p className="text-sm font-semibold">Messy — raw source exports</p>
            <p className="text-sm text-muted-foreground">
              Dataset A: 5 disconnected files (HRIS, ATS, skills, performance,
              LMS), no shared key between them, no computed decision.
            </p>
          </div>
          <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        </Link>

        <Link
          href="/demo/clean"
          className="flex items-start gap-3 rounded-md border p-5 hover:bg-muted/50"
        >
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="flex flex-1 flex-col gap-1">
            <p className="text-sm font-semibold">Clean — resolved decision output</p>
            <p className="text-sm text-muted-foreground">
              Dataset B: the same population run through title normalization,
              identity resolution, skill inference, and confidence scoring.
            </p>
          </div>
          <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
