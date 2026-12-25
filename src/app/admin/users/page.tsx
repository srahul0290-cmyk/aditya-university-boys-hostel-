import type { Metadata } from "next";
import { PortalShell } from "@/components/portal-shell";
import { AdminUsersClient } from "@/components/admin/admin-users-client";
import { requireRole } from "@/lib/auth";
import { getHostelBlocks, listAllUsers } from "@/lib/data-service";

export const metadata: Metadata = {
  title: "Manage Users",
};

export default async function AdminUsersPage() {
  const session = await requireRole(["admin"], "/admin/users");
  const [users, blocks] = await Promise.all([
    listAllUsers(session),
    getHostelBlocks(session),
  ]);

  return (
    <PortalShell profile={session.profile}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Users &amp; Roles</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Assign wardens to hostel blocks, update maintenance specialties, and manage account access.
          </p>
        </div>
        <AdminUsersClient users={users} blocks={blocks} />
      </div>
    </PortalShell>
  );
}
