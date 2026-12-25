import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Clock, Mail, PhoneCall, ShieldAlert } from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ANTI_RAGGING_EMAIL,
  ANTI_RAGGING_HELPLINE,
  EMERGENCY_CONTACTS_PLACEHOLDER,
} from "@/lib/constants";

export const metadata: Metadata = {
  title: "Emergency & Anti-Ragging Contacts",
  description:
    "24x7 National Anti-Ragging Helpline (1800-180-5522) and Aditya University hostel warden emergency contacts.",
};

export default function EmergencyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-gradient-to-br from-red-700 to-red-900 p-6 sm:p-10 text-white shadow-lg">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Zero Tolerance for Ragging
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Emergency &amp; Safety Helpline
              </h1>
              <p className="text-red-100 leading-relaxed">
                If you or someone you know is facing ragging, harassment,
                medical distress, or an immediate hostel safety threat, call the
                toll-free National Anti-Ragging Helpline or file a direct Admin
                report immediately.
              </p>
            </div>
            <div className="flex flex-col gap-3 shrink-0">
              <a
                href={`tel:${ANTI_RAGGING_HELPLINE.replace(/-/g, "")}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3.5 text-lg font-extrabold text-red-700 shadow-md hover:bg-red-50 transition-colors"
              >
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
                {ANTI_RAGGING_HELPLINE}
              </a>
              <Button
                variant="outline"
                className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                asChild
              >
                <Link href="/complaints/new?category=ragging_safety">
                  Report Ragging / Safety Directly to Admin
                </Link>
              </Button>
            </div>
          </div>
          <p className="mt-4 text-xs text-red-100/90">
            Official Email:{" "}
            <a href={`mailto:${ANTI_RAGGING_EMAIL}`} className="underline font-medium">
              {ANTI_RAGGING_EMAIL}
            </a>{" "}
            · Ragging and safety reports submitted on this portal bypass wardens
            and staff and route straight to the Hostel Administrator with a 4-hour urgent SLA.
          </p>
        </div>

        <div className="mt-8 rounded-lg border border-amber-300 bg-amber-50/70 px-4 py-3 text-sm text-amber-900 flex items-start gap-2.5 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong>Note:</strong> Warden and Campus Security phone numbers
            marked as <em>Placeholder</em> should be replaced with official
            Aditya University numbers in the Admin &rarr; Blocks page before
            public launch.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {EMERGENCY_CONTACTS_PLACEHOLDER.map((contact) => (
            <Card
              key={contact.title}
              className={
                contact.isPrimary
                  ? "border-red-300 dark:border-red-800 shadow-sm"
                  : undefined
              }
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{contact.title}</CardTitle>
                  {contact.isPrimary ? (
                    <Badge variant="destructive">24×7 Toll-Free</Badge>
                  ) : (
                    <Badge variant="outline">Placeholder</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{contact.name}</p>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                <a
                  href={`tel:${contact.phone.replace(/\s+/g, "").replace(/-/g, "")}`}
                  className="flex items-center gap-2 font-semibold text-navy dark:text-orange-400 hover:underline"
                >
                  <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {contact.phone}
                </a>
                <a
                  href={`mailto:${contact.email}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground break-all"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {contact.email}
                </a>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {contact.hours}
                </div>
                <p className="text-xs text-muted-foreground pt-1 border-t">
                  {contact.note}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
