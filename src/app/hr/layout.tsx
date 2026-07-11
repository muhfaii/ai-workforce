import Link from "next/link";
import {
  LayoutDashboard,
  ShieldCheck,
  Radar,
  Users,
  Activity,
  Inbox,
  ClipboardList,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { requireHr } from "@/lib/dal";
import { switchPersona } from "@/app/actions/persona";
import { isActionPlanUnlocked } from "@/lib/action-plan-gate";
import { Button } from "@/components/ui/button";

const NAV_ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/hr", label: "Network overview", icon: LayoutDashboard },
  { href: "/hr/trust-score", label: "Data trust", icon: ShieldCheck },
  { href: "/hr/skill-radar", label: "Skill gaps", icon: Radar },
  { href: "/hr/employees", label: "Employees", icon: Users },
  { href: "/hr/branch-pulse", label: "Branch health", icon: Activity },
  { href: "/hr/verify-queue", label: "Needs your review", icon: Inbox },
];

export default async function HrLayout({ children }: { children: React.ReactNode }) {
  await requireHr();
  const actionPlanUnlocked = await isActionPlanUnlocked();

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 border-r bg-muted/30 px-4 py-6 flex flex-col gap-6">
        <div className="px-2">
          <p className="text-sm font-semibold">Medika Nusantara</p>
          <p className="text-xs text-muted-foreground">Centralized HR</p>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-muted"
            >
              <item.icon className="size-4 text-muted-foreground" aria-hidden />
              {item.label}
            </Link>
          ))}
          {actionPlanUnlocked ? (
            <Link
              href="/hr/action-plan"
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-muted"
            >
              <ClipboardList className="size-4 text-muted-foreground" aria-hidden />
              Reskilling plan
            </Link>
          ) : (
            <span
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground/50 cursor-not-allowed"
              title="Not available yet. We need Skill Radar to reach enough confidence before we can suggest a plan."
            >
              <ClipboardList className="size-4" aria-hidden />
              Reskilling plan
            </span>
          )}
        </nav>
        <form action={switchPersona} className="mt-auto px-2">
          <Button variant="ghost" size="sm" type="submit" className="w-full justify-start gap-2.5">
            <RefreshCw className="size-4" aria-hidden />
            Switch persona
          </Button>
        </form>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
