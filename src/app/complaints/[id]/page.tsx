import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { ComplaintDetailClient } from "@/components/complaints/complaint-detail-client";
import { requireSession } from "@/lib/auth";
import { getComplaintDetail, getStaffDirectory } from "@/lib/data-service";

export const metadata: Metadata = {
  title: "Complaint Details",
};

export default async function ComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireSession(`/complaints/${id}`);
  const detail = await getComplaintDetail(session, id);
  if (!detail) {
    notFound();
  }

  const staffList =
    detail.canAssign ? await getStaffDirectory(session) : [];

  return (
    <PortalShell profile={session.profile}>
      <ComplaintDetailClient
        initialData={detail}
        staffList={staffList}
        viewerRole={session.profile.role}
      />
    </PortalShell>
  );
}
