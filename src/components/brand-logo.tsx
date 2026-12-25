import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  inverted = false,
  className,
}: {
  inverted?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-sm",
          inverted
            ? "bg-orange-accent text-white"
            : "bg-navy text-white dark:bg-orange-accent"
        )}
      >
        <Building2 className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-sm font-bold tracking-tight sm:text-base",
            inverted ? "text-white" : "text-navy dark:text-white"
          )}
        >
          Aditya University
        </span>
        <span
          className={cn(
            "text-[11px] font-medium tracking-wide uppercase",
            inverted
              ? "text-orange-300"
              : "text-orange-accent dark:text-orange-400"
          )}
        >
          Hostel Care Portal
        </span>
      </span>
    </span>
  );
}
