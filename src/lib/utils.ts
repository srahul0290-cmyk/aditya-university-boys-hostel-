import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNow, format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  try {
    return format(new Date(dateStr), "dd MMM yyyy, hh:mm a");
  } catch {
    return "—";
  }
}

export function formatDateShort(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  try {
    return format(new Date(dateStr), "dd MMM yyyy");
  } catch {
    return "—";
  }
}

export function formatRelative(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch {
    return "—";
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Prevents CSV formula injection when opening exports in Excel / Sheets.
 */
export function csvCell(value: unknown): string {
  const str = String(value ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Validates internal redirect targets to prevent open-redirect attacks.
 */
export function safeRedirectPath(nextPath: string | null | undefined, fallback: string): string {
  if (!nextPath) return fallback;
  if (!nextPath.startsWith("/") || nextPath.startsWith("//") || nextPath.includes("\\")) {
    return fallback;
  }
  return nextPath;
}

export function getSlaRemainingLabel(dueAt: string, status: string): {
  label: string;
  isOverdue: boolean;
  isUrgentSoon: boolean;
} {
  if (status === "resolved" || status === "closed") {
    return { label: "Completed", isOverdue: false, isUrgentSoon: false };
  }
  const diffMs = new Date(dueAt).getTime() - Date.now();
  if (diffMs <= 0) {
    const overdueHrs = Math.max(1, Math.floor(Math.abs(diffMs) / 3600000));
    return { label: `Overdue by ${overdueHrs}h`, isOverdue: true, isUrgentSoon: false };
  }
  const hrs = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  if (hrs < 1) {
    return { label: `${mins}m left`, isOverdue: false, isUrgentSoon: true };
  }
  if (hrs <= 4) {
    return { label: `${hrs}h ${mins}m left`, isOverdue: false, isUrgentSoon: true };
  }
  return { label: `${hrs}h left`, isOverdue: false, isUrgentSoon: false };
}
