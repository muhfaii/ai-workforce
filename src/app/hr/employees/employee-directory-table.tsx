"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { ClarityBadge } from "@/components/clarity/clarity-badge";
import { ClarityTier } from "@/components/clarity/tiers";
import { Button } from "@/components/ui/button";
import { SkillFitStatusPill } from "@/components/employee/skill-fit-status-pill";
import {
  SKILL_FIT_STATUS_LABEL,
  SKILL_FIT_STATUS_ORDER,
  SkillFitStatus,
} from "@/lib/skill-fit";
import {
  approveAndAssign,
  sendToBranchFirst,
  proposeReskillingPlan,
  bulkApproveActionPlans,
} from "@/app/hr/action-plan/actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface DirectoryRow {
  id: string;
  fullName: string;
  branchName: string;
  roleTitle: string | null;
  worstTier: ClarityTier | null;
  flagged: boolean;
  skillFitStatus: SkillFitStatus;
  // Next-step quick action for this row — at most one of these is set.
  // A pending plan takes priority over proposing a new one.
  proposableFindingId: string | null;
  pendingPlanId: string | null;
}

const PAGE_SIZE = 15;
const ALL = "__all__";

function toCsv(rows: DirectoryRow[]): string {
  const header = ["Name", "Branch", "Department", "Status", "Skill confidence", "Needs review"];
  const lines = rows.map((r) =>
    [
      r.fullName,
      r.branchName,
      r.roleTitle ?? "",
      SKILL_FIT_STATUS_LABEL[r.skillFitStatus],
      r.worstTier ?? "",
      r.flagged ? "Yes" : "",
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(",")
  );
  return [header.join(","), ...lines].join("\n");
}

function downloadCsv(rows: DirectoryRow[]) {
  const csv = toCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `employees-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Client-side filter/paginate — at this population size (~90 employees
// across hero branches) a server round-trip per keystroke would be slower
// than just filtering what's already on the page.
export function EmployeeDirectoryTable({
  rows,
  basePath = "/hr/employees",
  canManageActionPlan = false,
}: {
  rows: DirectoryRow[];
  basePath?: string;
  canManageActionPlan?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState(ALL);
  const [roleFilter, setRoleFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();

  const branches = useMemo(
    () => Array.from(new Set(rows.map((r) => r.branchName))).sort(),
    [rows]
  );
  const roles = useMemo(
    () => Array.from(new Set(rows.map((r) => r.roleTitle).filter((r): r is string => !!r))).sort(),
    [rows]
  );

  const filtered = rows.filter((row) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      row.fullName.toLowerCase().includes(q) ||
      row.branchName.toLowerCase().includes(q) ||
      (row.roleTitle ?? "").toLowerCase().includes(q);
    const matchesBranch = branchFilter === ALL || row.branchName === branchFilter;
    const matchesRole = roleFilter === ALL || row.roleTitle === roleFilter;
    const matchesStatus = statusFilter === ALL || row.skillFitStatus === statusFilter;
    return matchesQuery && matchesBranch && matchesRole && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const selectablePageRows = pageRows.filter((r) => r.pendingPlanId);
  const allPageSelected =
    selectablePageRows.length > 0 && selectablePageRows.every((r) => selected.has(r.id));

  function resetToFirstPage() {
    setPage(1);
    setSelected(new Set());
  }

  function goToPage(next: number) {
    setPage(next);
    setSelected(new Set());
  }

  function toggleRow(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAllOnPage() {
    setSelected((prev) => {
      if (allPageSelected) {
        const next = new Set(prev);
        for (const r of selectablePageRows) next.delete(r.id);
        return next;
      }
      const next = new Set(prev);
      for (const r of selectablePageRows) next.add(r.id);
      return next;
    });
  }

  const selectedPlanIds = pageRows
    .filter((r) => selected.has(r.id) && r.pendingPlanId)
    .map((r) => r.pendingPlanId as string);

  function bulkApprove() {
    startTransition(async () => {
      await bulkApproveActionPlans(selectedPlanIds);
      setSelected(new Set());
    });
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
        {branches.length > 1 && (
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
        )}
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            resetToFirstPage();
          }}
          className="rounded-md border px-3 py-2 text-sm bg-background"
          aria-label="Filter by department"
        >
          <option value={ALL}>All departments</option>
          {roles.map((r) => (
            <option key={r} value={r}>
              {r}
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
          aria-label="Filter by skill fit status"
        >
          <option value={ALL}>All statuses</option>
          {SKILL_FIT_STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {SKILL_FIT_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => downloadCsv(filtered)}
        >
          <Download className="size-3.5" aria-hidden />
          Export CSV
        </Button>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {filtered.length === rows.length
            ? `${rows.length} employee${rows.length === 1 ? "" : "s"}`
            : `${filtered.length} of ${rows.length} employees`}
        </p>
        {canManageActionPlan && selected.size > 0 && (
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground">{selected.size} selected</p>
            <Button size="sm" disabled={isPending} onClick={bulkApprove}>
              Approve {selected.size}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            {canManageActionPlan && (
              <TableHead className="w-10">
                <input
                  type="checkbox"
                  checked={allPageSelected}
                  disabled={selectablePageRows.length === 0}
                  onChange={toggleSelectAllOnPage}
                  aria-label="Select all rows with a pending plan on this page"
                />
              </TableHead>
            )}
            <TableHead>Name</TableHead>
            <TableHead>Branch</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Skill confidence</TableHead>
            <TableHead>Needs review</TableHead>
            {canManageActionPlan && <TableHead>Quick action</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {pageRows.map((row) => (
            <TableRow key={row.id}>
              {canManageActionPlan && (
                <TableCell>
                  {row.pendingPlanId && (
                    <input
                      type="checkbox"
                      checked={selected.has(row.id)}
                      onChange={() => toggleRow(row.id)}
                      aria-label={`Select ${row.fullName}`}
                    />
                  )}
                </TableCell>
              )}
              <TableCell>
                <Link href={`${basePath}/${row.id}`} className="font-medium hover:underline">
                  {row.fullName}
                </Link>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{row.branchName}</TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {row.roleTitle ?? "—"}
              </TableCell>
              <TableCell>
                <SkillFitStatusPill status={row.skillFitStatus} />
              </TableCell>
              <TableCell>
                {row.worstTier ? (
                  <ClarityBadge tier={row.worstTier} showLabel={false} />
                ) : (
                  <span className="text-xs text-muted-foreground">No findings</span>
                )}
              </TableCell>
              <TableCell>
                {row.flagged && (
                  <span className="text-xs font-medium text-amber-900 dark:text-amber-300">
                    Yes
                  </span>
                )}
              </TableCell>
              {canManageActionPlan && (
                <TableCell>
                  {row.pendingPlanId ? (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            await approveAndAssign(row.pendingPlanId as string);
                          })
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            await sendToBranchFirst(row.pendingPlanId as string);
                          })
                        }
                      >
                        Send to branch
                      </Button>
                    </div>
                  ) : row.proposableFindingId ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          await proposeReskillingPlan(row.proposableFindingId as string);
                        })
                      }
                    >
                      Propose plan
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={canManageActionPlan ? 8 : 6}
                className="text-center text-sm text-muted-foreground"
              >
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
              onClick={() => goToPage(Math.max(1, currentPage - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => goToPage(Math.min(totalPages, currentPage + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
