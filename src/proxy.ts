import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Optimistic checks only (plain cookie read, no login). Real authorization
// happens server-side in the DAL (src/lib/dal.ts).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const persona = request.cookies.get("persona")?.value;

  const isHrRoute = pathname.startsWith("/hr");
  const isBranchRoute = pathname.startsWith("/branch");
  if (!isHrRoute && !isBranchRoute) return NextResponse.next();

  if (!persona) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  let role: string | undefined;
  try {
    role = JSON.parse(persona).role;
  } catch {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (isHrRoute && role !== "HR") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (isBranchRoute && role !== "BRANCH_MANAGER") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
