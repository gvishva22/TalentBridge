import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DEMO_SESSION_COOKIE } from "@/lib/auth/session";

export async function POST() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  }
  const response = NextResponse.json({ success: true });
  response.cookies.delete(DEMO_SESSION_COOKIE);
  return response;
}
