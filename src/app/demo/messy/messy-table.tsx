"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface MessyRow {
  employeeId: string;
  fullName: string;
  jobTitle: string;
  branch: string;
  status: string;
  rawSkills: string[];
}

const PAGE_SIZE = 15;
const ALL = "__all__";

// Same client-side filter/paginate pattern as the clean page's DecisionTable
// (src/app/demo/clean/decision-table.tsx) — kept as a separate component
// rather than a shared abstraction since the messy view has no confidence
// tier, no review reasons, and a different "quick action" (jump to the
// resolved record instead of reviewing a flag).
export function MessyTable({ rows }: { rows: MessyRow[] }) {
  const [query, setQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [page, setPage] = useState(1);

  const branches = useMemo(
    () => Array.from(new Set(rows.map((r) => r.branch).filter(Boolean))).sort(),
    [rows]
  );
  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status))).sort(),
    [rows]
  );

  const filtered = rows.filter((row) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      row.fullName.toLowerCase().includes(q) ||
      row.branch.toLowerCase().includes(q) ||
      row.jobTitle.toLowerCase().includes(q);
    const matchesBranch = branchFilter === ALL || row.branch === branchFilter;
    const matchesStatus = statusFilter === ALL || row.status === statusFilter;
    return matchesQuery && matchesBranch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function resetToFirstPage() {
    setPage(1);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          placeholder="Search by name, branch, or job title"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            resetToFirstPage();
          }}
          className="w-full max-w-sm rounded-md border px-3 py-2 text-sm bg-background"
        />
        <select
          value={branchFilter}
          onChange={(e) => {
            setBranchFilter(e.target.value);
            resetToFirstPage();
          }}
          className="rounded-md border px-3 py-2 text-sm bg-background"
          aria-label="Filter by branch"
        >
          <option value={ALL}>All branches</option>
          {branches.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            resetToFirstPage();
          }}
          className="rounded-md border px-3 py-2 text-sm bg-background"
          aria-label="Filter by employee status"
        >
          <option value={ALL}>All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <p className="text-sm text-muted-foreground">
        {filtered.length === rows.length
          ? `${rows.length} rows`
          : `${filtered.length} of ${rows.length} rows`}
      </p>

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
              <TableHead>Quick action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.map((row) => (
              <TableRow key={row.employeeId}>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {row.employeeId}
                </TableCell>
                <TableCell className="font-medium">{row.fullName}</TableCell>
                <TableCell className="font-mono text-xs">{row.jobTitle}</TableCell>
                <TableCell className="font-mono text-xs">{row.branch || "(blank)"}</TableCell>
                <TableCell>{row.status}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {row.rawSkills.length > 0 ? row.rawSkills.join(", ") : "(blank)"}
                </TableCell>
                <TableCell>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    render={<Link href={`/demo/clean/${row.employeeId}`} />}
                  >
                    See resolved
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                  No rows match these filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setPage(Math.max(1, currentPage - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
