import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { isDevDemoMode, isSupabaseConfigured } from "@/lib/env";
import { runSlaEscalation } from "@/lib/data-service";

function isSecretValid(request: Request): boolean {
  const configured = process.env.CRON_SECRET;
  if (!configured || configured.length < 12) return false;
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(configured);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Triggers automatic SLA escalation:
 * - Unresolved > 48h (standard) or > 4h (urgent/safety) -> Escalated to Admin.
 * Authorized by either CRON_SECRET bearer header or an active Admin session.
 */
export async function POST(request: Request) {
  const hasCronAuth = isSecretValid(request);
  if (!hasCronAuth) {
    const session = await getCurrentSession();
    if (!session || session.profile.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const mode = isDevDemoMode() || !isSupabaseConfigured() ? "demo" : "supabase";
  try {
    const escalatedCount = await runSlaEscalation(mode);
    return NextResponse.json({
      ok: true,
      escalatedCount,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Escalation failed." },
      { status: 500 }
    );
  }
}
