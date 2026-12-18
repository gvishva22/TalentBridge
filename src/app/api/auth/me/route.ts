import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readLocalDb } from "@/lib/data/local-store";
import { getCandidateProfileBundle, listNotifications } from "@/lib/data/applications-repo";

export async function GET() {
  const user = await getSessionUser();
  const supabaseConfigured = isSupabaseConfigured();

  if (!user) {
    return NextResponse.json({
      user: null,
      supabaseConfigured,
    });
  }

  let savedJobIds: string[] = [];
  let company = null;
  let candidateProfile = null;
  let resumes = [] as Awaited<ReturnType<typeof getCandidateProfileBundle>>["resumes"];
  let freelancerProfile = null;

  if (supabaseConfigured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const [{ data: saved }, { data: rp }, { data: fp }] = await Promise.all([
        supabase.from("saved_jobs").select("job_id").eq("user_id", user.id),
        supabase.from("recruiter_profiles").select("*, company:companies(*)").eq("user_id", user.id).maybeSingle(),
        supabase.from("freelancer_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      ]);
      savedJobIds = (saved ?? []).map((s) => s.job_id);
      company = rp?.company ?? null;
      freelancerProfile = fp ?? null;
    }
  } else {
    const db = readLocalDb();
    savedJobIds = db.saved_jobs.filter((s) => s.user_id === user.id).map((s) => s.job_id);
    const rp = db.recruiter_profiles.find((r) => r.user_id === user.id);
    if (rp?.company_id) {
      company = db.companies.find((c) => c.id === rp.company_id) ?? null;
    }
    freelancerProfile = db.freelancer_profiles.find((f) => f.user_id === user.id) ?? null;
  }

  if (user.role === "candidate") {
    const bundle = await getCandidateProfileBundle(user.id);
    candidateProfile = bundle.profile;
    resumes = bundle.resumes;
  }

  const notifications = await listNotifications(user.id);
  const unreadNotifications = notifications.filter((n) => !n.is_read).length;

  return NextResponse.json({
    user,
    supabaseConfigured,
    candidateProfile,
    resumes,
    company,
    freelancerProfile,
    savedJobIds,
    unreadNotifications,
  });
}
