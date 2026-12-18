import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readLocalDb, writeLocalDb } from "@/lib/data/local-store";

const schema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters"),
  email: z.string().email().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password" },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) return NextResponse.json({ error: "Auth unavailable" }, { status: 500 });
      const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ success: true });
    }

    if (!parsed.data.email) {
      return NextResponse.json(
        { error: "Email is required to reset password in demo mode" },
        { status: 400 }
      );
    }

    const db = readLocalDb();
    const idx = db.users.findIndex(
      (u) => u.email.toLowerCase() === parsed.data.email!.toLowerCase().trim()
    );
    if (idx === -1) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }
    db.users[idx].password_hash = parsed.data.password;
    db.users[idx].updated_at = new Date().toISOString();
    writeLocalDb(db);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Password reset failed" }, { status: 500 });
  }
}
