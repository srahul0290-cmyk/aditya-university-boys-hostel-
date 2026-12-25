"use client";

import * as React from "react";
import Link from "next/link";
import {
  EyeOff,
  FileSearch,
  ImageIcon,
  MessageSquare,
  Search,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  EscalatedBadge,
  PriorityBadge,
  SafetyBadge,
  SlaPill,
  StatusBadge,
} from "@/components/status-badges";
import { EmptyState } from "@/components/empty-state";
import type { ComplaintCategory, ComplaintView, HostelBlock } from "@/types/database";
import { formatRelative } from "@/lib/utils";

export function ComplaintListTable({
  complaints,
  categories,
  blocks,
  showBlockFilter = false,
  showStudentCol = true,
  emptyTitle = "No complaints found",
  emptyDescription = "Try adjusting your search or filter criteria.",
  emptyAction,
  renderRowAction,
}: {
  complaints: ComplaintView[];
  categories?: ComplaintCategory[];
  blocks?: HostelBlock[];
  showBlockFilter?: boolean;
  showStudentCol?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  renderRowAction?: (complaint: ComplaintView) => React.ReactNode;
}) {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [priority, setPriority] = React.useState("all");
  const [categoryId, setCategoryId] = React.useState("all");
  const [blockId, setBlockId] = React.useState("all");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (status !== "all" && c.status !== status) return false;
      if (priority !== "all" && c.priority !== priority) return false;
      if (categoryId !== "all" && c.category_id !== categoryId) return false;
      if (blockId !== "all" && c.block_id !== blockId) return false;
      if (q) {
        const hay = [
          c.ticket_id,
          c.title,
          c.room_label,
          c.block_code,
          c.category_name,
          c.student_name,
          c.student_roll_number ?? "",
          c.assigned_staff_name ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, search, status, priority, categoryId, blockId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            placeholder="Search ticket ID, title, room, student..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            aria-label="Search complaints"
          />
        </div>

        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full md:w-40" aria-label="Filter by status">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="submitted">Submitted</SelectItem>
            <SelectItem value="assigned">Assigned</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>

        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger className="w-full md:w-36" aria-label="Filter by priority">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>

        {categories && categories.length > 0 ? (
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="w-full md:w-44" aria-label="Filter by category">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}

        {showBlockFilter && blocks && blocks.length > 0 ? (
          <Select value={blockId} onValueChange={setBlockId}>
            <SelectTrigger className="w-full md:w-36" aria-label="Filter by block">
              <SelectValue placeholder="Block" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Blocks</SelectItem>
              {blocks.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      ) : (
        <>
          {/* Mobile card list */}
          <div className="grid gap-3 md:hidden">
            {filtered.map((c) => (
              <Card key={c.id} className="overflow-hidden">
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/complaints/${c.id}`}
                      className="font-mono text-xs font-bold text-orange-accent hover:underline"
                    >
                      {c.ticket_id}
                    </Link>
                    <StatusBadge status={c.status} />
                  </div>
                  <Link
                    href={`/complaints/${c.id}`}
                    className="block font-semibold text-sm text-foreground hover:text-orange-accent"
                  >
                    {c.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <PriorityBadge priority={c.priority} />
                    {c.is_safety_emergency ? <SafetyBadge /> : null}
                    {c.is_escalated ? <EscalatedBadge /> : null}
                    <SlaPill dueAt={c.sla_due_at} status={c.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t">
                    <span>
                      {c.block_code} · {c.room_label} · {c.category_name}
                    </span>
                    <span>{formatRelative(c.created_at)}</span>
                  </div>
                  {renderRowAction ? (
                    <div className="pt-2">{renderRowAction(c)}</div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <Card className="hidden md:block overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket</TableHead>
                  <TableHead>Issue</TableHead>
                  <TableHead>Location</TableHead>
                  {showStudentCol ? <TableHead>Student</TableHead> : null}
                  <TableHead>Priority</TableHead>
                  <TableHead>Status &amp; SLA</TableHead>
                  <TableHead>Assigned</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="align-top">
                      <Link
                        href={`/complaints/${c.id}`}
                        className="font-mono text-xs font-bold text-orange-accent hover:underline block"
                      >
                        {c.ticket_id}
                      </Link>
                      <span className="text-[11px] text-muted-foreground">
                        {formatRelative(c.created_at)}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-xs align-top">
                      <Link
                        href={`/complaints/${c.id}`}
                        className="font-medium text-foreground hover:text-orange-accent line-clamp-2"
                      >
                        {c.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span>{c.category_name}</span>
                        {c.attachment_count > 0 ? (
                          <span className="inline-flex items-center gap-0.5">
                            <ImageIcon className="h-3 w-3" /> {c.attachment_count}
                          </span>
                        ) : null}
                        {c.comment_count > 0 ? (
                          <span className="inline-flex items-center gap-0.5">
                            <MessageSquare className="h-3 w-3" /> {c.comment_count}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap align-top text-xs">
                      <span className="font-semibold">{c.block_code}</span>
                      <span className="block text-muted-foreground">{c.room_label}</span>
                    </TableCell>
                    {showStudentCol ? (
                      <TableCell className="align-top text-xs">
                        <span className="inline-flex items-center gap-1 font-medium">
                          {c.identity_masked ? (
                            <EyeOff className="h-3 w-3 text-orange-accent" aria-hidden="true" />
                          ) : null}
                          {c.student_name}
                        </span>
                        {c.student_roll_number ? (
                          <span className="block font-mono text-[11px] text-muted-foreground">
                            {c.student_roll_number}
                          </span>
                        ) : null}
                      </TableCell>
                    ) : null}
                    <TableCell className="align-top">
                      <div className="flex flex-col items-start gap-1">
                        <PriorityBadge priority={c.priority} />
                        {c.is_safety_emergency ? <SafetyBadge /> : null}
                        {c.is_escalated ? <EscalatedBadge /> : null}
                      </div>
                    </TableCell>
                    <TableCell className="align-top">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={c.status} />
                        <SlaPill dueAt={c.sla_due_at} status={c.status} />
                      </div>
                    </TableCell>
                    <TableCell className="align-top text-xs text-muted-foreground whitespace-nowrap">
                      {c.assigned_staff_name ?? "Unassigned"}
                    </TableCell>
                    <TableCell className="text-right align-top">
                      {renderRowAction ? (
                        renderRowAction(c)
                      ) : (
                        <Link
                          href={`/complaints/${c.id}`}
                          className="text-xs font-semibold text-navy dark:text-orange-400 hover:underline whitespace-nowrap"
                        >
                          View Details
                        </Link>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </div>
  );
}
