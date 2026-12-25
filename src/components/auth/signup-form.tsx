"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface VerifiedRoll {
  roll_number: string;
  full_name: string;
  department: string;
  block_code: string | null;
}

export function SignupForm({ showDevHint }: { showDevHint: boolean }) {
  const router = useRouter();
  const [rollNumber, setRollNumber] = React.useState("");
  const [verifying, setVerifying] = React.useState(false);
  const [verified, setVerified] = React.useState<VerifiedRoll | null>(null);

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleVerifyRoll() {
    setError(null);
    setVerified(null);
    const cleaned = rollNumber.trim().toUpperCase();
    if (cleaned.length < 6) {
      setError("Please enter your full university roll number.");
      return;
    }
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/verify-roll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roll_number: cleaned }),
      });
      const data = await res.json();
      if (!res.ok || !data.approved) {
        setError(data.message || data.error || "Roll number is not pre-approved.");
        return;
      }
      setVerified({
        roll_number: cleaned,
        full_name: data.full_name,
        department: data.department,
        block_code: data.block_code,
      });
      setFullName(data.full_name);
      toast.success("Roll number verified! Complete your account setup below.");
    } catch {
      setError("Unable to verify roll number right now. Please try again.");
    } finally {
      setVerifying(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!verified) {
      setError("Please verify your pre-approved roll number first.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roll_number: verified.roll_number,
          full_name: fullName,
          email,
          phone,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      toast.success("Account created! Welcome to Aditya University Hostel Care.");
      router.push(data.redirectTo || "/student");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="roll_number">University Roll Number</Label>
        <div className="flex gap-2">
          <Input
            id="roll_number"
            placeholder="e.g. 24A91A0502"
            value={rollNumber}
            onChange={(e) => {
              setRollNumber(e.target.value.toUpperCase());
              setVerified(null);
            }}
            className="uppercase font-mono"
            required
          />
          <Button
            type="button"
            variant="default"
            onClick={handleVerifyRoll}
            disabled={verifying || !rollNumber.trim()}
          >
            {verifying ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            )}
            Verify
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Only roll numbers pre-approved by the Hostel Administrator can register.
          {showDevHint ? (
            <span className="block mt-1 text-orange-700 dark:text-orange-300">
              Dev demo unclaimed rolls: <code>24A91A0502</code>, <code>24A91A0504</code>,{" "}
              <code>24A91A0505</code>
            </span>
          ) : null}
        </p>
      </div>

      {verified ? (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>
            Verified: <strong>{verified.full_name}</strong> ({verified.department}
            {verified.block_code ? ` · Block ${verified.block_code}` : ""})
          </AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="full_name">Full Name</Label>
          <Input
            id="full_name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            disabled={!verified}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="student@adityauniversity.edu.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!verified}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Mobile Number</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="98480 12345"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={!verified}
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="password">Create Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={!verified}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={!verified}
              required
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="accent"
          className="w-full"
          disabled={!verified || submitting}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating account...
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Create Student Account
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-orange-accent hover:underline">
          Log in here
        </Link>
      </p>
    </div>
  );
}
