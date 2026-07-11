import Link from "next/link";
import { CheckCircle2, Circle, MinusCircle } from "lucide-react";
import type { Metadata } from "next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type BuildStatus = "Built" | "Partial" | "Not built";

// Neutral gray only, distinguished by icon + weight, never color — this is
// build status, not the confidence/review signal, and reusing the
// confidence-tier colors here would visually conflate the two systems.
const STATUS_ICON: Record<BuildStatus, typeof CheckCircle2> = {
  Built: CheckCircle2,
  Partial: Circle,
  "Not built": MinusCircle,
};

function StatusPill({ status }: { status: BuildStatus }) {
  const Icon = STATUS_ICON[status];
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
      <Icon className="size-3" aria-hidden />
      {status}
    </span>
  );
}

const FEATURES: {
  name: string;
  status: BuildStatus;
  where: string;
  href?: string;
  realDataNextStep: string;
}[] = [
  {
    name: "Trust Score",
    status: "Built",
    where: "Data trust screen, network-wide + per-branch",
    href: "/hr/trust-score",
    realDataNextStep: "Connect real HRIS/ATS/LMS/Performance extracts to replace seed data.",
  },
  {
    name: "Single View",
    status: "Built",
    where: "Identity resolution model + Verify Queue (confirm/reject/mark-separate)",
    href: "/hr/verify-queue",
    realDataNextStep: "Run against real extracts; validate match rate with a manually spot-checked sample.",
  },
  {
    name: "Role Map",
    status: "Built",
    where: "Tab inside Data trust, with sign-off toggle",
    href: "/hr/trust-score",
    realDataNextStep: "Audit real distinct job-title strings across all 90 branches and get centralized HR sign-off.",
  },
  {
    name: "Clarity Layer",
    status: "Built",
    where: "Shared badge/meter/callout components, reused on every screen",
    realDataNextStep: "No further build needed — this is the one layer that's fully client-agnostic already.",
  },
  {
    name: "Skill Radar",
    status: "Built",
    where: "Cross-branch (HR) + own-branch (manager) view, with dispute flow",
    href: "/hr/skill-radar",
    realDataNextStep: "Train the Stage 2 inference model on real confirmed-skill employees; calibrate before trusting the score.",
  },
  {
    name: "Branch Pulse",
    status: "Built",
    where: "Network map (HR) + scoped Home (branch manager)",
    href: "/hr/branch-pulse",
    realDataNextStep: "Define the real composite-index formula inputs once Skill Radar and performance normalization are live.",
  },
  {
    name: "Pulse Alerts",
    status: "Built",
    where: "\"Needs a look\" feed on HR Home",
    href: "/hr",
    realDataNextStep: "Tune alert thresholds against real branch variance, not seeded ranges.",
  },
  {
    name: "Action Plan",
    status: "Built",
    where: "Decision card, gated behind Skill Radar confidence",
    href: "/hr/action-plan",
    realDataNextStep: "Wait for real Skill Radar confidence to mature before unlocking for real branches — gate is live and enforced.",
  },
  {
    name: "Individual attrition prediction",
    status: "Not built",
    where: "—",
    realDataNextStep: "Out of scope by design (Part A.4) — no payroll access, unreliable pre-2022 history.",
  },
  {
    name: "Role obsolescence / future skill demand",
    status: "Not built",
    where: "—",
    realDataNextStep: "Out of scope by design — needs external market data not currently available.",
  },
  {
    name: "Internal mobility / redeployment",
    status: "Not built",
    where: "—",
    realDataNextStep: "Deferred until Role Map reaches full coverage across all 90 branches.",
  },
];

export const metadata: Metadata = { title: "Where this stands" };

export default function RoadmapPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-10 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Where this stands</h1>
        <p className="text-sm text-muted-foreground">
          This codebase is a working prototype of the full 90-day product
          scope from the case study, running on synthetic seed data. The
          Day 30 / 60 / 90 milestones below describe data maturity against
          Medika&apos;s real systems — not code completeness. Every screen in
          the &quot;Built&quot; rows is clickable today; connecting real source
          data is the actual remaining work.
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Product build status</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Feature</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Where it lives</TableHead>
              <TableHead>Real-data next step</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {FEATURES.map((f) => (
              <TableRow key={f.name}>
                <TableCell>
                  {f.href ? (
                    <Link href={f.href} className="font-medium hover:underline">
                      {f.name}
                    </Link>
                  ) : (
                    <span className="font-medium">{f.name}</span>
                  )}
                </TableCell>
                <TableCell>
                  <StatusPill status={f.status} />
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{f.where}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{f.realDataNextStep}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Next actions, by stakeholder</h2>
        <div className="flex flex-col gap-3">
          <StakeholderAction
            who="Centralized HR / CHRO"
            action="Walk through the prototype end-to-end (persona picker → HR view) and confirm this matches how you'd want to see Trust Score, Skill Radar, Branch Pulse, and Action Plan before real data is connected."
          />
          <StakeholderAction
            who="Branch managers"
            action={`Review the Skill Radar dispute flow ("This doesn't look right") with a small group before wider rollout — this is the direct fix for the Day-75 trust failure the case study warns about, so it needs to feel right to the people using it, not just look right in a demo.`}
          />
          <StakeholderAction
            who="IT / data team"
            action="Scope the real ingestion layer — scheduled batch pulls from SuccessFactors, Workable, Moodle, and the Performance tool. Oracle Payroll stays excluded entirely, by design."
          />
          <StakeholderAction
            who="Legal"
            action="Confirm the payroll exclusion boundary is understood as a permanent design constraint, not a temporary gap to be revisited."
          />
          <StakeholderAction
            who="Steerco / sign-off owners"
            action="Schedule the Role Map crosswalk review — targeted for Day 25 per the roadmap — using the Identity & job titles tab inside Data trust."
          />
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-md border p-5">
        <p className="text-sm font-medium">Explicitly not being solved in 90 days</p>
        <p className="text-sm text-muted-foreground">
          Individual attrition prediction, role obsolescence forecasting,
          internal mobility matching, training ROI, and engagement/sentiment
          risk are all deliberately out of scope — each depends on data that
          doesn&apos;t exist, isn&apos;t accessible, or is still in progress
          elsewhere in this build. That&apos;s a scope boundary from the case
          study itself, not something left unfinished.
        </p>
      </section>
    </div>
  );
}

function StakeholderAction({ who, action }: { who: string; action: string }) {
  return (
    <div className="rounded-md border p-4">
      <p className="text-sm font-medium">{who}</p>
      <p className="text-sm text-muted-foreground">{action}</p>
    </div>
  );
}
