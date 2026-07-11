"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ClarityBadge } from "@/components/clarity/clarity-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { buildEmployeeDecisions } from "@/lib/demo/derive";

type Decision = ReturnType<typeof buildEmployeeDecisions>[number];

const PAGE_SIZE = 15;
const ALL = "__all__";
const REVIEW_STATUS = {
  FLAGGED: "flagged",
  NOT_FLAGGED: "not_flagged",
} as const;

// Client-side filter/paginate, mirroring the pattern used by the real
// Employees directory (src/app/hr/employees/employee-directory-table.tsx) —
// 200 rows is small enough that a server round-trip per keystroke would
// only slow things down.
export function DecisionTable({ rows }: { rows: Decision[] }) {
  const [query, setQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState(ALL);
  const [reviewFilter, setReviewFilter] = useState(ALL);
  const [page, setPage] = useState(1);

  const branches = useMemo(
    () => Array.from(new Set(rows.map((r) => r.branch))).sort(),
    [rows]
  );

  const filtered = rows.filter((row) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      row.fullName.toLowerCase().includes(q) ||
      row.branch.toLowerCase().includes(q) ||
      row.standardizedRole.toLowerCase().includes(q);
    const matchesBranch = branchFilter === ALL || row.branch === branchFilter;
    const matchesReview =
      reviewFilter === ALL ||
      (reviewFilter === REVIEW_STATUS.FLAGGED && row.flagged) ||
      (reviewFilter === REVIEW_STATUS.NOT_FLAGGED && !row.flagged);
    return matchesQuery && matchesBranch && matchesReview;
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
          placeholder="Search by name, branch, or role"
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
          value={reviewFilter}
          onChange={(e) => {
            setReviewFilter(e.target.value);
            resetToFirstPage();
          }}
          className="rounded-md border px-3 py-2 text-sm bg-background"
          aria-label="Filter by review status"
        >
          <option value={ALL}>Flagged + not flagged</option>
          <option value={REVIEW_STATUS.FLAGGED}>Flagged for review only</option>
          <option value={REVIEW_STATUS.NOT_FLAGGED}>Not flagged only</option>
        </select>
      </div>

      <p className="text-sm text-muted-foreground">
        {filtered.length === rows.length
          ? `${rows.length} employees`
          : `${filtered.length} of ${rows.length} employees`}
      </p>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Confidence</TableHead>
            <TableHead>Skill data</TableHead>
            <TableHead>Review reasons</TableHead>
            <TableHead>Quick action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pageRows.map((d) => (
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
              <TableCell className="text-xs text-muted-foreground">
                {d.reviewReasons.join("; ")}
              </TableCell>
              <TableCell>
                {d.flagged ? (
                  <Button size="sm" className="gap-1" render={<Link href={`/demo/clean/${d.id}`} />}>
                    Review
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    render={<Link href={`/demo/clean/${d.id}`} />}
                  >
                    View trail
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                No employees match these filters.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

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
