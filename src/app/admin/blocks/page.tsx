import type { Metadata } from "next";
import { PortalShell } from "@/components/portal-shell";
import { AdminBlocksClient } from "@/components/admin/admin-blocks-client";
import { requireRole } from "@/lib/auth";
import { getHostelBlocks, getRooms } from "@/lib/data-service";

export const metadata: Metadata = {
  title: "Blocks & Rooms",
};

export default async function AdminBlocksPage() {
  const session = await requireRole(["admin"], "/admin/blocks");
  const [blocks, rooms] = await Promise.all([
    getHostelBlocks(session),
    getRooms(session),
  ]);

  return (
    <PortalShell profile={session.profile}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Hostel Blocks &amp; Rooms</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure blocks, emergency warden contact details, and room directories.
          </p>
        </div>
        <AdminBlocksClient initialBlocks={blocks} initialRooms={rooms} />
      </div>
    </PortalShell>
  );
}
