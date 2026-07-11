import Link from "next/link";
import { requireHr } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ScoreWithTrend } from "@/components/clarity/score-with-trend";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function HrBranchPulsePage() {
  await requireHr();

  const branches = await prisma.branch.findMany({
    include: { pulseScore: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Branch health</h1>
        <p className="text-sm text-muted-foreground">
          Compared to last month.
        </p>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Branch</TableHead>
            <TableHead>Health score</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {branches.map((b) => (
            <TableRow key={b.id}>
              <TableCell>
                <Link href={`/hr/branch-pulse/${b.id}`} className="hover:underline">
                  {b.name}
                </Link>
              </TableCell>
              <TableCell>
                {b.foundationMet && b.pulseScore ? (
                  <ScoreWithTrend value={b.pulseScore.score} trendDelta={b.pulseScore.trendDelta} />
                ) : (
                  <span className="text-sm text-muted-foreground">
                    Not ready yet
                  </span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
