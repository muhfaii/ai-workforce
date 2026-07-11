import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { loadDatasetA, loadDatasetB } from "@/lib/demo/load";
import { buildEmployeeDetail } from "@/lib/demo/derive";
import { ClarityBadge } from "@/components/clarity/clarity-badge";
import { CompletenessMeter } from "@/components/clarity/completeness-meter";
import {
  EmployeeStatusCallout,
  GenericReviewCallout,
  StartDateConflictCallout,
} from "@/components/clarity/review-drawer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { hris, ats } = loadDatasetA();
  const { master, skillsResolved } = loadDatasetB();
  const detail = buildEmployeeDetail(id, hris, master, skillsResolved, ats);
  return { title: detail ? detail.fullName : "Employee not found" };
}

export default async function DemoEmployeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { hris, ats } = loadDatasetA();
  const { master, skillsResolved } = loadDatasetB();

  const detail = buildEmployeeDetail(id, hris, master, skillsResolved, ats);
  if (!detail) notFound();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 p-8">
      <div>
        <Link
          href="/demo/clean"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Clean — resolved decision output
        </Link>
        <h1 className="text-2xl font-semibold">{detail.fullName}</h1>
        <p className="text-sm text-muted-foreground">
          {detail.branch} · {detail.standardizedRole}
        </p>
      </div>

      {detail.flagged && (
        <div className="flex flex-col gap-2">
          {detail.reviewReasons.map((reason) => {
            if (reason.startsWith("HRIS/ATS start date conflict")) {
              return (
                <StartDateConflictCallout
                  key={reason}
                  employeeName={detail.fullName}
                  hrisStartDate={detail.hrisStartDate}
                  atsStartDate={detail.atsStartDate}
                />
              );
            }
            if (reason.startsWith("Employee status:")) {
              return (
                <EmployeeStatusCallout
                  key={reason}
                  employeeName={detail.fullName}
                  status={reason.replace("Employee status:", "").trim()}
                />
              );
            }
            return (
              <GenericReviewCallout key={reason} message={reason} title="Needs review" />
            );
          })}
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Overall decision</h2>
        <div className="flex gap-8">
          <ClarityBadge tier={detail.tier} />
          <CompletenessMeter
            complete={Math.round(detail.skillDataConfidence * 100)}
            total={100}
            scope="Skill data confidence"
          />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Identity resolution</h2>
        <div className="grid grid-cols-2 gap-6">
          <div className="flex flex-col gap-2 rounded-md border p-4">
            <p className="text-xs text-muted-foreground">Raw HRIS row (Dataset A)</p>
            <p className="text-sm">Job title: {detail.rawJobTitle}</p>
            <p className="text-sm">Branch: {detail.rawBranch}</p>
            <p className="text-sm">Status: {detail.rawStatus}</p>
            <p className="text-sm">Start date: {detail.hrisStartDate}</p>
          </div>
          <div className="flex flex-col gap-2 rounded-md border p-4">
            <p className="text-xs text-muted-foreground">Resolved (Dataset B)</p>
            <p className="text-sm">
              Matched to: {detail.atsCandidateId ?? "no ATS record found"}
            </p>
            <p className="text-sm">Method: {detail.identityMethod}</p>
            <p className="text-sm">Confidence: {detail.identityConfidence.toFixed(2)}</p>
            {detail.dateConflict && (
              <p className="text-sm text-muted-foreground">
                HRIS/ATS start date conflict — see review reasons above
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Skills ({detail.skills.length})</h2>
        {detail.skills.length === 0 ? (
          <p className="text-sm text-muted-foreground">No skill data recorded.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {detail.skills.map((skill) => (
              <div
                key={skill.skill}
                className="flex items-center justify-between gap-4 rounded-md border px-4 py-3"
              >
                <div>
                  <p className="text-sm">{skill.skill}</p>
                  <p className="text-xs text-muted-foreground">{skill.status}</p>
                </div>
                <ClarityBadge tier={skill.tier} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
