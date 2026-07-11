import Link from "next/link";
import { Database, Users, AlertTriangle, Inbox } from "lucide-react";
import type { Metadata } from "next";
import { loadDatasetA } from "@/lib/demo/load";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Messy — raw source exports" };

export default function DemoMessyPage() {
  const { hris, skills } = loadDatasetA();

  const skillsByEmployee = new Map(skills.map((s) => [s.employee_id, s]));
  const blankSkillCount = skills.filter(
    (r) => !r.skill_1 && !r.skill_2 && !r.skill_3 && !r.skill_4
  ).length;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Messy — raw source exports</h1>
        <p className="text-sm text-muted-foreground">
          Dataset A, straight from HRIS. No cross-system check has run — job
          titles are whatever each branch typed in, and there is no way from
          this file alone to know if a record matches anyone in ATS, or
          whether the skill data below is complete.
        </p>
      </div>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat icon={Database} label="Source files" value="5" />
        <Stat icon={Users} label="Employees" value={String(hris.length)} />
        <Stat
          icon={AlertTriangle}
          label="Skill fields fully blank"
          value={`${blankSkillCount} (${Math.round((blankSkillCount / hris.length) * 100)}%)`}
        />
        <Stat icon={Inbox} label="Employees flagged for review" value="0 — nothing is checked" />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Raw HRIS export ({hris.length} rows)</h2>
        {/* Dashed border + monospace raw values — signals "unprocessed data
            dump" visually, not just in the copy, to contrast with the clean
            page's normal-weight, solid-bordered table. */}
        <div className="rounded-md border border-dashed p-1">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Job title (raw)</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Skill fields</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hris.map((row) => {
                const skillRow = skillsByEmployee.get(row.employee_id);
                const rawSkills = skillRow
                  ? [skillRow.skill_1, skillRow.skill_2, skillRow.skill_3, skillRow.skill_4].filter(Boolean)
                  : [];
                return (
                  <TableRow key={row.employee_id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {row.employee_id}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/demo/clean/${row.employee_id}`}
                        className="font-medium hover:underline"
                      >
                        {row.full_name}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{row.job_title}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {row.branch || "(blank)"}
                    </TableCell>
                    <TableCell>{row.employee_status}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {rawSkills.length > 0 ? rawSkills.join(", ") : "(blank)"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Database;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-dashed p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div>
        <p className="text-sm font-medium">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
