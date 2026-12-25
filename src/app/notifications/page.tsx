import type { Metadata } from "next";
import { PortalShell } from "@/components/portal-shell";
import { NotificationsClient } from "@/components/notifications-client";
import { requireSession } from "@/lib/auth";
import { listNotifications } from "@/lib/data-service";

export const metadata: Metadata = {
  title: "Notifications",
};

export default async function NotificationsPage() {
  const session = await requireSession("/notifications");
  const items = await listNotifications(session);

  return (
    <PortalShell profile={session.profile}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time updates for complaint activity, replies, and SLA escalations.
          </p>
        </div>
        <NotificationsClient initialItems={items} />
      </div>
    </PortalShell>
  );
}
