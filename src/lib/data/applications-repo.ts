import crypto from "crypto";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readLocalDb, writeLocalDb } from "./local-store";
import { calculateProfileCompletion } from "@/lib/matching";
import type {
  ApplicationRecord,
  ApplicationStatus,
  CandidateProfile,
  InterviewRecord,
  MessageRecord,
  NotificationRecord,
  ResumeRecord,
  ScreeningAnswer,
  UserRecord,
} from "@/types/database";

export async function createNotification(input: {
  user_id: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  metadata?: Record<string, unknown>;
}) {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      await supabase.from("notifications").insert({
        user_id: input.user_id,
        type: input.type,
        title: input.title,
        message: input.message,
        link: input.link ?? null,
        metadata: input.metadata ?? {},
      });
    }
    return;
  }

  const db = readLocalDb();
  db.notifications.unshift({
    id: crypto.randomUUID(),
    user_id: input.user_id,
    type: input.type,
    title: input.title,
    message: input.message,
    link: input.link ?? null,
    is_read: false,
    metadata: input.metadata ?? {},
    created_at: new Date().toISOString(),
  });
  writeLocalDb(db);
}

export async function getCandidateProfileBundle(userId: string): Promise<{
  user: UserRecord | null;
  profile: CandidateProfile | null;
  resumes: ResumeRecord[];
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return { user: null, profile: null, resumes: [] };
    const [{ data: u }, { data: p }, { data: r }] = await Promise.all([
      supabase.from("users").select("*").eq("id", userId).single(),
      supabase.from("candidate_profiles").select("*").eq("user_id", userId).single(),
      supabase.from("resumes").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    ]);
    return {
      user: (u as UserRecord) ?? null,
      profile: (p as CandidateProfile) ?? null,
      resumes: (r as ResumeRecord[]) ?? [],
    };
  }

  const db = readLocalDb();
  const userRow = db.users.find((u) => u.id === userId);
  const safeUser = userRow
    ? (({ password_hash: _p, ...rest }) => {
        void _p;
        return rest;
      })(userRow)
    : null;
  const profile = db.candidate_profiles.find((p) => p.user_id === userId) ?? null;
  const resumes = db.resumes.filter((r) => r.user_id === userId);
  return { user: safeUser, profile, resumes };
}

export async function updateCandidateProfileBundle(
  userId: string,
  payload: Record<string, unknown>
): Promise<{ user: UserRecord; profile: CandidateProfile }> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const userUpdates: Record<string, unknown> = {};
    if (typeof payload.full_name === "string") userUpdates.full_name = payload.full_name;
    if (payload.headline !== undefined) userUpdates.headline = payload.headline;
    if (payload.phone !== undefined) userUpdates.phone = payload.phone;
    if (payload.avatar_url !== undefined) userUpdates.avatar_url = payload.avatar_url;

    if (Object.keys(userUpdates).length > 0) {
      await supabase.from("users").update(userUpdates).eq("id", userId);
    }

    const { data: userRow } = await supabase.from("users").select("*").eq("id", userId).single();
    const { data: resumes } = await supabase.from("resumes").select("*").eq("user_id", userId);

    const profileData = {
      user_id: userId,
      bio: payload.bio ?? null,
      location: payload.location ?? null,
      preferred_locations: payload.preferred_locations ?? [],
      expected_salary_min: payload.expected_salary_min ?? null,
      expected_salary_max: payload.expected_salary_max ?? null,
      salary_currency: payload.salary_currency ?? "USD",
      experience_years: payload.experience_years ?? 0,
      current_title: payload.current_title ?? null,
      education: payload.education ?? [],
      experience: payload.experience ?? [],
      skills: payload.skills ?? [],
      career_interests: payload.career_interests ?? [],
      portfolio_url: payload.portfolio_url ?? null,
      linkedin_url: payload.linkedin_url ?? null,
      github_url: payload.github_url ?? null,
      open_to_work: payload.open_to_work ?? true,
    };

    const completion = calculateProfileCompletion(
      userRow as UserRecord,
      profileData as Partial<CandidateProfile>,
      (resumes ?? []) as ResumeRecord[]
    );

    const { data: savedProfile, error } = await supabase
      .from("candidate_profiles")
      .upsert({ ...profileData, profile_completion: completion }, { onConflict: "user_id" })
      .select("*")
      .single();

    if (error || !savedProfile) throw new Error(error?.message || "Failed to update profile");
    return { user: userRow as UserRecord, profile: savedProfile as CandidateProfile };
  }

  const db = readLocalDb();
  const uIdx = db.users.findIndex((u) => u.id === userId);
  if (uIdx === -1) throw new Error("User not found");

  if (typeof payload.full_name === "string") db.users[uIdx].full_name = payload.full_name;
  if (payload.headline !== undefined) db.users[uIdx].headline = payload.headline as string | null;
  if (payload.phone !== undefined) db.users[uIdx].phone = payload.phone as string | null;
  if (payload.avatar_url !== undefined) db.users[uIdx].avatar_url = payload.avatar_url as string | null;
  db.users[uIdx].updated_at = now;

  let pIdx = db.candidate_profiles.findIndex((p) => p.user_id === userId);
  const existingProfile = pIdx !== -1 ? db.candidate_profiles[pIdx] : null;
  const resumes = db.resumes.filter((r) => r.user_id === userId);

  const merged: CandidateProfile = {
    id: existingProfile?.id ?? crypto.randomUUID(),
    user_id: userId,
    bio: (payload.bio as string | null) ?? existingProfile?.bio ?? null,
    location: (payload.location as string | null) ?? existingProfile?.location ?? null,
    preferred_locations:
      (payload.preferred_locations as string[]) ?? existingProfile?.preferred_locations ?? [],
    expected_salary_min:
      payload.expected_salary_min !== undefined
        ? (payload.expected_salary_min as number | null)
        : existingProfile?.expected_salary_min ?? null,
    expected_salary_max:
      payload.expected_salary_max !== undefined
        ? (payload.expected_salary_max as number | null)
        : existingProfile?.expected_salary_max ?? null,
    salary_currency:
      (payload.salary_currency as string) ?? existingProfile?.salary_currency ?? "USD",
    experience_years:
      (payload.experience_years as number) ?? existingProfile?.experience_years ?? 0,
    current_title:
      (payload.current_title as string | null) ?? existingProfile?.current_title ?? null,
    education: (payload.education as CandidateProfile["education"]) ?? existingProfile?.education ?? [],
    experience:
      (payload.experience as CandidateProfile["experience"]) ?? existingProfile?.experience ?? [],
    skills: (payload.skills as string[]) ?? existingProfile?.skills ?? [],
    career_interests:
      (payload.career_interests as string[]) ?? existingProfile?.career_interests ?? [],
    portfolio_url:
      (payload.portfolio_url as string | null) ?? existingProfile?.portfolio_url ?? null,
    linkedin_url:
      (payload.linkedin_url as string | null) ?? existingProfile?.linkedin_url ?? null,
    github_url: (payload.github_url as string | null) ?? existingProfile?.github_url ?? null,
    open_to_work:
      payload.open_to_work !== undefined
        ? Boolean(payload.open_to_work)
        : existingProfile?.open_to_work ?? true,
    profile_completion: 0,
    updated_at: now,
  };

  merged.profile_completion = calculateProfileCompletion(db.users[uIdx], merged, resumes);

  if (pIdx !== -1) {
    db.candidate_profiles[pIdx] = merged;
  } else {
    db.candidate_profiles.push(merged);
  }

  writeLocalDb(db);
  const { password_hash: _p, ...safeUser } = db.users[uIdx];
  void _p;
  return { user: safeUser, profile: merged };
}

export async function addResumeRecord(
  userId: string,
  input: {
    file_name: string;
    file_path: string;
    file_url: string;
    file_size: number;
    mime_type: string;
    is_default?: boolean;
  }
): Promise<ResumeRecord> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    if (input.is_default) {
      await supabase.from("resumes").update({ is_default: false }).eq("user_id", userId);
    }
    const { data, error } = await supabase
      .from("resumes")
      .insert({
        user_id: userId,
        file_name: input.file_name,
        file_path: input.file_path,
        file_url: input.file_url,
        file_size: input.file_size,
        mime_type: input.mime_type,
        is_default: input.is_default ?? true,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to save resume");
    return data as ResumeRecord;
  }

  const db = readLocalDb();
  if (input.is_default !== false) {
    db.resumes.forEach((r) => {
      if (r.user_id === userId) r.is_default = false;
    });
  }
  const record: ResumeRecord = {
    id: crypto.randomUUID(),
    user_id: userId,
    file_name: input.file_name,
    file_path: input.file_path,
    file_url: input.file_url,
    file_size: input.file_size,
    mime_type: input.mime_type,
    is_default: input.is_default ?? true,
    created_at: new Date().toISOString(),
  };
  db.resumes.unshift(record);
  writeLocalDb(db);
  return record;
}

export async function deleteResumeRecord(userId: string, resumeId: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return false;
    const { error } = await supabase
      .from("resumes")
      .delete()
      .eq("id", resumeId)
      .eq("user_id", userId);
    return !error;
  }

  const db = readLocalDb();
  const prevLen = db.resumes.length;
  db.resumes = db.resumes.filter((r) => !(r.id === resumeId && r.user_id === userId));
  writeLocalDb(db);
  return db.resumes.length < prevLen;
}

export async function submitApplication(
  candidateId: string,
  payload: {
    job_id: string;
    resume_id?: string | null;
    resume_url?: string | null;
    resume_name?: string | null;
    cover_letter?: string;
    screening_answers?: ScreeningAnswer[];
  }
): Promise<ApplicationRecord> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data: dup } = await supabase
      .from("applications")
      .select("id")
      .eq("job_id", payload.job_id)
      .eq("candidate_id", candidateId)
      .maybeSingle();

    if (dup) {
      throw new Error("DUPLICATE_APPLICATION");
    }

    const { data: job } = await supabase
      .from("jobs")
      .select("id, title, recruiter_id")
      .eq("id", payload.job_id)
      .single();

    if (!job) throw new Error("JOB_NOT_FOUND");

    let resumeUrl = payload.resume_url ?? null;
    let resumeName = payload.resume_name ?? null;
    if (payload.resume_id && !resumeUrl) {
      const { data: res } = await supabase
        .from("resumes")
        .select("*")
        .eq("id", payload.resume_id)
        .single();
      if (res) {
        resumeUrl = res.file_url;
        resumeName = res.file_name;
      }
    }

    const { data: inserted, error } = await supabase
      .from("applications")
      .insert({
        job_id: payload.job_id,
        candidate_id: candidateId,
        resume_id: payload.resume_id ?? null,
        resume_url: resumeUrl,
        resume_name: resumeName,
        cover_letter: payload.cover_letter ?? null,
        screening_answers: payload.screening_answers ?? [],
        status: "Applied",
      })
      .select("*")
      .single();

    if (error || !inserted) throw new Error(error?.message || "Failed to apply");

    await createNotification({
      user_id: job.recruiter_id,
      type: "new_application",
      title: `New Application for ${job.title}`,
      message: "A candidate just submitted an application for your open role.",
      link: "/dashboard/recruiter",
      metadata: { job_id: job.id, application_id: inserted.id },
    });

    return inserted as ApplicationRecord;
  }

  const db = readLocalDb();
  const duplicate = db.applications.find(
    (a) => a.job_id === payload.job_id && a.candidate_id === candidateId
  );
  if (duplicate) {
    throw new Error("DUPLICATE_APPLICATION");
  }

  const jobIdx = db.jobs.findIndex((j) => j.id === payload.job_id);
  if (jobIdx === -1) throw new Error("JOB_NOT_FOUND");

  const candidate = db.users.find((u) => u.id === candidateId);
  let resumeUrl = payload.resume_url ?? null;
  let resumeName = payload.resume_name ?? null;

  if (payload.resume_id) {
    const res = db.resumes.find((r) => r.id === payload.resume_id);
    if (res) {
      resumeUrl = res.file_url;
      resumeName = res.file_name;
    }
  }

  const application: ApplicationRecord = {
    id: crypto.randomUUID(),
    job_id: payload.job_id,
    candidate_id: candidateId,
    resume_id: payload.resume_id ?? null,
    resume_url: resumeUrl,
    resume_name: resumeName,
    cover_letter: payload.cover_letter ?? null,
    screening_answers: payload.screening_answers ?? [],
    status: "Applied",
    recruiter_notes: null,
    applied_at: now,
    updated_at: now,
  };

  db.applications.unshift(application);
  db.jobs[jobIdx].applications_count += 1;
  writeLocalDb(db);

  await createNotification({
    user_id: db.jobs[jobIdx].recruiter_id,
    type: "new_application",
    title: `New Applicant for ${db.jobs[jobIdx].title}`,
    message: `${candidate?.full_name ?? "A candidate"} applied for ${db.jobs[jobIdx].title}.`,
    link: "/dashboard/recruiter",
    metadata: { job_id: db.jobs[jobIdx].id, application_id: application.id },
  });

  return application;
}

export async function listApplicationsForUser(
  user: UserRecord,
  filters?: { jobId?: string; status?: string; q?: string }
): Promise<ApplicationRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];

    let query = supabase
      .from("applications")
      .select("*, job:jobs(*, company:companies(*)), candidate:users(*)")
      .order("applied_at", { ascending: false });

    if (user.role === "candidate") {
      query = query.eq("candidate_id", user.id);
    } else if (user.role === "recruiter") {
      const { data: myJobs } = await supabase
        .from("jobs")
        .select("id")
        .eq("recruiter_id", user.id);
      const jobIds = (myJobs ?? []).map((j) => j.id);
      if (jobIds.length === 0) return [];
      query = query.in("job_id", jobIds);
    }

    if (filters?.jobId) query = query.eq("job_id", filters.jobId);
    if (filters?.status && filters.status !== "All") query = query.eq("status", filters.status);

    const { data } = await query;
    const rows = (data ?? []) as ApplicationRecord[];

    // Hydrate candidate profiles for recruiters
    if (user.role !== "candidate" && rows.length > 0) {
      const candidateIds = Array.from(new Set(rows.map((r) => r.candidate_id)));
      const { data: profiles } = await supabase
        .from("candidate_profiles")
        .select("*")
        .in("user_id", candidateIds);
      const profMap = new Map((profiles ?? []).map((p) => [p.user_id, p as CandidateProfile]));
      rows.forEach((r) => {
        r.candidate_profile = profMap.get(r.candidate_id);
      });
    }

    if (filters?.q) {
      const q = filters.q.toLowerCase();
      return rows.filter((r) =>
        `${r.candidate?.full_name ?? ""} ${r.candidate?.email ?? ""} ${r.job?.title ?? ""} ${
          r.candidate_profile?.skills.join(" ") ?? ""
        }`
          .toLowerCase()
          .includes(q)
      );
    }
    return rows;
  }

  const db = readLocalDb();
  const companyMap = new Map(db.companies.map((c) => [c.id, c]));
  const jobMap = new Map(
    db.jobs.map((j) => [j.id, { ...j, company: companyMap.get(j.company_id) }])
  );
  const userMap = new Map(
    db.users.map((u) => {
      const { password_hash: _p, ...safe } = u;
      void _p;
      return [u.id, safe];
    })
  );
  const profileMap = new Map(db.candidate_profiles.map((p) => [p.user_id, p]));

  return db.applications
    .filter((app) => {
      const job = jobMap.get(app.job_id);
      if (user.role === "candidate" && app.candidate_id !== user.id) return false;
      if (user.role === "recruiter" && job?.recruiter_id !== user.id) return false;
      if (filters?.jobId && app.job_id !== filters.jobId) return false;
      if (filters?.status && filters.status !== "All" && app.status !== filters.status) {
        return false;
      }
      if (filters?.q) {
        const q = filters.q.toLowerCase();
        const cand = userMap.get(app.candidate_id);
        const prof = profileMap.get(app.candidate_id);
        const hay = `${cand?.full_name ?? ""} ${cand?.email ?? ""} ${job?.title ?? ""} ${
          prof?.skills.join(" ") ?? ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .map((app) => ({
      ...app,
      job: jobMap.get(app.job_id),
      candidate: userMap.get(app.candidate_id),
      candidate_profile: profileMap.get(app.candidate_id),
    }));
}

export async function updateApplicationStatus(
  applicationId: string,
  actor: UserRecord,
  status: ApplicationStatus,
  recruiterNotes?: string
): Promise<ApplicationRecord | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const { data: existing } = await supabase
      .from("applications")
      .select("*, job:jobs(*)")
      .eq("id", applicationId)
      .single();

    if (!existing) return null;
    if (actor.role !== "admin" && existing.job?.recruiter_id !== actor.id) {
      throw new Error("FORBIDDEN");
    }

    const { data: updated, error } = await supabase
      .from("applications")
      .update({
        status,
        recruiter_notes: recruiterNotes !== undefined ? recruiterNotes : existing.recruiter_notes,
      })
      .eq("id", applicationId)
      .select("*")
      .single();

    if (error || !updated) throw new Error(error?.message || "Update failed");

    await createNotification({
      user_id: existing.candidate_id,
      type: "application_status",
      title: `Application Update: ${status}`,
      message: `Your application for ${existing.job?.title ?? "a role"} is now "${status}".`,
      link: "/dashboard/candidate",
      metadata: { application_id: applicationId, status },
    });

    return updated as ApplicationRecord;
  }

  const db = readLocalDb();
  const idx = db.applications.findIndex((a) => a.id === applicationId);
  if (idx === -1) return null;

  const job = db.jobs.find((j) => j.id === db.applications[idx].job_id);
  if (actor.role !== "admin" && job?.recruiter_id !== actor.id) {
    throw new Error("FORBIDDEN");
  }

  db.applications[idx].status = status;
  if (recruiterNotes !== undefined) {
    db.applications[idx].recruiter_notes = recruiterNotes;
  }
  db.applications[idx].updated_at = now;
  writeLocalDb(db);

  await createNotification({
    user_id: db.applications[idx].candidate_id,
    type: "application_status",
    title: `Application Status Updated: ${status}`,
    message: `Your application for ${job?.title ?? "your target role"} was updated to "${status}".`,
    link: "/dashboard/candidate",
    metadata: { application_id: applicationId, status },
  });

  return db.applications[idx];
}

export async function scheduleInterview(
  recruiterId: string,
  payload: {
    application_id: string;
    scheduled_at: string;
    duration_minutes: number;
    interview_type: InterviewRecord["interview_type"];
    meeting_link?: string | null;
    location?: string | null;
    notes?: string | null;
  }
): Promise<InterviewRecord> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data: app } = await supabase
      .from("applications")
      .select("*, job:jobs(*)")
      .eq("id", payload.application_id)
      .single();

    if (!app) throw new Error("Application not found");
    if (app.job?.recruiter_id !== recruiterId) throw new Error("FORBIDDEN");

    const { data: interview, error } = await supabase
      .from("interviews")
      .insert({
        application_id: payload.application_id,
        job_id: app.job_id,
        candidate_id: app.candidate_id,
        recruiter_id: recruiterId,
        scheduled_at: payload.scheduled_at,
        duration_minutes: payload.duration_minutes,
        interview_type: payload.interview_type,
        meeting_link: payload.meeting_link ?? null,
        location: payload.location ?? null,
        notes: payload.notes ?? null,
        status: "Scheduled",
      })
      .select("*")
      .single();

    if (error || !interview) throw new Error(error?.message || "Failed to schedule interview");

    await supabase
      .from("applications")
      .update({ status: "Interview scheduled" })
      .eq("id", payload.application_id);

    await createNotification({
      user_id: app.candidate_id,
      type: "interview_scheduled",
      title: `Interview Invitation: ${app.job?.title ?? "Job"}`,
      message: `A ${payload.interview_type} interview has been scheduled for ${new Date(
        payload.scheduled_at
      ).toLocaleString()}.`,
      link: "/dashboard/candidate",
      metadata: { interview_id: interview.id },
    });

    return interview as InterviewRecord;
  }

  const db = readLocalDb();
  const appIdx = db.applications.findIndex((a) => a.id === payload.application_id);
  if (appIdx === -1) throw new Error("Application not found");
  const app = db.applications[appIdx];
  const job = db.jobs.find((j) => j.id === app.job_id);
  if (!job || job.recruiter_id !== recruiterId) throw new Error("FORBIDDEN");

  const interview: InterviewRecord = {
    id: crypto.randomUUID(),
    application_id: payload.application_id,
    job_id: app.job_id,
    candidate_id: app.candidate_id,
    recruiter_id: recruiterId,
    scheduled_at: payload.scheduled_at,
    duration_minutes: payload.duration_minutes,
    interview_type: payload.interview_type,
    meeting_link:
      payload.meeting_link ||
      `https://meet.talentbridge.io/interview-${Math.random().toString(36).slice(2, 8)}`,
    location: payload.location ?? null,
    notes: payload.notes ?? null,
    status: "Scheduled",
    created_at: new Date().toISOString(),
  };

  db.interviews.unshift(interview);
  db.applications[appIdx].status = "Interview scheduled";
  db.applications[appIdx].updated_at = new Date().toISOString();
  writeLocalDb(db);

  await createNotification({
    user_id: app.candidate_id,
    type: "interview_scheduled",
    title: `Interview Scheduled for ${job.title}`,
    message: `${payload.interview_type} interview on ${new Date(
      payload.scheduled_at
    ).toLocaleString()}.`,
    link: "/dashboard/candidate",
    metadata: { interview_id: interview.id },
  });

  return interview;
}

export async function listInterviewsForUser(user: UserRecord): Promise<InterviewRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    const col = user.role === "candidate" ? "candidate_id" : "recruiter_id";
    const { data } = await supabase
      .from("interviews")
      .select("*, job:jobs(*, company:companies(*)), candidate:users(*)")
      .eq(col, user.id)
      .order("scheduled_at", { ascending: true });
    return (data ?? []) as InterviewRecord[];
  }

  const db = readLocalDb();
  const companyMap = new Map(db.companies.map((c) => [c.id, c]));
  const jobMap = new Map(
    db.jobs.map((j) => [j.id, { ...j, company: companyMap.get(j.company_id) }])
  );
  const userMap = new Map(
    db.users.map((u) => {
      const { password_hash: _p, ...safe } = u;
      void _p;
      return [u.id, safe];
    })
  );

  return db.interviews
    .filter((i) =>
      user.role === "admin"
        ? true
        : user.role === "candidate"
        ? i.candidate_id === user.id
        : i.recruiter_id === user.id
    )
    .map((i) => ({
      ...i,
      job: jobMap.get(i.job_id),
      candidate: userMap.get(i.candidate_id),
    }));
}

export async function listNotifications(userId: string): Promise<NotificationRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(30);
    return (data ?? []) as NotificationRecord[];
  }

  const db = readLocalDb();
  return db.notifications.filter((n) => n.user_id === userId).slice(0, 30);
}

export async function markNotificationsRead(userId: string, notificationId?: string) {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return;
    let q = supabase.from("notifications").update({ is_read: true }).eq("user_id", userId);
    if (notificationId) q = q.eq("id", notificationId);
    await q;
    return;
  }

  const db = readLocalDb();
  db.notifications.forEach((n) => {
    if (n.user_id === userId && (!notificationId || n.id === notificationId)) {
      n.is_read = true;
    }
  });
  writeLocalDb(db);
}

export async function listMessagesForUser(userId: string): Promise<MessageRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    const { data } = await supabase
      .from("messages")
      .select("*, sender:users!messages_sender_id_fkey(*), recipient:users!messages_recipient_id_fkey(*)")
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
      .order("created_at", { ascending: false });
    return (data ?? []) as MessageRecord[];
  }

  const db = readLocalDb();
  const userMap = new Map(
    db.users.map((u) => {
      const { password_hash: _p, ...safe } = u;
      void _p;
      return [u.id, safe];
    })
  );

  return db.messages
    .filter((m) => m.sender_id === userId || m.recipient_id === userId)
    .map((m) => ({
      ...m,
      sender: userMap.get(m.sender_id),
      recipient: userMap.get(m.recipient_id),
    }));
}

export async function sendMessage(
  sender: UserRecord,
  payload: {
    recipient_id: string;
    subject?: string;
    body: string;
    related_job_id?: string | null;
    related_project_id?: string | null;
  }
): Promise<MessageRecord> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data, error } = await supabase
      .from("messages")
      .insert({
        sender_id: sender.id,
        recipient_id: payload.recipient_id,
        subject: payload.subject ?? null,
        body: payload.body,
        related_job_id: payload.related_job_id ?? null,
        related_project_id: payload.related_project_id ?? null,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to send message");

    await createNotification({
      user_id: payload.recipient_id,
      type: "message",
      title: `New Message from ${sender.full_name}`,
      message: payload.subject || payload.body.slice(0, 90),
      link: "/messages",
    });

    return data as MessageRecord;
  }

  const db = readLocalDb();
  const msg: MessageRecord = {
    id: crypto.randomUUID(),
    sender_id: sender.id,
    recipient_id: payload.recipient_id,
    subject: payload.subject ?? null,
    body: payload.body,
    related_job_id: payload.related_job_id ?? null,
    related_project_id: payload.related_project_id ?? null,
    is_read: false,
    created_at: new Date().toISOString(),
  };
  db.messages.unshift(msg);
  writeLocalDb(db);

  await createNotification({
    user_id: payload.recipient_id,
    type: "message",
    title: `New Message from ${sender.full_name}`,
    message: payload.subject || payload.body.slice(0, 90),
    link: "/messages",
  });

  return msg;
}
