import type { Metadata } from "next";
import { PortalShell } from "@/components/portal-shell";
import { AdminRollsClient } from "@/components/admin/admin-rolls-client";
import { requireRole } from "@/lib/auth";
import { getHostelBlocks, listApprovedRollNumbers } from "@/lib/data-service";

export const metadata: Metadata = {
  title: "Pre-Approved Roll Numbers",
};

export default async function AdminRollNumbersPage() {
  const session = await requireRole(["admin"], "/admin/roll-numbers");
  const [rolls, blocks] = await Promise.all([
    listApprovedRollNumbers(session),
    getHostelBlocks(session),
  ]);

  return (
    <PortalShell profile={session.profile}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pre-Approved Roll Numbers</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Only students listed here can register a new account on the Sign Up page.
          </p>
        </div>
        <AdminRollsClient initialRolls={rolls} blocks={blocks} />
      </div>
    </PortalShell>
  );
}
