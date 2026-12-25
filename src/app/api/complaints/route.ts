import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { createComplaint, listComplaints } from "@/lib/data-service";
import { createComplaintSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import type { ComplaintPriority, ComplaintStatus } from "@/types/database";

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const complaints = await listComplaints(session, {
    search: searchParams.get("search") ?? undefined,
    status: (searchParams.get("status") as ComplaintStatus | "all") ?? "all",
    priority: (searchParams.get("priority") as ComplaintPriority | "all") ?? "all",
    categoryId: searchParams.get("categoryId") ?? "all",
    blockId: searchParams.get("blockId") ?? "all",
    escalatedOnly: searchParams.get("escalated") === "true",
    safetyOnly: searchParams.get("safety") === "true",
  });

  return NextResponse.json({ complaints });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.profile.role !== "student" && session.profile.role !== "admin") {
    return NextResponse.json(
      { error: "Only students can submit hostel complaints." },
      { status: 403 }
    );
  }

  const rl = await checkRateLimit(`complaint:${session.profile.id}`, 10, 60_000 * 10);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "You have submitted too many complaints recently. Please wait a few minutes." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createComplaintSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check the complaint details." },
      { status: 400 }
    );
  }

  try {
    const complaint = await createComplaint(session, parsed.data);
    return NextResponse.json({ complaint }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to submit complaint." },
      { status: 400 }
    );
  }
}
