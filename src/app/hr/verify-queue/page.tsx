import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ClarityBadge } from "@/components/clarity/clarity-badge";
import { Button } from "@/components/ui/button";
import { confirmMatch, rejectMatch, markSeparatePerson, resolveSkillGapDispute } from "./actions";

export default async function VerifyQueuePage() {
  await requireHr();

  const identityItems = await prisma.verifyQueueItem.findMany({
    where: { sourceType: "IDENTITY_MATCH" },
    include: {
      identityMatch: { include: { sourceRecord: { include: { branch: true } } } },
    },
    orderBy: { createdAt: "asc" },
  });

  const skillGapItems = await prisma.verifyQueueItem.findMany({
    where: { sourceType: "SKILL_GAP_FINDING" },
    include: {
      skillGapFinding: { include: { employee: true, branch: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const isEmpty = identityItems.length === 0 && skillGapItems.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Needs your review</h1>
        <p className="text-sm text-muted-foreground">
          Records we&apos;re not confident about yet.
        </p>
      </div>

      {isEmpty ? (
        <p className="text-sm text-muted-foreground">
          Nothing to review right now. New items land here when we&apos;re not
          sure enough to guess on our own.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {identityItems.map((item) => {
            const match = item.identityMatch!;
            const record = match.sourceRecord;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-md border px-4 py-3"
              >
                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-sm font-medium">{record.rawFullName}</p>
                    <p className="text-xs text-muted-foreground">
                      {record.branch.name} · {record.rawRoleTitle ?? "Unknown role"} ·{" "}
                      {record.sourceSystem}
                    </p>
                  </div>
                  <ClarityBadge tier={match.confidenceTier} />
                </div>
                <div className="flex gap-2">
                  <form action={confirmMatch.bind(null, item.id)}>
                    <Button type="submit" size="sm">
                      Confirm match
                    </Button>
                  </form>
                  <form action={rejectMatch.bind(null, item.id)}>
                    <Button type="submit" size="sm" variant="outline">
                      Not a match
                    </Button>
                  </form>
                  <form action={markSeparatePerson.bind(null, item.id)}>
                    <Button type="submit" size="sm" variant="outline">
                      Mark as separate person
                    </Button>
                  </form>
                </div>
              </div>
            );
          })}

          {skillGapItems.map((item) => {
            const finding = item.skillGapFinding!;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-md border px-4 py-3"
              >
                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-sm font-medium">
                      {finding.employee.fullName} — {finding.skillName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {finding.branch.name} · Disputed by branch manager
                    </p>
                  </div>
                  <ClarityBadge tier={finding.confidenceTier} />
                </div>
                <form action={resolveSkillGapDispute.bind(null, item.id)}>
                  <Button type="submit" size="sm">
                    Mark reviewed
                  </Button>
                </form>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
