import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { toggleRoleMapSignOff } from "./actions";

export default async function TrustScorePage() {
  await requireHr();

  const branches = await prisma.branch.findMany({
    include: { trustScoreSnapshot: true },
    orderBy: { name: "asc" },
  });

  const roleMapEntries = await prisma.roleMapEntry.findMany({
    include: { branch: true },
    orderBy: [{ branch: { name: "asc" } }, { rawTitle: "asc" }],
  });

  const network = branches.reduce(
    (acc, b) => {
      if (!b.trustScoreSnapshot) return acc;
      acc.verified += b.trustScoreSnapshot.verifiedCount;
      acc.inferred += b.trustScoreSnapshot.inferredCount;
      acc.unknown += b.trustScoreSnapshot.unknownCount;
      return acc;
    },
    { verified: 0, inferred: 0, unknown: 0 }
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Data trust</h1>
        <p className="text-sm text-muted-foreground">
          How complete and reliable your employee records are.
        </p>
      </div>

      <div className="flex gap-6">
        <TierSummary label="Confirmed from a trusted system" count={network.verified} />
        <TierSummary label="Our best guess, based on patterns" count={network.inferred} />
        <TierSummary label="No data yet" count={network.unknown} />
      </div>

      <Button variant="outline" size="sm" className="w-fit" render={<Link href="/hr/verify-queue" />}>
        Review unresolved matches
      </Button>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="identity">Identity & job titles</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Branch</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Inferred</TableHead>
                <TableHead>No data yet</TableHead>
                <TableHead>Foundation status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {branches.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>{b.name}</TableCell>
                  <TableCell>{b.trustScoreSnapshot?.verifiedCount ?? 0}</TableCell>
                  <TableCell>{b.trustScoreSnapshot?.inferredCount ?? 0}</TableCell>
                  <TableCell>{b.trustScoreSnapshot?.unknownCount ?? 0}</TableCell>
                  <TableCell>
                    {b.foundationMet ? "Foundation met" : "Not ready yet"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="identity">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Branch</TableHead>
                <TableHead>Raw title</TableHead>
                <TableHead>Standard title</TableHead>
                <TableHead>Sign-off</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roleMapEntries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>{entry.branch.name}</TableCell>
                  <TableCell>{entry.rawTitle}</TableCell>
                  <TableCell>{entry.standardTitle ?? "—"}</TableCell>
                  <TableCell>
                    <form
                      action={toggleRoleMapSignOff.bind(null, entry.id, !entry.signedOff)}
                    >
                      <Button variant={entry.signedOff ? "secondary" : "outline"} size="sm" type="submit">
                        {entry.signedOff ? "Signed off" : "Sign off"}
                      </Button>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TierSummary({ label, count }: { label: string; count: number }) {
  return (
    <div className="rounded-md border px-4 py-3">
      <p className="text-2xl font-semibold">{count}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
