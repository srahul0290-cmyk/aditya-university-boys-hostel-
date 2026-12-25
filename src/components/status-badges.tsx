import { AlertTriangle, ShieldAlert, Clock } from "lucide-react";
import { PRIORITY_META, STATUS_META } from "@/lib/constants";
import type { ComplaintPriority, ComplaintStatus } from "@/types/database";
import { cn, getSlaRemainingLabel } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
}: {
  status: ComplaintStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        meta.badgeClass,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({
  priority,
  className,
}: {
  priority: ComplaintPriority;
  className?: string;
}) {
  const meta = PRIORITY_META[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        meta.badgeClass,
        className
      )}
    >
      {meta.label}
    </span>
  );
}

export function EscalatedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-red-300 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/70 dark:text-red-300 whitespace-nowrap",
        className
      )}
    >
      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
      Escalated
    </span>
  );
}

export function SafetyBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white whitespace-nowrap",
        className
      )}
    >
      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
      Ragging / Safety
    </span>
  );
}

export function SlaPill({
  dueAt,
  status,
  className,
}: {
  dueAt: string;
  status: ComplaintStatus;
  className?: string;
}) {
  const sla = getSlaRemainingLabel(dueAt, status);
  if (status === "resolved" || status === "closed") return null;
  return (
    <span
      suppressHydrationWarning
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        sla.isOverdue
          ? "bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300"
          : sla.isUrgentSoon
            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
        className
      )}
    >
      <Clock className="h-3 w-3" aria-hidden="true" />
      {sla.label}
    </span>
  );
}
