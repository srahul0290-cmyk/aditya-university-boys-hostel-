"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ComplaintListTable } from "@/components/complaints/complaint-list-table";
import type { ComplaintCategory, ComplaintView, HostelBlock } from "@/types/database";

const CHART_COLORS = [
  "#0B1F3A",
  "#F26522",
  "#2563EB",
  "#059669",
  "#D97706",
  "#7C3AED",
  "#DC2626",
  "#0891B2",
  "#64748B",
];

const STATUS_COLORS: Record<string, string> = {
  Submitted: "#64748B",
  Assigned: "#2563EB",
  "In Progress": "#F26522",
  Resolved: "#10B981",
  Closed: "#0B1F3A",
};

export function AdminDashboardClient({
  complaints,
  categories,
  blocks,
}: {
  complaints: ComplaintView[];
  categories: ComplaintCategory[];
  blocks: HostelBlock[];
}) {
  const router = useRouter();
  const [runningSla, setRunningSla] = React.useState(false);

  const total = complaints.length;
  const openCount = complaints.filter(
    (c) => !["resolved", "closed"].includes(c.status)
  ).length;
  const escalated = complaints.filter((c) => c.is_escalated);
  const safety = complaints.filter((c) => c.is_safety_emergency);
  const resolvedCount = complaints.filter((c) =>
    ["resolved", "closed"].includes(c.status)
  ).length;

  const avgRating = React.useMemo(() => {
    const rated = complaints.filter((c) => c.rating !== null);
    if (!rated.length) return null;
    const sum = rated.reduce((acc, r) => acc + (r.rating ?? 0), 0);
    return (sum / rated.length).toFixed(1);
  }, [complaints]);

  const byCategory = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const c of complaints) {
      map.set(c.category_name, (map.get(c.category_name) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [complaints]);

  const byStatus = React.useMemo(() => {
    const labels: Record<string, string> = {
      submitted: "Submitted",
      assigned: "Assigned",
      in_progress: "In Progress",
      resolved: "Resolved",
      closed: "Closed",
    };
    const counts = new Map<string, number>();
    for (const c of complaints) {
      const k = labels[c.status] ?? c.status;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [complaints]);

  const byBlock = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const b of blocks) map.set(b.code, 0);
    for (const c of complaints) {
      map.set(c.block_code, (map.get(c.block_code) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([block, count]) => ({ block, count }));
  }, [complaints, blocks]);

  async function runEscalationCheck() {
    setRunningSla(true);
    try {
      const res = await fetch("/api/cron/escalate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to run SLA escalation check.");
        return;
      }
      if (data.escalatedCount > 0) {
        toast.warning(`Escalated ${data.escalatedCount} overdue complaint(s).`);
      } else {
        toast.success("All active tickets are within their SLA or already escalated.");
      }
      router.refresh();
    } finally {
      setRunningSla(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Admin Overview &amp; Reports
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Campus-wide analytics, SLA escalations, confidential Ragging &amp; Safety
            alerts, and CSV reporting.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={runEscalationCheck}
            disabled={runningSla}
          >
            {runningSla ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            )}
            Run SLA Check
          </Button>
          <Button variant="accent" size="sm" asChild>
            <a href="/api/admin/export" download>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </a>
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <AdminKpi label="Total Complaints" value={total} icon={FileText} />
        <AdminKpi label="Open / Active" value={openCount} icon={RefreshCw} />
        <AdminKpi label="Escalated" value={escalated.length} icon={AlertTriangle} danger />
        <AdminKpi label="Safety / Ragging" value={safety.length} icon={ShieldAlert} danger />
        <AdminKpi
          label={avgRating ? `Resolved (Avg ${avgRating}★)` : "Resolved / Closed"}
          value={resolvedCount}
          icon={CheckCircle2}
        />
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Complaints by Category</CardTitle>
            <CardDescription>Distribution across maintenance &amp; safety types</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory} margin={{ top: 8, right: 12, left: -18, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  angle={-20}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {byCategory.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Status Breakdown</CardTitle>
            <CardDescription>Current lifecycle distribution</CardDescription>
          </CardHeader>
          <CardContent className="h-64 flex flex-col">
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byStatus}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={78}
                    paddingAngle={2}
                  >
                    {byStatus.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={STATUS_COLORS[entry.name] ?? "#64748B"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              {byStatus.map((entry) => (
                <span key={entry.name} className="inline-flex items-center gap-1">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[entry.name] ?? "#64748B" }}
                  />
                  {entry.name} ({entry.value})
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Volume by Block */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Volume by Hostel Block</CardTitle>
        </CardHeader>
        <CardContent className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byBlock} layout="vertical" margin={{ top: 4, right: 24, left: 10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
              <YAxis dataKey="block" type="category" width={54} tick={{ fontSize: 12, fill: "var(--foreground)" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" fill="#F26522" radius={[0, 6, 6, 0]} barSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Queues */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All Complaints ({total})</TabsTrigger>
          <TabsTrigger value="safety" className="data-[state=active]:text-red-600">
            Safety &amp; Ragging ({safety.length})
          </TabsTrigger>
          <TabsTrigger value="escalated">
            Escalated ({escalated.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <ComplaintListTable
            complaints={complaints}
            categories={categories}
            blocks={blocks}
            showBlockFilter
            showStudentCol
          />
        </TabsContent>
        <TabsContent value="safety">
          <ComplaintListTable
            complaints={safety}
            categories={categories}
            blocks={blocks}
            showBlockFilter
            showStudentCol
            emptyTitle="No Ragging or Safety complaints"
            emptyDescription="Any Ragging & Safety report submitted by a student appears here immediately."
          />
        </TabsContent>
        <TabsContent value="escalated">
          <ComplaintListTable
            complaints={escalated}
            categories={categories}
            blocks={blocks}
            showBlockFilter
            showStudentCol
            emptyTitle="No escalated tickets"
            emptyDescription="Complaints exceeding the 48-hour (or 4-hour urgent) SLA appear here."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AdminKpi({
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
      <CardContent className="p-4 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-muted-foreground truncate">{label}</p>
          <p className={`text-2xl font-bold mt-1 ${danger && value > 0 ? "text-red-600 dark:text-red-400" : ""}`}>
            {value}
          </p>
        </div>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            danger
              ? "bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400"
              : "bg-navy/10 text-navy dark:bg-orange-accent/20 dark:text-orange-400"
          }`}
        >
          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
        </div>
      </CardContent>
    </Card>
  );
}
