import type { Metadata } from "next";
import { CheckCircle2, Clock, Wrench } from "lucide-react";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent } from "@/components/ui/card";
import { ComplaintListTable } from "@/components/complaints/complaint-list-table";
import { requireRole } from "@/lib/auth";
import { getCategories, listComplaints } from "@/lib/data-service";

export const metadata: Metadata = {
  title: "Maintenance Staff Dashboard",
};

export default async function StaffDashboardPage() {
  const session = await requireRole(["staff", "admin"], "/staff");
  const [complaints, categories] = await Promise.all([
    listComplaints(session),
    getCategories(session),
  ]);

  const todo = complaints.filter((c) => c.status === "assigned").length;
  const inProgress = complaints.filter((c) => c.status === "in_progress").length;
  const done = complaints.filter((c) =>
    ["resolved", "closed"].includes(c.status)
  ).length;

  return (
    <PortalShell profile={session.profile}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Assigned Maintenance Tasks
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {session.profile.staff_specialty
              ? `Specialty: ${session.profile.staff_specialty} · `
              : ""}
            Open a ticket to update progress, add notes, and upload proof photos.
          </p>
        </div>

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Newly Assigned</p>
                <p className="text-2xl font-bold mt-1">{todo}</p>
              </div>
              <Clock className="h-6 w-6 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">In Progress</p>
                <p className="text-2xl font-bold mt-1">{inProgress}</p>
              </div>
              <Wrench className="h-6 w-6 text-orange-accent" aria-hidden="true" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold mt-1">{done}</p>
              </div>
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            </CardContent>
          </Card>
        </div>

        <ComplaintListTable
          complaints={complaints}
          categories={categories}
          showStudentCol
          emptyTitle="No tasks assigned to you yet"
          emptyDescription="Tasks assigned by hostel wardens or administrators will appear here."
        />
      </div>
    </PortalShell>
  );
}
