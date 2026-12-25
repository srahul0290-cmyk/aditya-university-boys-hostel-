import { NextResponse, type NextRequest } from "next/server";
import { isDevDemoMode, isSupabaseConfigured } from "@/lib/env";
import { updateSessionAndGuard } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  // In real Supabase mode, refresh session cookies and enforce RBAC in middleware.
  if (!isDevDemoMode() && isSupabaseConfigured()) {
    return updateSessionAndGuard(request);
  }
  // In dev demo mode, route guards run inside Server Components / API routes via Node crypto HMAC.
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
