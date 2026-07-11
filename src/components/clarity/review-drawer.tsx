"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { ReviewCallout } from "@/components/clarity/review-callout";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

// Shared shell: the amber ReviewCallout as trigger, a slide-in panel with
// the reason-specific detail as its content. Keeps the reviewer in the
// list/detail page they were already on instead of navigating away.
function ReviewDrawerCallout({
  message,
  ctaLabel = "Review →",
  title,
  description,
  children,
}: {
  message: string;
  ctaLabel?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ReviewCallout message={message} ctaLabel={ctaLabel} onReview={() => setOpen(true)} />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            {description && <SheetDescription>{description}</SheetDescription>}
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto">{children}</div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function ResolvedNotice({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed py-10 text-center">
      <CheckCircle2 className="size-6 text-emerald-600" aria-hidden />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

function SourceValueCard({
  system,
  field,
  value,
}: {
  system: string;
  field: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-md border p-3">
      <p className="text-xs font-medium text-muted-foreground">{system}</p>
      <p className="text-xs text-muted-foreground">{field}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}

function daysBetween(a: string, b: string): number {
  const ms = Math.abs(new Date(a).getTime() - new Date(b).getTime());
  return Math.round(ms / 86_400_000);
}

// Conflict: HRIS employee record and ATS offer letter disagree on start
// date. Resolution is picking which source wins (or entering the true
// date by hand) — those are the only three ways this actually gets closed.
export function StartDateConflictCallout({
  employeeName,
  hrisStartDate,
  atsStartDate,
}: {
  employeeName: string;
  hrisStartDate: string;
  atsStartDate: string | null;
}) {
  const [resolution, setResolution] = useState<"hris" | "ats" | null>(null);
  const diffDays = atsStartDate ? daysBetween(hrisStartDate, atsStartDate) : null;

  return (
    <ReviewDrawerCallout
      message={`HRIS/ATS start date conflict${diffDays !== null ? ` (${diffDays} days)` : ""}`}
      title="Start date conflict"
      description={`${employeeName}'s start date differs between HRIS and the ATS offer letter.`}
    >
      {resolution ? (
        <ResolvedNotice
          label={
            resolution === "hris"
              ? `Kept HRIS date: ${hrisStartDate}`
              : `Kept ATS date: ${atsStartDate}`
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <SourceValueCard system="HRIS" field="Start date" value={hrisStartDate} />
            <SourceValueCard
              system="ATS"
              field="Offer start date"
              value={atsStartDate ?? "No record"}
            />
          </div>
          {diffDays !== null && (
            <p className="text-xs text-muted-foreground">
              {diffDays}-day gap between the two sources.
            </p>
          )}
          <SheetFooter>
            <Button variant="outline" size="sm" onClick={() => setResolution("ats")}>
              Use ATS date
            </Button>
            <Button size="sm" onClick={() => setResolution("hris")}>
              Use HRIS date
            </Button>
          </SheetFooter>
        </>
      )}
    </ReviewDrawerCallout>
  );
}

// Flag: HRIS reports a non-active status (On Leave, Resigned, ...) that
// changes whether this person should count toward staffing/skill totals.
// Resolution is a simple acknowledge, since HR doesn't own the HRIS value —
// they're confirming they've seen it and accounting for it downstream.
export function EmployeeStatusCallout({
  employeeName,
  status,
}: {
  employeeName: string;
  status: string;
}) {
  const [acknowledged, setAcknowledged] = useState(false);

  return (
    <ReviewDrawerCallout
      message={`Employee status: ${status}`}
      title="Employee status"
      description={`${employeeName}'s HRIS record reports a non-active status.`}
    >
      {acknowledged ? (
        <ResolvedNotice label="Acknowledged" />
      ) : (
        <>
          <SourceValueCard system="HRIS" field="Employee status" value={status} />
          <p className="text-xs text-muted-foreground">
            This employee is excluded from skill-fit totals while their status is non-active.
          </p>
          <SheetFooter>
            <Button size="sm" onClick={() => setAcknowledged(true)}>
              Acknowledge
            </Button>
          </SheetFooter>
        </>
      )}
    </ReviewDrawerCallout>
  );
}

// Fallback for review reasons that don't have a dedicated drawer yet —
// still opens a panel instead of doing nothing, with a plain acknowledge.
export function GenericReviewCallout({
  message,
  title,
  description,
}: {
  message: string;
  title: string;
  description?: string;
}) {
  const [acknowledged, setAcknowledged] = useState(false);
  return (
    <ReviewDrawerCallout message={message} title={title} description={description}>
      {acknowledged ? (
        <ResolvedNotice label="Acknowledged" />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{message}</p>
          <SheetFooter>
            <Button size="sm" onClick={() => setAcknowledged(true)}>
              Acknowledge
            </Button>
          </SheetFooter>
        </>
      )}
    </ReviewDrawerCallout>
  );
}
