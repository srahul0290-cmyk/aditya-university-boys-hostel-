import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { saveComplaintAttachment } from "@/lib/data-service";
import { validateImageUpload } from "@/lib/upload-security";
import { checkRateLimit } from "@/lib/rate-limit";
import type { AttachmentType } from "@/types/database";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = await checkRateLimit(`upload:${session.profile.id}`, 16, 60_000 * 5);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Upload limit reached. Please wait a moment." }, { status: 429 });
  }

  const { id } = await context.params;
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  const typeParam = String(formData.get("type") || "issue");
  const attachmentType: AttachmentType = typeParam === "proof" ? "proof" : "issue";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image file provided." }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const validation = validateImageUpload(file, buffer);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  try {
    const attachment = await saveComplaintAttachment(session, {
      complaintId: id,
      attachmentType,
      buffer,
      originalName: file.name,
      mimeType: validation.detected.mimeType,
      ext: validation.detected.ext,
    });
    return NextResponse.json({ attachment }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed." },
      { status: 400 }
    );
  }
}
