import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { DEMO_MEDIA_DIR } from "@/lib/demo-store";
import { getComplaintDetail } from "@/lib/data-service";
import { createClient as createSupabaseServer } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; attId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, attId } = await context.params;
  const detail = await getComplaintDetail(session, id);
  if (!detail) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const att = detail.attachments.find((a) => a.id === attId);
  if (!att) {
    return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  }

  if (session.mode === "demo") {
    const absPath = path.resolve(DEMO_MEDIA_DIR, att.storage_path);
    // Prevent path traversal
    if (!absPath.startsWith(path.resolve(DEMO_MEDIA_DIR))) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    if (!fs.existsSync(absPath)) {
      return NextResponse.json({ error: "File missing." }, { status: 404 });
    }
    const bytes = fs.readFileSync(absPath);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": att.mime_type,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.storage
    .from("complaint-media")
    .createSignedUrl(att.storage_path, 600);
  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "Unable to sign file URL." }, { status: 500 });
  }
  return NextResponse.redirect(data.signedUrl);
}
