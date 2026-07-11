import Link from "next/link";
import { Home, Map } from "lucide-react";

// Every /demo/* screen previously had only a single "back one level" link
// and no way out — a dead end once you were a few clicks deep (e.g.
// /demo/clean/EMP-0001). This persistent bar fixes that: always reachable,
// regardless of how deep the current page is.
export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center gap-4 border-b px-4 py-2 text-sm">
        <Link href="/demo" className="font-medium hover:underline">
          Decision output demo
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link
          href="/"
          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground hover:underline"
        >
          <Home className="size-3.5" aria-hidden />
          App home
        </Link>
        <Link
          href="/roadmap"
          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground hover:underline"
        >
          <Map className="size-3.5" aria-hidden />
          Roadmap
        </Link>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
