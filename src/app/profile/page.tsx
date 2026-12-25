import type { Metadata } from "next";
import { PortalShell } from "@/components/portal-shell";
import { ProfileForm } from "@/components/profile-form";
import { requireSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Profile & Settings",
};

export default async function ProfilePage() {
  const session = await requireSession("/profile");
  return (
    <PortalShell profile={session.profile}>
      <div className="mx-auto max-w-2xl">
        <ProfileForm profile={session.profile} />
      </div>
    </PortalShell>
  );
}
