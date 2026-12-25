import type { Metadata } from "next";
import { PortalShell } from "@/components/portal-shell";
import { AdminCategoriesClient } from "@/components/admin/admin-categories-client";
import { requireRole } from "@/lib/auth";
import { getCategories } from "@/lib/data-service";

export const metadata: Metadata = {
  title: "Complaint Categories",
};

export default async function AdminCategoriesPage() {
  const session = await requireRole(["admin"], "/admin/categories");
  const categories = await getCategories(session);

  return (
    <PortalShell profile={session.profile}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Complaint Categories</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure issue categories, default SLA hours, and direct-to-Admin safety routing.
          </p>
        </div>
        <AdminCategoriesClient initialCategories={categories} />
      </div>
    </PortalShell>
  );
}
