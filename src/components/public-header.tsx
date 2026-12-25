"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, PhoneCall, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { ANTI_RAGGING_HELPLINE } from "@/lib/constants";

export function PublicHeader() {
  const [open, setOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="bg-red-700 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs sm:px-6 lg:px-8">
          <span className="font-medium">
            24×7 National Anti-Ragging Helpline (Toll-Free):
          </span>
          <a
            href={`tel:${ANTI_RAGGING_HELPLINE.replace(/-/g, "")}`}
            className="inline-flex items-center gap-1.5 font-bold underline underline-offset-2 hover:text-red-100"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            {ANTI_RAGGING_HELPLINE}
          </a>
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
          <Link
            href="/#how-it-works"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            How It Works
          </Link>
          <Link
            href="/#features"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Features
          </Link>
          <Link
            href="/emergency"
            className="text-sm font-medium text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
          >
            Emergency Contacts
          </Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          <Button variant="ghost" asChild>
            <Link href="/login">Log In</Link>
          </Button>
          <Button variant="accent" asChild>
            <Link href="/signup">Student Sign Up</Link>
          </Button>
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open ? (
        <div className="border-t bg-card px-4 py-4 md:hidden space-y-3">
          <nav className="flex flex-col space-y-2" aria-label="Mobile navigation">
            <Link
              href="/#how-it-works"
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
            >
              How It Works
            </Link>
            <Link
              href="/#features"
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
            >
              Features
            </Link>
            <Link
              href="/emergency"
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              Emergency &amp; Warden Contacts
            </Link>
          </nav>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t">
            <Button variant="outline" asChild>
              <Link href="/login" onClick={() => setOpen(false)}>
                Log In
              </Link>
            </Button>
            <Button variant="accent" asChild>
              <Link href="/signup" onClick={() => setOpen(false)}>
                Sign Up
              </Link>
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
