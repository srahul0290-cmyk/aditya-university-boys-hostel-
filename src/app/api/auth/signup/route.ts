import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { signupSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isDevDemoMode, isSupabaseConfigured } from "@/lib/env";
import { hashPassword, mutateDemoDb } from "@/lib/demo-store";
import { setDemoSessionCookie } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createSupabaseServer } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`signup:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many sign-up attempts. Please try again later." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
      { status: 400 }
    );
  }

  const { roll_number, full_name, phone, password } = parsed.data;
  const email = parsed.data.email.toLowerCase();

  if (isDevDemoMode() || !isSupabaseConfigured()) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Service unavailable." }, { status: 500 });
    }

    const result = mutateDemoDb((db) => {
      const rollRec = db.approved_roll_numbers.find(
        (r) => r.roll_number === roll_number
      );
      if (!rollRec) {
        return {
          ok: false as const,
          status: 403,
          error:
            "Roll number is not pre-approved by Hostel Admin. Registration is restricted.",
        };
      }
      if (rollRec.is_claimed) {
        return {
          ok: false as const,
          status: 409,
          error: "This roll number is already registered.",
        };
      }
      if (db.users.some((u) => u.profile.email.toLowerCase() === email)) {
        return {
          ok: false as const,
          status: 409,
          error: "An account with this email already exists.",
        };
      }

      const id = `usr-student-${crypto.randomBytes(4).toString("hex")}`;
      const now = new Date().toISOString();
      const profile = {
        id,
        role: "student" as const,
        full_name,
        email,
        phone,
        roll_number,
        block_id: rollRec.assigned_block_id,
        room_id: rollRec.assigned_room_id,
        staff_specialty: null,
        is_active: true,
        created_at: now,
        updated_at: now,
      };
      db.users.push({
        profile,
        passwordHash: hashPassword(password),
        wardenBlockIds: [],
      });
      rollRec.is_claimed = true;
      rollRec.claimed_by = id;
      return { ok: true as const, profile };
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    await setDemoSessionCookie(result.profile.id);
    return NextResponse.json({ user: result.profile, redirectTo: "/student" }, { status: 201 });
  }

  // Real Supabase flow: verify allowlist via server-only admin client before creating auth user.
  const admin = createAdminClient();
  const { data: rollRec } = await admin
    .from("approved_roll_numbers")
    .select("*")
    .eq("roll_number", roll_number)
    .single();

  if (!rollRec) {
    return NextResponse.json(
      {
        error:
          "Roll number is not pre-approved by Hostel Admin. Registration is restricted.",
      },
      { status: 403 }
    );
  }
  if (rollRec.is_claimed) {
    return NextResponse.json(
      { error: "This roll number is already registered." },
      { status: 409 }
    );
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name, roll_number, role: "student" },
  });

  if (createErr || !created.user) {
    return NextResponse.json(
      { error: createErr?.message || "Failed to create student account." },
      { status: 400 }
    );
  }

  const { error: profileErr } = await admin.from("profiles").insert({
    id: created.user.id,
    role: "student",
    full_name,
    email,
    phone,
    roll_number,
    block_id: rollRec.assigned_block_id,
    room_id: rollRec.assigned_room_id,
    is_active: true,
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return NextResponse.json(
      { error: "Failed to initialize student profile." },
      { status: 500 }
    );
  }

  await admin
    .from("approved_roll_numbers")
    .update({ is_claimed: true, claimed_by: created.user.id })
    .eq("id", rollRec.id);

  const supabase = await createSupabaseServer();
  await supabase.auth.signInWithPassword({ email, password });

  return NextResponse.json({ redirectTo: "/student" }, { status: 201 });
}
