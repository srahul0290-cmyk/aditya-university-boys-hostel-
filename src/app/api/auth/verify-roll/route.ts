import { NextResponse } from "next/server";
import { rollNumberSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isDevDemoMode, isSupabaseConfigured } from "@/lib/env";
import { readDemoDb } from "@/lib/demo-store";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`verify-roll:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = rollNumberSchema.safeParse(
    (body as { roll_number?: string })?.roll_number
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid roll number." },
      { status: 400 }
    );
  }

  const roll = parsed.data;

  if (isDevDemoMode() || !isSupabaseConfigured()) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Service unavailable." }, { status: 500 });
    }
    const db = readDemoDb();
    const record = db.approved_roll_numbers.find((r) => r.roll_number === roll);
    if (!record) {
      return NextResponse.json(
        {
          approved: false,
          message:
            "Roll number is not pre-approved. Please contact the Hostel Admin office.",
        },
        { status: 404 }
      );
    }
    if (record.is_claimed) {
      return NextResponse.json(
        {
          approved: false,
          message: "This roll number has already been registered. Please log in instead.",
        },
        { status: 409 }
      );
    }
    const block = db.hostel_blocks.find((b) => b.id === record.assigned_block_id);
    return NextResponse.json({
      approved: true,
      full_name: record.full_name,
      department: record.department,
      block_code: block?.code ?? null,
    });
  }

  const admin = createAdminClient();
  const { data: record } = await admin
    .from("approved_roll_numbers")
    .select("roll_number, full_name, department, is_claimed, assigned_block_id")
    .eq("roll_number", roll)
    .single();

  if (!record) {
    return NextResponse.json(
      {
        approved: false,
        message:
          "Roll number is not pre-approved. Please contact the Hostel Admin office.",
      },
      { status: 404 }
    );
  }
  if (record.is_claimed) {
    return NextResponse.json(
      {
        approved: false,
        message: "This roll number has already been registered. Please log in instead.",
      },
      { status: 409 }
    );
  }

  let blockCode: string | null = null;
  if (record.assigned_block_id) {
    const { data: blk } = await admin
      .from("hostel_blocks")
      .select("code")
      .eq("id", record.assigned_block_id)
      .single();
    blockCode = blk?.code ?? null;
  }

  return NextResponse.json({
    approved: true,
    full_name: record.full_name,
    department: record.department,
    block_code: blockCode,
  });
}
