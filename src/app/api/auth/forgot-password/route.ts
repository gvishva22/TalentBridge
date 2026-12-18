import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readLocalDb } from "@/lib/data/local-store";

const schema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide a valid email address" }, { status: 400 });
    }

    const { email } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) return NextResponse.json({ error: "Auth unavailable" }, { status: 500 });
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${getAppUrl()}/reset-password`,
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({
        message: "If an account exists for that email, a password reset link has been sent.",
      });
    }

    // Local demo mode: return a safe reset path for testing
    const db = readLocalDb();
    const found = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim());
    return NextResponse.json({
      message: "Password reset instructions prepared.",
      demoResetUrl: found
        ? `/reset-password?email=${encodeURIComponent(found.email)}`
        : undefined,
    });
  } catch {
    return NextResponse.json({ error: "Failed to request password reset" }, { status: 500 });
  }
}
