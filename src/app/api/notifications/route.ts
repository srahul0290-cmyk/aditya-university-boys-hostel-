import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { listNotifications, markNotificationRead } from "@/lib/data-service";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const notifications = await listNotifications(session);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let id: string | undefined;
  try {
    const body = (await request.json()) as { id?: string };
    id = body.id;
  } catch {
    // Allow empty body to mean "mark all read"
  }

  await markNotificationRead(session, id);
  return NextResponse.json({ ok: true });
}
