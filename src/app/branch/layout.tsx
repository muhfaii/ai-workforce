import Link from "next/link";
import { LayoutDashboard, Radar, Users, RefreshCw, type LucideIcon } from "lucide-react";
import { requireBranchManager } from "@/lib/dal";
import { switchPersona } from "@/app/actions/persona";
import { Button } from "@/components/ui/button";

// IA decision 2.2: no Verify Queue nav item here — disputes are created
// inline on the screen where the finding is seen.
const NAV_ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/branch", label: "My branch", icon: LayoutDashboard },
  { href: "/branch/skill-radar", label: "My team's skills", icon: Radar },
  { href: "/branch/team", label: "My team", icon: Users },
];

export default async function BranchLayout({ children }: { children: React.ReactNode }) {
  const persona = await requireBranchManager();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b px-4 py-3 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Medika Nusantara</p>
          <p className="text-xs text-muted-foreground">{persona.branchName}</p>
        </div>
        <form action={switchPersona}>
          <Button variant="ghost" size="sm" type="submit" className="gap-2">
            <RefreshCw className="size-4" aria-hidden />
            Switch persona
          </Button>
        </form>
      </header>
      <nav className="flex gap-1 border-b px-4 py-2">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
          >
            <item.icon className="size-4 text-muted-foreground" aria-hidden />
            {item.label}
          </Link>
        ))}
      </nav>
      <main className="flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}
