import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import {
  assignStaffToComplaint,
  getComplaintDetail,
  rateComplaint,
  reopenComplaint,
  updateComplaintStatus,
} from "@/lib/data-service";
import {
  assignStaffSchema,
  rateComplaintSchema,
  reopenComplaintSchema,
  updateStatusSchema,
} from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const detail = await getComplaintDetail(session, id);
  if (!detail) {
    return NextResponse.json({ error: "Complaint not found." }, { status: 404 });
  }
  return NextResponse.json(detail);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  let body: { action?: string; [key: string]: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  try {
    switch (body.action) {
      case "assign": {
        const parsed = assignStaffSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
        }
        const updated = await assignStaffToComplaint(
          session,
          id,
          parsed.data.staff_id,
          parsed.data.note
        );
        return NextResponse.json({ complaint: updated });
      }
      case "status": {
        const parsed = updateStatusSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
        }
        const updated = await updateComplaintStatus(
          session,
          id,
          parsed.data.status,
          parsed.data.note
        );
        return NextResponse.json({ complaint: updated });
      }
      case "reopen": {
        const parsed = reopenComplaintSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
        }
        const updated = await reopenComplaint(session, id, parsed.data.reason);
        return NextResponse.json({ complaint: updated });
      }
      case "rate": {
        const parsed = rateComplaintSchema.safeParse({
          rating: Number(body.rating),
          feedback: body.feedback,
        });
        if (!parsed.success) {
          return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
        }
        const updated = await rateComplaint(
          session,
          id,
          parsed.data.rating,
          parsed.data.feedback
        );
        return NextResponse.json({ complaint: updated });
      }
      default:
        return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update complaint." },
      { status: 400 }
    );
  }
}
