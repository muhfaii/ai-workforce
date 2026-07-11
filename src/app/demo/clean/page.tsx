import Link from "next/link";
import { ShieldCheck, Layers, Inbox, Gauge } from "lucide-react";
import type { Metadata } from "next";
import { loadDatasetB } from "@/lib/demo/load";

export const metadata: Metadata = { title: "Clean — resolved decision output" };
import { buildEmployeeDecisions } from "@/lib/demo/derive";
import { ClarityBadge } from "@/components/clarity/clarity-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function DemoCleanPage() {
  const { master, skillsResolved } = loadDatasetB();
  const decisions = buildEmployeeDecisions(master, skillsResolved);

  const flaggedCount = decisions.filter((d) => d.flagged).length;
  const verifiedTotal = decisions.filter((d) => d.skillSummary.verified > 0).length;
  const inferredOnlyTotal = decisions.filter(
    (d) => d.skillSummary.verified === 0 && d.skillSummary.inferred > 0
  ).length;
  const noDataTotal = decisions.filter((d) => d.skillSummary.noDataYet).length;
  const meanConfidence = decisions.reduce((s, d) => s + d.overallScore, 0) / decisions.length;

  const flaggedOnly = decisions.filter((d) => d.flagged);
  const notFlagged = decisions.filter((d) => !d.flagged);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Clean — resolved decision output</h1>
        <p className="text-sm text-muted-foreground">
          Dataset B: the same 200 employees, run through title normalization,
          identity resolution, skill inference, and confidence scoring. Every
          record below is explainable — no black-box score. Click a name for
          the full trail.
        </p>
      </div>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat icon={ShieldCheck} label="Golden records" value={`${decisions.length} / ${decisions.length}`} />
        <Stat
          icon={Layers}
          label="Skill data"
          value={`${verifiedTotal} Verified · ${inferredOnlyTotal} Inferred only · ${noDataTotal} no data yet`}
        />
        <Stat
          icon={Inbox}
          label="Flagged for human review"
          value={`${flaggedCount} (${Math.round((flaggedCount / decisions.length) * 100)}%)`}
        />
        <Stat icon={Gauge} label="Mean overall confidence" value={meanConfidence.toFixed(2)} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">
          Flagged for human review ({flaggedOnly.length} of {decisions.length})
        </h2>
        <DecisionTable rows={flaggedOnly} showReasons />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">
          Not flagged ({notFlagged.length} of {decisions.length})
        </h2>
        <DecisionTable rows={notFlagged} showReasons={false} />
      </section>
    </div>
  );
}

function DecisionTable({
  rows,
  showReasons,
}: {
  rows: ReturnType<typeof buildEmployeeDecisions>;
  showReasons: boolean;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Employee</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Confidence</TableHead>
          <TableHead>Skill data</TableHead>
          {showReasons && <TableHead>Review reasons</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((d) => (
          <TableRow key={d.id}>
            <TableCell>
              <Link href={`/demo/clean/${d.id}`} className="font-medium hover:underline">
                {d.fullName}
              </Link>
              <span className="block text-xs text-muted-foreground">{d.branch}</span>
            </TableCell>
            <TableCell>{d.standardizedRole}</TableCell>
            <TableCell>
              <ClarityBadge tier={d.tier} showLabel={false} />
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {d.skillSummary.noDataYet
                ? "No data yet"
                : `${d.skillSummary.verified} verified, ${d.skillSummary.inferred} inferred`}
            </TableCell>
            {showReasons && (
              <TableCell className="text-xs text-muted-foreground">
                {d.reviewReasons.join("; ")}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof ShieldCheck;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2 rounded-md border p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div>
        <p className="text-sm font-medium">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
