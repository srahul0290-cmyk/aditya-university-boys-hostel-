import type { Metadata } from "next";
import { PortalShell } from "@/components/portal-shell";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";
import { requireRole } from "@/lib/auth";
import {
  getCategories,
  getHostelBlocks,
  listComplaints,
} from "@/lib/data-service";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  const session = await requireRole(["admin"], "/admin");
  const [complaints, categories, blocks] = await Promise.all([
    listComplaints(session),
    getCategories(session),
    getHostelBlocks(session),
  ]);

  return (
    <PortalShell profile={session.profile}>
      <AdminDashboardClient
        complaints={complaints}
        categories={categories}
        blocks={blocks}
      />
    </PortalShell>
  );
}
