import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { listComplaints } from "@/lib/data-service";
import { csvCell } from "@/lib/utils";
import type { ComplaintPriority, ComplaintStatus } from "@/types/database";

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const rows = await listComplaints(session, {
    search: searchParams.get("search") ?? undefined,
    status: (searchParams.get("status") as ComplaintStatus | "all") ?? "all",
    priority: (searchParams.get("priority") as ComplaintPriority | "all") ?? "all",
    categoryId: searchParams.get("categoryId") ?? "all",
    blockId: searchParams.get("blockId") ?? "all",
    escalatedOnly: searchParams.get("escalated") === "true",
    safetyOnly: searchParams.get("safety") === "true",
  });

  const headers = [
    "Ticket ID",
    "Title",
    "Category",
    "Block",
    "Room",
    "Priority",
    "Status",
    "Student Name",
    "Roll Number",
    "Anonymous To Staff",
    "Safety/Ragging",
    "Escalated",
    "SLA Hours",
    "Assigned Staff",
    "Rating",
    "Created At",
    "Resolved At",
  ];

  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((r) =>
      [
        r.ticket_id,
        r.title,
        r.category_name,
        r.block_code,
        r.room_label,
        r.priority,
        r.status,
        r.student_name,
        r.student_roll_number ?? "",
        r.hide_identity ? "Yes" : "No",
        r.is_safety_emergency ? "Yes" : "No",
        r.is_escalated ? "Yes" : "No",
        r.sla_hours,
        r.assigned_staff_name ?? "Unassigned",
        r.rating ?? "",
        r.created_at,
        r.resolved_at ?? "",
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  const csv = lines.join("\r\n");
  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aditya-hostel-complaints-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
