import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isDevDemoMode, isSupabaseConfigured } from "@/lib/env";
import { createClient as createSupabaseServer } from "@/lib/supabase/server";
import { readDemoDb } from "@/lib/demo-store";
import { ROLE_HOME } from "@/lib/constants";
import type { Profile, UserRole } from "@/types/database";

const DEMO_COOKIE_NAME = "auh_demo_session";

function getDemoSessionSecret(): string {
  const globalObj = globalThis as unknown as { __auhDemoSecret?: string };
  if (process.env.CRON_SECRET && process.env.CRON_SECRET.length >= 16) {
    return process.env.CRON_SECRET;
  }
  if (!globalObj.__auhDemoSecret) {
    globalObj.__auhDemoSecret = "dev-only-aditya-hostel-session-secret";
  }
  return globalObj.__auhDemoSecret;
}

export function signDemoSession(userId: string): string {
  const exp = Date.now() + 7 * 24 * 3600 * 1000;
  const payload = `${userId}.${exp}`;
  const sig = crypto
    .createHmac("sha256", getDemoSessionSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyDemoSessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!userId || !Number.isFinite(exp) || exp < Date.now()) return null;

  const expected = crypto
    .createHmac("sha256", getDemoSessionSecret())
    .update(`${userId}.${expStr}`)
    .digest("hex");

  const sigBuf = Buffer.from(sig, "hex");
  const expBuf = Buffer.from(expected, "hex");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return userId;
}

export async function setDemoSessionCookie(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE_NAME, signDemoSession(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 3600,
  });
}

export async function clearDemoSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE_NAME);
}

export interface SessionContext {
  profile: Profile;
  wardenBlockIds: string[];
  mode: "supabase" | "demo";
}

export async function getCurrentSession(): Promise<SessionContext | null> {
  // Always read request cookies so Next.js treats routes calling auth as dynamic.
  const cookieStore = await cookies();

  if (isDevDemoMode() || !isSupabaseConfigured()) {
    if (process.env.NODE_ENV === "production") return null;
    const token = cookieStore.get(DEMO_COOKIE_NAME)?.value;
    const userId = verifyDemoSessionToken(token);
    if (!userId) return null;
    const db = readDemoDb();
    const rec = db.users.find((u) => u.profile.id === userId);
    if (!rec || !rec.profile.is_active) return null;
    return {
      profile: rec.profile,
      wardenBlockIds: rec.wardenBlockIds,
      mode: "demo",
    };
  }

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.is_active) return null;

  let wardenBlockIds: string[] = [];
  if (profile.role === "warden") {
    const ids = new Set<string>();
    if (profile.block_id) ids.add(profile.block_id);
    const { data: wb } = await supabase
      .from("warden_blocks")
      .select("block_id")
      .eq("warden_id", user.id);
    for (const row of wb ?? []) ids.add(row.block_id);
    wardenBlockIds = Array.from(ids);
  }

  return {
    profile: profile as Profile,
    wardenBlockIds,
    mode: "supabase",
  };
}

export async function requireSession(nextPath?: string): Promise<SessionContext> {
  const session = await getCurrentSession();
  if (!session) {
    redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  }
  return session;
}

export async function requireRole(
  allowed: UserRole[],
  nextPath?: string
): Promise<SessionContext> {
  const session = await requireSession(nextPath);
  if (!allowed.includes(session.profile.role)) {
    redirect(ROLE_HOME[session.profile.role]);
  }
  return session;
}
