import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  EyeOff,
  FileText,
  HardHat,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Star,
  UserCheck,
  Users,
  Wrench,
} from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ANTI_RAGGING_HELPLINE,
  EMERGENCY_CONTACTS_PLACEHOLDER,
} from "@/lib/constants";

const TIMELINE_STEPS = [
  {
    step: "1",
    title: "Submitted",
    desc: "Student submits complaint with room, priority, and photos. Instant ticket ID generated.",
    icon: FileText,
  },
  {
    step: "2",
    title: "Assigned",
    desc: "Block warden assigns the right technician — or safety issues go straight to Admin.",
    icon: UserCheck,
  },
  {
    step: "3",
    title: "In Progress",
    desc: "Maintenance staff inspects, posts updates, and works within the SLA window.",
    icon: Wrench,
  },
  {
    step: "4",
    title: "Resolved",
    desc: "Staff uploads proof photo and resolution note. Student is notified immediately.",
    icon: CheckCircle2,
  },
  {
    step: "5",
    title: "Closed",
    desc: "Student rates the solution (1–5★) or reopens if the issue returns.",
    icon: Star,
  },
];

const FEATURES = [
  {
    icon: Clock,
    title: "48h / 4h Auto-Escalation",
    desc: "Unresolved complaints automatically escalate to the Admin after 48 hours — or just 4 hours for urgent issues.",
  },
  {
    icon: EyeOff,
    title: "Privacy Toggle",
    desc: "Hide your name from maintenance staff on sensitive complaints. Admin still retains visibility for accountability.",
  },
  {
    icon: ShieldAlert,
    title: "Direct Safety & Ragging Route",
    desc: "Ragging and safety complaints bypass routine queues and go directly to the Hostel Administrator immediately.",
  },
  {
    icon: Bell,
    title: "In-App & Email Alerts",
    desc: "Stay informed at every step with real-time in-app notifications and email updates on status changes and replies.",
  },
  {
    icon: ShieldCheck,
    title: "Roll-Number Verified Access",
    desc: "Only students whose roll numbers are pre-approved by hostel admin can register, keeping the system authentic.",
  },
  {
    icon: HardHat,
    title: "Proof Photos & Comments",
    desc: "Private, access-controlled photo uploads and two-way comments ensure transparent repairs from start to finish.",
  },
];

const PORTALS = [
  {
    role: "Students",
    desc: "Raise complaints with photos, track ticket timelines, message staff, reopen, and rate completed fixes.",
    href: "/signup",
    cta: "Student Sign Up",
    icon: Users,
  },
  {
    role: "Wardens",
    desc: "Monitor block-level complaints, assign technicians, watch SLA deadlines, and coordinate resolutions.",
    href: "/login",
    cta: "Warden Login",
    icon: UserCheck,
  },
  {
    role: "Maintenance Staff",
    desc: "View assigned work orders, post progress notes, and upload proof photos once repairs are completed.",
    href: "/login",
    cta: "Staff Login",
    icon: Wrench,
  },
  {
    role: "Administrators",
    desc: "Manage users, pre-approved roll numbers, blocks, rooms, categories, analytics, escalations, and CSV exports.",
    href: "/login",
    cta: "Admin Login",
    icon: ShieldCheck,
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />

      <main id="main-content" className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-navy bg-navy-grid text-white">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-orange-accent/20 blur-3xl pointer-events-none" />
          <div className="absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />

          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-6">
                <Badge className="bg-orange-accent/20 text-orange-200 border border-orange-accent/40 hover:bg-orange-accent/20">
                  Aditya University Official Hostel Portal
                </Badge>
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                  Faster hostel repairs.
                  <span className="block text-orange-400">
                    Transparent accountability.
                  </span>
                </h1>
                <p className="max-w-2xl text-base text-slate-200 sm:text-lg leading-relaxed">
                  Report electrical, plumbing, Wi-Fi, mess, cleanliness,
                  furniture, or safety issues in under a minute. Every complaint
                  receives a unique ticket ID, live status timeline, and
                  automatic SLA escalation.
                </p>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center pt-2">
                  <Button size="lg" variant="accent" asChild>
                    <Link href="/signup">
                      Register with Roll Number
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                    asChild
                  >
                    <Link href="/login">Sign In to Dashboard</Link>
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/15 max-w-lg">
                  <div>
                    <p className="text-2xl font-bold text-white">48 hrs</p>
                    <p className="text-xs text-slate-300">Standard SLA</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-orange-400">4 hrs</p>
                    <p className="text-xs text-slate-300">Urgent &amp; Safety</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">24×7</p>
                    <p className="text-xs text-slate-300">Live Tracking</p>
                  </div>
                </div>
              </div>

              {/* Ticket preview card */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md shadow-2xl">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/15">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-slate-300">
                        Live Ticket Preview
                      </p>
                      <p className="text-lg font-bold text-white font-mono">
                        AUH-2026-0142
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-xs font-semibold text-amber-200">
                      In Progress
                    </span>
                  </div>

                  <div className="py-4 space-y-3">
                    <div>
                      <p className="font-semibold text-white">
                        Ceiling fan regulator spark in Room 204
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Boys Hostel A · Electrical · Urgent (4h SLA)
                      </p>
                    </div>

                    <ol className="space-y-2.5 pt-2">
                      {[
                        { label: "Submitted", done: true, meta: "10:12 AM" },
                        { label: "Assigned to Electrician", done: true, meta: "10:28 AM" },
                        { label: "In Progress — Repair underway", active: true, meta: "10:45 AM" },
                        { label: "Resolved with proof photo", done: false, meta: "Pending" },
                      ].map((item) => (
                        <li key={item.label} className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                item.done
                                  ? "bg-emerald-400"
                                  : item.active
                                    ? "bg-orange-400 ring-4 ring-orange-400/25"
                                    : "bg-white/25"
                              }`}
                            />
                            <span className={item.done || item.active ? "text-white font-medium" : "text-slate-400"}>
                              {item.label}
                            </span>
                          </span>
                          <span className="text-slate-300">{item.meta}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-sm font-semibold uppercase tracking-wider text-orange-accent">
              Workflow
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
              End-to-End Status Timeline
            </h2>
            <p className="mt-2 text-muted-foreground">
              Every issue follows a clear, auditable five-step lifecycle from
              submission to closure.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {TIMELINE_STEPS.map((item) => (
              <Card key={item.step} className="relative overflow-hidden">
                <div className="h-1 bg-gradient-to-r from-navy to-orange-accent" />
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy/10 text-navy dark:bg-orange-accent/20 dark:text-orange-400">
                      <item.icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold text-muted-foreground">
                      STEP {item.step}
                    </span>
                  </div>
                  <CardTitle className="text-base pt-2">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.desc}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-y bg-muted/40">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-sm font-semibold uppercase tracking-wider text-orange-accent">
                Built for Campus Life
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Designed for Safety, Speed &amp; Privacy
              </h2>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat) => (
                <Card key={feat.title} className="transition-shadow hover:shadow-md">
                  <CardHeader className="pb-2">
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-orange-accent/10 text-orange-accent">
                      <feat.icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-lg">{feat.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feat.desc}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Emergency Section */}
        <section id="emergency" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-red-300 bg-red-50/70 p-6 sm:p-8 dark:border-red-900 dark:bg-red-950/30">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Emergency &amp; Anti-Ragging Support
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-red-950 dark:text-red-100">
                  Need immediate help? Ragging &amp; safety complaints go straight to Admin.
                </h2>
                <p className="text-sm text-red-900/80 dark:text-red-200/80 leading-relaxed">
                  Call the 24×7 toll-free National Anti-Ragging Helpline anytime,
                  or reach your hostel block warden directly. Placeholder warden
                  numbers are listed below until official numbers are configured
                  by the administrator.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row shrink-0">
                <a
                  href={`tel:${ANTI_RAGGING_HELPLINE.replace(/-/g, "")}`}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-red-600 px-5 text-sm font-bold text-white shadow-sm hover:bg-red-700 transition-colors"
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  Call {ANTI_RAGGING_HELPLINE}
                </a>
                <Button variant="outline" asChild className="h-11">
                  <Link href="/emergency">All Emergency Contacts</Link>
                </Button>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {EMERGENCY_CONTACTS_PLACEHOLDER.slice(1, 5).map((contact) => (
                <div
                  key={contact.title}
                  className="rounded-lg border border-red-200 bg-card p-4 dark:border-red-900/60"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-red-700 dark:text-red-400">
                    {contact.title}
                  </p>
                  <p className="mt-1 font-medium text-sm text-foreground">
                    {contact.name}
                  </p>
                  <a
                    href={`tel:${contact.phone.replace(/\s+/g, "")}`}
                    className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-navy dark:text-orange-400 hover:underline"
                  >
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    {contact.phone}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Role Portals */}
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Role-Based Portals
            </h2>
            <p className="mt-2 text-muted-foreground">
              Every user sees only the tools and records relevant to their role,
              enforced by database Row Level Security.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PORTALS.map((portal) => (
              <Card key={portal.role} className="flex flex-col">
                <CardHeader className="pb-2">
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-navy text-white dark:bg-orange-accent">
                    <portal.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-lg">{portal.role}</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col justify-between gap-4">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {portal.desc}
                  </p>
                  <Button variant="outline" asChild className="w-full justify-between">
                    <Link href={portal.href}>
                      {portal.cta}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
