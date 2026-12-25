"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { safeRedirectPath } from "@/lib/utils";

const DEV_ACCOUNTS = [
  { label: "Student (BH-A)", email: "student1@aditya.demo" },
  { label: "Student (GH-A)", email: "student2@aditya.demo" },
  { label: "Warden (BH-A)", email: "warden.bha@aditya.demo" },
  { label: "Staff (Electrical)", email: "staff.elec@aditya.demo" },
  { label: "Admin", email: "admin@aditya.demo" },
];

export function LoginForm({ showDevAccounts }: { showDevAccounts: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(
    searchParams.get("error") === "inactive"
      ? "Your account is inactive. Please contact the Hostel Administrator."
      : searchParams.get("error") === "auth_callback_failed"
        ? "Email confirmation failed. Please try logging in again."
        : null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to sign in.");
        return;
      }
      toast.success(`Welcome back, ${data.user?.full_name ?? "User"}!`);
      const next = searchParams.get("next");
      const target = next ? safeRedirectPath(next, data.redirectTo) : data.redirectTo;
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email Address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@adityauniversity.edu.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <Button type="submit" variant="accent" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in...
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Sign In
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        New hostel student?{" "}
        <Link href="/signup" className="font-semibold text-orange-accent hover:underline">
          Register with your roll number
        </Link>
      </p>

      {showDevAccounts ? (
        <div className="rounded-lg border border-dashed border-orange-accent/50 bg-orange-50/50 p-3.5 dark:bg-orange-950/20">
          <p className="text-xs font-semibold uppercase tracking-wide text-orange-800 dark:text-orange-300">
            Dev-Only Test Accounts (Password: <code>Aditya@123</code>)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {DEV_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                onClick={() => {
                  setEmail(acct.email);
                  setPassword("Aditya@123");
                  setError(null);
                }}
                className="rounded-md border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:border-orange-accent hover:text-orange-accent transition-colors cursor-pointer"
              >
                {acct.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
