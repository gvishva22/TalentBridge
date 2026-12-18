import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { readLocalDb } from "@/lib/data/local-store";
import type { UserRecord, UserRole } from "@/types/database";

export const DEMO_SESSION_COOKIE = "tb_demo_uid";

export async function getSessionUser(): Promise<UserRecord | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (!authUser) return null;

    const { data: profile } = await supabase
      .from("users")
      .select("*")
      .eq("id", authUser.id)
      .single();

    if (!profile || !profile.is_active) return null;
    return profile as UserRecord;
  }

  // Local demo mode
  const cookieStore = await cookies();
  const uid = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (!uid) return null;

  const db = readLocalDb();
  const found = db.users.find((u) => u.id === uid);
  if (!found || !found.is_active) return null;
  const { password_hash: _pw, ...safeUser } = found;
  void _pw;
  return safeUser;
}

export async function requireSessionUser(
  allowedRoles?: UserRole[]
): Promise<{ user: UserRecord; error?: never } | { user?: never; error: Response }> {
  const user = await getSessionUser();
  if (!user) {
    return {
      error: Response.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      error: Response.json({ error: "Forbidden: insufficient permissions" }, { status: 403 }),
    };
  }
  return { user };
}
