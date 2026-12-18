import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readLocalDb } from "@/lib/data/local-store";
import { DEMO_SESSION_COOKIE } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login credentials" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json({ error: "Auth client unavailable" }, { status: 500 });
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message || "Invalid email or password" },
          { status: 401 }
        );
      }

      const { data: userProfile } = await supabase
        .from("users")
        .select("*")
        .eq("id", data.user.id)
        .single();

      if (userProfile && !userProfile.is_active) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: "Your account has been suspended. Please contact support." },
          { status: 403 }
        );
      }

      return NextResponse.json({ user: userProfile });
    }

    // Local demo auth
    const db = readLocalDb();
    const found = db.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim()
    );
    if (!found || (found.password_hash && found.password_hash !== password)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }
    if (!found.is_active) {
      return NextResponse.json(
        { error: "Your account has been deactivated by an administrator." },
        { status: 403 }
      );
    }

    const { password_hash: _p, ...safeUser } = found;
    void _p;
    const response = NextResponse.json({ user: safeUser });
    response.cookies.set(DEMO_SESSION_COOKIE, found.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Unable to process login request" }, { status: 500 });
  }
}
