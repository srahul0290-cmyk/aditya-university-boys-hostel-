import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isDevDemoMode, isSupabaseConfigured } from "@/lib/env";
import { readDemoDb, verifyPassword } from "@/lib/demo-store";
import { setDemoSessionCookie } from "@/lib/auth";
import { createClient as createSupabaseServer } from "@/lib/supabase/server";
import { ROLE_HOME } from "@/lib/constants";
import type { UserRole } from "@/types/database";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`login:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid login details." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  if (isDevDemoMode() || !isSupabaseConfigured()) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Authentication service is not configured." },
        { status: 500 }
      );
    }

    const db = readDemoDb();
    const user = db.users.find((u) => u.profile.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }
    if (!user.profile.is_active) {
      return NextResponse.json(
        { error: "Your account is deactivated. Contact the hostel admin." },
        { status: 403 }
      );
    }

    await setDemoSessionCookie(user.profile.id);
    return NextResponse.json({
      user: user.profile,
      redirectTo: ROLE_HOME[user.profile.role],
    });
  }

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data.user) {
    return NextResponse.json(
      { error: error?.message || "Invalid email or password." },
      { status: 401 }
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .single();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return NextResponse.json(
      { error: "Your account is inactive or incomplete. Contact the hostel admin." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    user: profile,
    redirectTo: ROLE_HOME[profile.role as UserRole],
  });
}
