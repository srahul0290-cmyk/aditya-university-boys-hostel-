import type { Metadata } from "next";
import { AlertTriangle, CheckCircle2, ClipboardList, UserCheck } from "lucide-react";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent } from "@/components/ui/card";
import { ComplaintListTable } from "@/components/complaints/complaint-list-table";
import { requireRole } from "@/lib/auth";
import { getCategories, listComplaints } from "@/lib/data-service";

export const metadata: Metadata = {
  title: "Warden Dashboard",
};

export default async function WardenDashboardPage() {
  const session = await requireRole(["warden", "admin"], "/warden");
  const [complaints, categories] = await Promise.all([
    listComplaints(session),
    getCategories(session),
  ]);

  const unassigned = complaints.filter(
    (c) => c.status === "submitted" && !c.assigned_to
  ).length;
  const active = complaints.filter((c) =>
    ["assigned", "in_progress"].includes(c.status)
  ).length;
  const escalated = complaints.filter((c) => c.is_escalated).length;
  const resolved = complaints.filter((c) =>
    ["resolved", "closed"].includes(c.status)
  ).length;

  return (
    <PortalShell profile={session.profile}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Hostel Block Warden Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review complaints for your assigned hostel block(s), assign maintenance
            staff, and monitor SLA deadlines. (Ragging &amp; safety reports route
            directly to Admin.)
          </p>
        </div>

        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <WardenStat label="Awaiting Assignment" value={unassigned} icon={ClipboardList} />
          <WardenStat label="Active In Block" value={active} icon={UserCheck} />
          <WardenStat label="Escalated / Overdue" value={escalated} icon={AlertTriangle} danger />
          <WardenStat label="Resolved / Closed" value={resolved} icon={CheckCircle2} />
        </div>

        <ComplaintListTable
          complaints={complaints}
          categories={categories}
          showStudentCol
          emptyTitle="No complaints in your assigned block(s)"
          emptyDescription="When students submit issues in your block, they will appear here for staff assignment."
        />
      </div>
    </PortalShell>
  );
}

function WardenStat({
  label,
  value,
  icon: Icon,
  danger = false,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  danger?: boolean;
}) {
  return (
    <Card className={danger && value > 0 ? "border-red-300 dark:border-red-900" : undefined}>
      <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className={`text-2xl font-bold mt-1 ${danger && value > 0 ? "text-red-600 dark:text-red-400" : ""}`}>
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
            danger
              ? "bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400"
              : "bg-navy/10 text-navy dark:bg-orange-accent/20 dark:text-orange-400"
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </CardContent>
    </Card>
  );
}
