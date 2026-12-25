import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FileText,
  PlusCircle,
  ShieldAlert,
  Star,
} from "lucide-react";
import { PortalShell } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ComplaintListTable } from "@/components/complaints/complaint-list-table";
import { requireRole } from "@/lib/auth";
import { getCategories, listComplaints } from "@/lib/data-service";

export const metadata: Metadata = {
  title: "Student Dashboard",
};

export default async function StudentDashboardPage() {
  const session = await requireRole(["student", "admin"], "/student");
  const [complaints, categories] = await Promise.all([
    listComplaints(session),
    getCategories(session),
  ]);

  const total = complaints.length;
  const openCount = complaints.filter(
    (c) => !["resolved", "closed"].includes(c.status)
  ).length;
  const awaitingRating = complaints.filter(
    (c) => c.status === "resolved" && c.rating === null
  ).length;
  const closedCount = complaints.filter((c) => c.status === "closed").length;

  return (
    <PortalShell profile={session.profile}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              My Hostel Complaints
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Track progress, reply to maintenance staff, reopen, or rate resolved tickets.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild className="border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400">
              <Link href="/complaints/new?category=ragging_safety">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Safety / Ragging
              </Link>
            </Button>
            <Button variant="accent" asChild>
              <Link href="/complaints/new">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                New Complaint
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Tickets" value={total} icon={FileText} tone="navy" />
          <StatCard label="Active / Open" value={openCount} icon={Clock} tone="orange" />
          <StatCard label="Ready to Rate" value={awaitingRating} icon={Star} tone="amber" />
          <StatCard label="Closed" value={closedCount} icon={CheckCircle2} tone="green" />
        </div>

        <ComplaintListTable
          complaints={complaints}
          categories={categories}
          showStudentCol={false}
          emptyTitle="No complaints submitted yet"
          emptyDescription="Need a repair or want to report a hostel issue? Raise your first ticket in under a minute."
          emptyAction={
            <Button variant="accent" asChild>
              <Link href="/complaints/new">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Raise a Complaint
              </Link>
            </Button>
          }
        />
      </div>
    </PortalShell>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  tone: "navy" | "orange" | "amber" | "green";
}) {
  const tones = {
    navy: "bg-navy/10 text-navy dark:bg-slate-800 dark:text-slate-200",
    orange: "bg-orange-accent/15 text-orange-accent",
    amber: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  };
  return (
    <Card>
      <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </CardContent>
    </Card>
  );
}
