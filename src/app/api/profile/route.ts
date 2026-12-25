import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validation";
import { mutateDemoDb } from "@/lib/demo-store";
import { createClient as createSupabaseServer } from "@/lib/supabase/server";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  if (session.mode === "demo") {
    const updated = mutateDemoDb((db) => {
      const rec = db.users.find((u) => u.profile.id === session.profile.id);
      if (!rec) throw new Error("Profile not found.");
      rec.profile.full_name = parsed.data.full_name;
      rec.profile.phone = parsed.data.phone || null;
      rec.profile.updated_at = new Date().toISOString();
      return rec.profile;
    });
    return NextResponse.json({ profile: updated });
  }

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
    })
    .eq("id", session.profile.id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ profile: data });
}
