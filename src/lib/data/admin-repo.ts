import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readLocalDb, writeLocalDb } from "./local-store";
import type {
  Company,
  Job,
  JobStatus,
  ReportRecord,
  ReportStatus,
  UserRecord,
} from "@/types/database";

export async function getAdminOverview() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const [{ data: users }, { data: companies }, { data: jobs }, { data: applications }, { data: reports }, { data: projects }] =
      await Promise.all([
        supabase.from("users").select("*").order("created_at", { ascending: false }),
        supabase.from("companies").select("*").order("created_at", { ascending: false }),
        supabase.from("jobs").select("*, company:companies(*)").order("created_at", { ascending: false }),
        supabase.from("applications").select("id, status"),
        supabase
          .from("reports")
          .select("*, job:jobs(*), reporter:users(*)")
          .order("created_at", { ascending: false }),
        supabase.from("projects").select("id, status"),
      ]);

    const userList = (users ?? []) as UserRecord[];
    const companyList = (companies ?? []) as Company[];
    const jobList = (jobs ?? []) as Job[];
    const appList = (applications ?? []) as Array<{ id: string; status: string }>;
    const reportList = (reports ?? []) as ReportRecord[];
    const projectList = (projects ?? []) as Array<{ id: string; status: string }>;

    return {
      stats: {
        totalUsers: userList.length,
        candidates: userList.filter((u) => u.role === "candidate").length,
        recruiters: userList.filter((u) => u.role === "recruiter").length,
        totalCompanies: companyList.length,
        verifiedCompanies: companyList.filter((c) => c.is_verified).length,
        totalJobs: jobList.length,
        activeJobs: jobList.filter((j) => j.status === "active").length,
        totalApplications: appList.length,
        pendingReports: reportList.filter((r) => r.status === "Pending").length,
        openProjects: projectList.filter((p) => p.status === "Open").length,
      },
      users: userList,
      companies: companyList,
      jobs: jobList,
      reports: reportList,
    };
  }

  const db = readLocalDb();
  const safeUsers = db.users.map((u) => {
    const { password_hash: _p, ...safe } = u;
    void _p;
    return safe;
  });
  const companyMap = new Map(db.companies.map((c) => [c.id, c]));
  const userMap = new Map(safeUsers.map((u) => [u.id, u]));
  const jobMap = new Map(
    db.jobs.map((j) => [j.id, { ...j, company: companyMap.get(j.company_id) }])
  );

  return {
    stats: {
      totalUsers: safeUsers.length,
      candidates: safeUsers.filter((u) => u.role === "candidate").length,
      recruiters: safeUsers.filter((u) => u.role === "recruiter").length,
      totalCompanies: db.companies.length,
      verifiedCompanies: db.companies.filter((c) => c.is_verified).length,
      totalJobs: db.jobs.length,
      activeJobs: db.jobs.filter((j) => j.status === "active").length,
      totalApplications: db.applications.length,
      pendingReports: db.reports.filter((r) => r.status === "Pending").length,
      openProjects: db.projects.filter((p) => p.status === "Open").length,
    },
    users: safeUsers,
    companies: db.companies,
    jobs: db.jobs.map((j) => ({ ...j, company: companyMap.get(j.company_id) })),
    reports: db.reports.map((r) => ({
      ...r,
      job: jobMap.get(r.job_id),
      reporter: r.reporter_id ? userMap.get(r.reporter_id) : undefined,
    })),
  };
}

export async function adminToggleUserActive(userId: string, isActive: boolean): Promise<UserRecord | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("users")
      .update({ is_active: isActive })
      .eq("id", userId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as UserRecord;
  }

  const db = readLocalDb();
  const idx = db.users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;
  db.users[idx].is_active = isActive;
  db.users[idx].updated_at = new Date().toISOString();
  writeLocalDb(db);
  const { password_hash: _p, ...safe } = db.users[idx];
  void _p;
  return safe;
}

export async function adminVerifyCompany(companyId: string, isVerified: boolean): Promise<Company | null> {
  const verifiedAt = isVerified ? new Date().toISOString() : null;
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("companies")
      .update({ is_verified: isVerified, verified_at: verifiedAt })
      .eq("id", companyId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Company;
  }

  const db = readLocalDb();
  const idx = db.companies.findIndex((c) => c.id === companyId);
  if (idx === -1) return null;
  db.companies[idx].is_verified = isVerified;
  db.companies[idx].verified_at = verifiedAt;
  db.companies[idx].updated_at = new Date().toISOString();
  writeLocalDb(db);
  return db.companies[idx];
}

export async function adminUpdateJobStatus(jobId: string, status: JobStatus): Promise<Job | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("jobs")
      .update({ status })
      .eq("id", jobId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Job;
  }

  const db = readLocalDb();
  const idx = db.jobs.findIndex((j) => j.id === jobId);
  if (idx === -1) return null;
  db.jobs[idx].status = status;
  db.jobs[idx].updated_at = new Date().toISOString();
  writeLocalDb(db);
  return db.jobs[idx];
}

export async function adminResolveReport(
  reportId: string,
  status: ReportStatus,
  adminNotes?: string,
  closeJob?: boolean
): Promise<ReportRecord | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const { data: updated, error } = await supabase
      .from("reports")
      .update({ status, admin_notes: adminNotes ?? null })
      .eq("id", reportId)
      .select("*")
      .single();
    if (error || !updated) throw new Error(error?.message || "Failed to update report");
    if (closeJob) {
      await supabase.from("jobs").update({ status: "closed" }).eq("id", updated.job_id);
    }
    return updated as ReportRecord;
  }

  const db = readLocalDb();
  const idx = db.reports.findIndex((r) => r.id === reportId);
  if (idx === -1) return null;
  db.reports[idx].status = status;
  db.reports[idx].admin_notes = adminNotes ?? db.reports[idx].admin_notes;
  db.reports[idx].updated_at = now;
  if (closeJob) {
    const jIdx = db.jobs.findIndex((j) => j.id === db.reports[idx].job_id);
    if (jIdx !== -1) {
      db.jobs[jIdx].status = "closed";
      db.jobs[jIdx].updated_at = now;
    }
  }
  writeLocalDb(db);
  return db.reports[idx];
}
