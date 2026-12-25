"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import type { NotificationItem } from "@/types/database";
import { formatDateTime } from "@/lib/utils";

export function NotificationsClient({
  initialItems,
}: {
  initialItems: NotificationItem[];
}) {
  const router = useRouter();
  const [items, setItems] = React.useState(initialItems);
  const unread = items.filter((n) => !n.is_read).length;

  async function markAllRead() {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success("All notifications marked as read.");
      router.refresh();
    }
  }

  async function markOneRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {unread} unread notification{unread === 1 ? "" : "s"}
        </p>
        {unread > 0 ? (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all as read
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Updates on your complaints, staff assignments, replies, and SLA alerts will appear here."
        />
      ) : (
        <Card className="divide-y overflow-hidden">
          {items.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 p-4 transition-colors ${
                n.is_read ? "opacity-75" : "bg-orange-50/40 dark:bg-orange-950/15"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                {n.type === "safety_alert" || n.type === "escalated" ? (
                  <ShieldAlert className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                ) : (
                  <span
                    className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${
                      n.is_read ? "bg-slate-300 dark:bg-slate-600" : "bg-orange-accent"
                    }`}
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{n.title}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                  <p className="text-xs text-muted-foreground/80 mt-1">
                    {formatDateTime(n.created_at)}
                    {n.email_sent ? " · Email sent" : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.complaint_id ? (
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      href={`/complaints/${n.complaint_id}`}
                      onClick={() => !n.is_read && markOneRead(n.id)}
                    >
                      View Ticket
                    </Link>
                  </Button>
                ) : !n.is_read ? (
                  <Button size="sm" variant="ghost" onClick={() => markOneRead(n.id)}>
                    Mark read
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
