import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { NewComplaintForm } from "@/components/complaints/new-complaint-form";
import { requireRole } from "@/lib/auth";
import { getCategories, getHostelBlocks, getRooms } from "@/lib/data-service";

export const metadata: Metadata = {
  title: "New Complaint",
};

export default async function NewComplaintPage() {
  const session = await requireRole(["student", "admin"], "/complaints/new");
  const [categories, blocks, rooms] = await Promise.all([
    getCategories(session),
    getHostelBlocks(session),
    getRooms(session),
  ]);

  return (
    <PortalShell profile={session.profile}>
      <div className="mx-auto max-w-3xl">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
          <NewComplaintForm
            categories={categories}
            blocks={blocks}
            rooms={rooms}
            defaultBlockId={session.profile.block_id}
            defaultRoomId={session.profile.room_id}
          />
        </Suspense>
      </div>
    </PortalShell>
  );
}
