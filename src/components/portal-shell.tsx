"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ClipboardList,
  FolderKanban,
  IdCard,
  LayoutDashboard,
  LogOut,
  Menu,
  PhoneCall,
  PlusCircle,
  ShieldAlert,
  User,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notification-bell";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ANTI_RAGGING_HELPLINE, ROLE_LABELS } from "@/lib/constants";
import type { Profile, UserRole } from "@/types/database";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getNavItems(role: UserRole): NavItem[] {
  switch (role) {
    case "student":
      return [
        { label: "My Dashboard", href: "/student", icon: LayoutDashboard },
        { label: "New Complaint", href: "/complaints/new", icon: PlusCircle },
        { label: "Notifications", href: "/notifications", icon: Bell },
        { label: "Emergency Contacts", href: "/emergency", icon: PhoneCall },
      ];
    case "warden":
      return [
        { label: "Block Complaints", href: "/warden", icon: ClipboardList },
        { label: "Notifications", href: "/notifications", icon: Bell },
        { label: "Emergency Contacts", href: "/emergency", icon: PhoneCall },
      ];
    case "staff":
      return [
        { label: "Assigned Tasks", href: "/staff", icon: Wrench },
        { label: "Notifications", href: "/notifications", icon: Bell },
        { label: "Emergency Contacts", href: "/emergency", icon: PhoneCall },
      ];
    case "admin":
      return [
        { label: "Analytics & Tickets", href: "/admin", icon: LayoutDashboard },
        { label: "Users & Roles", href: "/admin/users", icon: Users },
        { label: "Roll Numbers", href: "/admin/roll-numbers", icon: IdCard },
        { label: "Blocks & Rooms", href: "/admin/blocks", icon: Building2 },
        { label: "Categories", href: "/admin/categories", icon: FolderKanban },
        { label: "Notifications", href: "/notifications", icon: Bell },
        { label: "Emergency Contacts", href: "/emergency", icon: PhoneCall },
      ];
  }
}

export function PortalShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const navItems = getNavItems(profile.role);
  const initials = profile.full_name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out successfully.");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-navy text-white border-r border-navy-light">
        <div className="flex h-16 items-center px-5 border-b border-white/10">
          <Link href={navItems[0]?.href || "/"}>
            <BrandLogo inverted />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Portal navigation">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/admin" &&
                item.href !== "/student" &&
                item.href !== "/warden" &&
                item.href !== "/staff" &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-orange-accent text-white shadow-sm"
                    : "text-slate-200 hover:bg-white/10 hover:text-white"
                )}
              >
                <item.icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className="rounded-lg bg-red-950/60 border border-red-400/30 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-red-200">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              Anti-Ragging Helpline
            </div>
            <a
              href={`tel:${ANTI_RAGGING_HELPLINE.replace(/-/g, "")}`}
              className="block text-sm font-bold text-white hover:text-red-200"
            >
              {ANTI_RAGGING_HELPLINE}
            </a>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-navy text-white flex flex-col shadow-xl">
            <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
              <BrandLogo inverted />
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/10"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                      active
                        ? "bg-orange-accent text-white"
                        : "text-slate-200 hover:bg-white/10"
                    )}
                  >
                    <item.icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10">
              <a
                href={`tel:${ANTI_RAGGING_HELPLINE.replace(/-/g, "")}`}
                className="flex items-center justify-center gap-2 rounded-lg bg-red-600 py-2.5 text-sm font-bold text-white"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                {ANTI_RAGGING_HELPLINE}
              </a>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-card/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-orange-accent truncate">
                {ROLE_LABELS[profile.role]} Portal
              </p>
              <p className="text-sm font-semibold text-foreground truncate hidden sm:block">
                {profile.full_name}
                {profile.roll_number ? (
                  <span className="ml-2 font-mono text-xs text-muted-foreground">
                    {profile.roll_number}
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {profile.role === "student" ? (
              <Button size="sm" variant="accent" asChild className="hidden sm:inline-flex">
                <Link href="/complaints/new">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  New Complaint
                </Link>
              </Button>
            ) : null}
            <NotificationBell />
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                  aria-label="Account menu"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="text-sm font-semibold text-foreground">{profile.full_name}</p>
                    <p className="text-xs text-muted-foreground truncate">{profile.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <User className="h-4 w-4" aria-hidden="true" />
                    Profile &amp; Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/emergency">
                    <PhoneCall className="h-4 w-4 text-red-600" aria-hidden="true" />
                    Emergency Contacts
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-red-600 focus:text-red-600 dark:text-red-400"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
