import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { mutateDemoDb } from "@/lib/demo-store";
import { createClient as createSupabaseServer } from "@/lib/supabase/server";
import { updateUserRoleAndBlock } from "@/lib/data-service";
import {
  createBlockSchema,
  createCategorySchema,
  createRollNumberSchema,
  createRoomSchema,
  updateUserSchema,
} from "@/lib/validation";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { entity?: string; [key: string]: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  try {
    switch (body.entity) {
      case "roll_number": {
        const parsed = createRollNumberSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
        }
        if (session.mode === "demo") {
          const item = mutateDemoDb((db) => {
            if (db.approved_roll_numbers.some((r) => r.roll_number === parsed.data.roll_number)) {
              throw new Error("Roll number is already in the approved list.");
            }
            const rec = {
              id: `rn-${crypto.randomBytes(4).toString("hex")}`,
              roll_number: parsed.data.roll_number,
              full_name: parsed.data.full_name,
              department: parsed.data.department,
              year_of_study: parsed.data.year_of_study,
              assigned_block_id: parsed.data.assigned_block_id || null,
              assigned_room_id: null,
              is_claimed: false,
              claimed_by: null,
              created_by: session.profile.id,
              created_at: new Date().toISOString(),
            };
            db.approved_roll_numbers.unshift(rec);
            return rec;
          });
          return NextResponse.json({ item }, { status: 201 });
        }
        const supabase = await createSupabaseServer();
        const { data, error } = await supabase
          .from("approved_roll_numbers")
          .insert({
            roll_number: parsed.data.roll_number,
            full_name: parsed.data.full_name,
            department: parsed.data.department,
            year_of_study: parsed.data.year_of_study,
            assigned_block_id: parsed.data.assigned_block_id || null,
            created_by: session.profile.id,
          })
          .select("*")
          .single();
        if (error) throw new Error(error.message);
        return NextResponse.json({ item: data }, { status: 201 });
      }

      case "block": {
        const parsed = createBlockSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
        }
        if (session.mode === "demo") {
          const item = mutateDemoDb((db) => {
            if (db.hostel_blocks.some((b) => b.code === parsed.data.code)) {
              throw new Error("Block code already exists.");
            }
            const rec = {
              id: `blk-${crypto.randomBytes(4).toString("hex")}`,
              ...parsed.data,
              is_active: true,
              created_at: new Date().toISOString(),
            };
            db.hostel_blocks.push(rec);
            return rec;
          });
          return NextResponse.json({ item }, { status: 201 });
        }
        const supabase = await createSupabaseServer();
        const { data, error } = await supabase
          .from("hostel_blocks")
          .insert({ ...parsed.data, is_active: true })
          .select("*")
          .single();
        if (error) throw new Error(error.message);
        return NextResponse.json({ item: data }, { status: 201 });
      }

      case "room": {
        const parsed = createRoomSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
        }
        if (session.mode === "demo") {
          const item = mutateDemoDb((db) => {
            if (
              db.rooms.some(
                (r) =>
                  r.block_id === parsed.data.block_id &&
                  r.room_number === parsed.data.room_number
              )
            ) {
              throw new Error("Room already exists in this block.");
            }
            const rec = {
              id: `rm-${crypto.randomBytes(4).toString("hex")}`,
              ...parsed.data,
              is_active: true,
            };
            db.rooms.push(rec);
            return rec;
          });
          return NextResponse.json({ item }, { status: 201 });
        }
        const supabase = await createSupabaseServer();
        const { data, error } = await supabase
          .from("rooms")
          .insert({ ...parsed.data, is_active: true })
          .select("*")
          .single();
        if (error) throw new Error(error.message);
        return NextResponse.json({ item: data }, { status: 201 });
      }

      case "category": {
        const parsed = createCategorySchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
        }
        if (session.mode === "demo") {
          const item = mutateDemoDb((db) => {
            if (db.categories.some((c) => c.slug === parsed.data.slug)) {
              throw new Error("Category slug already exists.");
            }
            const rec = {
              id: `cat-${crypto.randomBytes(4).toString("hex")}`,
              ...parsed.data,
              icon: "wrench",
              is_active: true,
              sort_order: db.categories.length + 1,
            };
            db.categories.push(rec);
            return rec;
          });
          return NextResponse.json({ item }, { status: 201 });
        }
        const supabase = await createSupabaseServer();
        const { data, error } = await supabase
          .from("complaint_categories")
          .insert({ ...parsed.data, icon: "wrench", is_active: true })
          .select("*")
          .single();
        if (error) throw new Error(error.message);
        return NextResponse.json({ item: data }, { status: 201 });
      }

      case "user_update": {
        const userId = String(body.user_id || "");
        const parsed = updateUserSchema.safeParse(body);
        if (!userId || !parsed.success) {
          return NextResponse.json(
            { error: parsed.success ? "User ID missing" : parsed.error.issues[0]?.message },
            { status: 400 }
          );
        }
        const updated = await updateUserRoleAndBlock(session, userId, parsed.data);
        return NextResponse.json({ item: updated });
      }

      case "roll_number_delete": {
        const id = String(body.id || "");
        if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });
        if (session.mode === "demo") {
          mutateDemoDb((db) => {
            db.approved_roll_numbers = db.approved_roll_numbers.filter(
              (r) => !(r.id === id && !r.is_claimed)
            );
          });
          return NextResponse.json({ ok: true });
        }
        const supabase = await createSupabaseServer();
        await supabase
          .from("approved_roll_numbers")
          .delete()
          .eq("id", id)
          .eq("is_claimed", false);
        return NextResponse.json({ ok: true });
      }

      default:
        return NextResponse.json({ error: "Unknown entity operation." }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Operation failed." },
      { status: 400 }
    );
  }
}
