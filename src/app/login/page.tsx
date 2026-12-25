import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentSession } from "@/lib/auth";
import { isDevDemoMode } from "@/lib/env";
import { ANTI_RAGGING_HELPLINE, ROLE_HOME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Sign In",
};

export default async function LoginPage() {
  const session = await getCurrentSession();
  if (session) {
    redirect(ROLE_HOME[session.profile.role]);
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="flex items-center justify-between px-4 py-4 sm:px-8 border-b bg-card">
        <Link href="/">
          <BrandLogo />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/emergency"
            className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline hidden sm:inline"
          >
            Anti-Ragging: {ANTI_RAGGING_HELPLINE}
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main
        id="main-content"
        className="flex-1 flex items-center justify-center px-4 py-12"
      >
        <div className="w-full max-w-md space-y-4">
          <Card className="shadow-md">
            <CardHeader className="space-y-1 text-center">
              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-white dark:bg-orange-accent">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
              <CardDescription>
                Sign in as a Student, Warden, Maintenance Staff, or Admin
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Suspense fallback={<div className="h-48 animate-pulse rounded-md bg-muted" />}>
                <LoginForm showDevAccounts={isDevDemoMode()} />
              </Suspense>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
