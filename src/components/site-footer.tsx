import Link from "next/link";
import { PhoneCall, ShieldAlert } from "lucide-react";
import { ANTI_RAGGING_HELPLINE } from "@/lib/constants";
import { BrandLogo } from "@/components/brand-logo";

export function SiteFooter() {
  return (
    <footer className="border-t bg-navy text-slate-200 dark:bg-[#050c17]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <BrandLogo inverted />
            <p className="max-w-xs text-sm text-slate-300 leading-relaxed">
              Official digital hostel grievance and maintenance tracking platform
              for Aditya University students, wardens, and maintenance teams.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/login" className="hover:text-orange-300 transition-colors">
                  Portal Sign In
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-orange-300 transition-colors">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link href="/emergency" className="hover:text-orange-300 transition-colors">
                  Emergency &amp; Warden Contacts
                </Link>
              </li>
              <li>
                <Link href="/complaints/new" className="hover:text-orange-300 transition-colors">
                  Raise a Complaint
                </Link>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-red-400/30 bg-red-950/40 p-4 space-y-2">
            <div className="flex items-center gap-2 text-red-300">
              <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold uppercase tracking-wide">
                Anti-Ragging Helpline (24×7)
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              Zero tolerance for ragging. Reach the National Anti-Ragging Helpline
              anytime — toll free and confidential.
            </p>
            <a
              href={`tel:${ANTI_RAGGING_HELPLINE.replace(/-/g, "")}`}
              className="inline-flex items-center gap-2 rounded-md bg-red-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              {ANTI_RAGGING_HELPLINE}
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Aditya University Hostel Administration. All rights reserved.</p>
          <p>Standard SLA: 48 hrs · Urgent &amp; Safety SLA: 4 hrs (Auto-escalation)</p>
        </div>
      </div>
    </footer>
  );
}
