import { NextResponse } from "next/server";
import { clearDemoSessionCookie } from "@/lib/auth";
import { isDevDemoMode, isSupabaseConfigured } from "@/lib/env";
import { createClient as createSupabaseServer } from "@/lib/supabase/server";

export async function POST() {
  if (isDevDemoMode() || !isSupabaseConfigured()) {
    await clearDemoSessionCookie();
    return NextResponse.json({ ok: true });
  }
  const supabase = await createSupabaseServer();
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
