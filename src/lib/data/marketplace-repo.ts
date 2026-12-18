import crypto from "crypto";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readLocalDb, writeLocalDb } from "./local-store";
import { createNotification } from "./applications-repo";
import { slugify } from "@/lib/matching";
import type {
  FreelanceProject,
  FreelancerProfile,
  ProposalRecord,
  ProposalStatus,
  ReportRecord,
  UserRecord,
} from "@/types/database";

export async function listFreelanceProjects(filters?: {
  q?: string;
  category?: string;
  budgetType?: string;
}): Promise<FreelanceProject[]> {
  let projects: FreelanceProject[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("projects")
        .select("*, client:users(*)")
        .order("created_at", { ascending: false });
      projects = (data ?? []) as FreelanceProject[];
    }
  } else {
    const db = readLocalDb();
    const userMap = new Map(
      db.users.map((u) => {
        const { password_hash: _p, ...safe } = u;
        void _p;
        return [u.id, safe];
      })
    );
    projects = db.projects.map((p) => ({
      ...p,
      client: userMap.get(p.client_id),
    }));
  }

  return projects.filter((p) => {
    if (filters?.category && filters.category !== "All" && p.category !== filters.category) {
      return false;
    }
    if (filters?.budgetType && filters.budgetType !== "All" && p.budget_type !== filters.budgetType) {
      return false;
    }
    if (filters?.q) {
      const q = filters.q.toLowerCase();
      const hay = `${p.title} ${p.description} ${p.skills_required.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function createFreelanceProject(
  clientId: string,
  payload: {
    title: string;
    category: string;
    description: string;
    budget_min: number;
    budget_max: number;
    budget_type: "Fixed" | "Hourly";
    currency?: string;
    skills_required: string[];
    deadline?: string | null;
    experience_level?: FreelanceProject["experience_level"];
  }
): Promise<FreelanceProject> {
  const now = new Date().toISOString();
  const slug = `${slugify(payload.title)}-${Math.random().toString(36).slice(2, 7)}`;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");
    const { data, error } = await supabase
      .from("projects")
      .insert({
        client_id: clientId,
        title: payload.title,
        slug,
        category: payload.category,
        description: payload.description,
        budget_min: payload.budget_min,
        budget_max: payload.budget_max,
        budget_type: payload.budget_type,
        currency: payload.currency || "USD",
        skills_required: payload.skills_required,
        deadline: payload.deadline || null,
        experience_level: payload.experience_level || "Mid",
        status: "Open",
      })
      .select("*, client:users(*)")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to post project");
    return data as FreelanceProject;
  }

  const db = readLocalDb();
  const project: FreelanceProject = {
    id: crypto.randomUUID(),
    client_id: clientId,
    title: payload.title,
    slug,
    category: payload.category,
    description: payload.description,
    budget_min: payload.budget_min,
    budget_max: payload.budget_max,
    budget_type: payload.budget_type,
    currency: payload.currency || "USD",
    skills_required: payload.skills_required,
    deadline: payload.deadline || null,
    experience_level: payload.experience_level || "Mid",
    status: "Open",
    proposals_count: 0,
    created_at: now,
    updated_at: now,
  };
  db.projects.unshift(project);
  writeLocalDb(db);
  const client = db.users.find((u) => u.id === clientId);
  return { ...project, client };
}

export async function listFreelancerProfiles(search?: string, skill?: string): Promise<FreelancerProfile[]> {
  let profiles: FreelancerProfile[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("freelancer_profiles")
        .select("*, user:users(*)")
        .order("rating", { ascending: false });
      profiles = (data ?? []) as FreelancerProfile[];
    }
  } else {
    const db = readLocalDb();
    const userMap = new Map(
      db.users.map((u) => {
        const { password_hash: _p, ...safe } = u;
        void _p;
        return [u.id, safe];
      })
    );
    profiles = db.freelancer_profiles.map((fp) => ({
      ...fp,
      user: userMap.get(fp.user_id),
    }));
  }

  return profiles.filter((fp) => {
    if (search) {
      const q = search.toLowerCase();
      const hay = `${fp.title} ${fp.tagline ?? ""} ${fp.user?.full_name ?? ""} ${fp.skills.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (skill) {
      const sk = skill.toLowerCase();
      if (!fp.skills.some((s) => s.toLowerCase().includes(sk))) return false;
    }
    return true;
  });
}

export async function upsertFreelancerProfile(
  userId: string,
  payload: {
    title: string;
    tagline?: string | null;
    bio?: string | null;
    hourly_rate: number;
    currency?: string;
    skills: string[];
    categories: string[];
    portfolio_links: Array<{ title: string; url: string }>;
    availability: "Available" | "Busy" | "Unavailable";
    location?: string | null;
  }
): Promise<FreelancerProfile> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data, error } = await supabase
      .from("freelancer_profiles")
      .upsert(
        {
          user_id: userId,
          title: payload.title,
          tagline: payload.tagline ?? null,
          bio: payload.bio ?? null,
          hourly_rate: payload.hourly_rate,
          currency: payload.currency || "USD",
          skills: payload.skills,
          categories: payload.categories,
          portfolio_links: payload.portfolio_links,
          availability: payload.availability,
          location: payload.location ?? null,
        },
        { onConflict: "user_id" }
      )
      .select("*, user:users(*)")
      .single();

    if (error || !data) throw new Error(error?.message || "Failed to save freelancer profile");
    return data as FreelancerProfile;
  }

  const db = readLocalDb();
  const idx = db.freelancer_profiles.findIndex((f) => f.user_id === userId);
  const existing = idx !== -1 ? db.freelancer_profiles[idx] : null;
  const record: FreelancerProfile = {
    id: existing?.id ?? crypto.randomUUID(),
    user_id: userId,
    title: payload.title,
    tagline: payload.tagline ?? null,
    bio: payload.bio ?? null,
    hourly_rate: payload.hourly_rate,
    currency: payload.currency || "USD",
    skills: payload.skills,
    categories: payload.categories,
    portfolio_links: payload.portfolio_links,
    availability: payload.availability,
    completed_projects: existing?.completed_projects ?? 0,
    rating: existing?.rating ?? 5.0,
    location: payload.location ?? null,
    created_at: existing?.created_at ?? now,
    updated_at: now,
  };
  if (idx !== -1) {
    db.freelancer_profiles[idx] = record;
  } else {
    db.freelancer_profiles.unshift(record);
  }
  writeLocalDb(db);
  const user = db.users.find((u) => u.id === userId);
  return { ...record, user };
}

export async function listProposalsForUser(user: UserRecord, projectId?: string): Promise<ProposalRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    let query = supabase
      .from("proposals")
      .select("*, freelancer:users(*), project:projects(*)")
      .order("created_at", { ascending: false });

    if (projectId) query = query.eq("project_id", projectId);
    const { data } = await query;
    return (data ?? []) as ProposalRecord[];
  }

  const db = readLocalDb();
  const userMap = new Map(
    db.users.map((u) => {
      const { password_hash: _p, ...safe } = u;
      void _p;
      return [u.id, safe];
    })
  );
  const fpMap = new Map(db.freelancer_profiles.map((fp) => [fp.user_id, fp]));
  const projMap = new Map(db.projects.map((p) => [p.id, p]));

  return db.proposals
    .filter((prop) => {
      if (projectId && prop.project_id !== projectId) return false;
      const proj = projMap.get(prop.project_id);
      if (user.role === "admin") return true;
      return prop.freelancer_id === user.id || proj?.client_id === user.id;
    })
    .map((prop) => ({
      ...prop,
      freelancer: userMap.get(prop.freelancer_id),
      freelancer_profile: fpMap.get(prop.freelancer_id),
      project: projMap.get(prop.project_id),
    }));
}

export async function submitProposal(
  freelancerId: string,
  payload: {
    project_id: string;
    cover_letter: string;
    bid_amount: number;
    delivery_days: number;
  }
): Promise<ProposalRecord> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data: dup } = await supabase
      .from("proposals")
      .select("id")
      .eq("project_id", payload.project_id)
      .eq("freelancer_id", freelancerId)
      .maybeSingle();
    if (dup) throw new Error("DUPLICATE_PROPOSAL");

    const { data: project } = await supabase
      .from("projects")
      .select("id, title, client_id")
      .eq("id", payload.project_id)
      .single();
    if (!project) throw new Error("PROJECT_NOT_FOUND");

    const { data, error } = await supabase
      .from("proposals")
      .insert({
        project_id: payload.project_id,
        freelancer_id: freelancerId,
        cover_letter: payload.cover_letter,
        bid_amount: payload.bid_amount,
        delivery_days: payload.delivery_days,
        status: "Submitted",
      })
      .select("*")
      .single();

    if (error || !data) throw new Error(error?.message || "Failed to submit proposal");

    await createNotification({
      user_id: project.client_id,
      type: "new_proposal",
      title: `New Proposal for "${project.title}"`,
      message: `A freelancer submitted a proposal ($${payload.bid_amount}, ${payload.delivery_days} days).`,
      link: "/freelance",
    });

    return data as ProposalRecord;
  }

  const db = readLocalDb();
  const dup = db.proposals.find(
    (p) => p.project_id === payload.project_id && p.freelancer_id === freelancerId
  );
  if (dup) throw new Error("DUPLICATE_PROPOSAL");

  const pIdx = db.projects.findIndex((p) => p.id === payload.project_id);
  if (pIdx === -1) throw new Error("PROJECT_NOT_FOUND");

  const proposal: ProposalRecord = {
    id: crypto.randomUUID(),
    project_id: payload.project_id,
    freelancer_id: freelancerId,
    cover_letter: payload.cover_letter,
    bid_amount: payload.bid_amount,
    delivery_days: payload.delivery_days,
    status: "Submitted",
    created_at: now,
    updated_at: now,
  };
  db.proposals.unshift(proposal);
  db.projects[pIdx].proposals_count += 1;
  writeLocalDb(db);

  await createNotification({
    user_id: db.projects[pIdx].client_id,
    type: "new_proposal",
    title: `New Proposal for "${db.projects[pIdx].title}"`,
    message: `Received a proposal for $${payload.bid_amount} (${payload.delivery_days} days).`,
    link: "/freelance",
  });

  return proposal;
}

export async function updateProposalStatus(
  proposalId: string,
  actor: UserRecord,
  status: ProposalStatus
): Promise<ProposalRecord | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const { data: existing } = await supabase
      .from("proposals")
      .select("*, project:projects(*)")
      .eq("id", proposalId)
      .single();
    if (!existing) return null;
    if (actor.role !== "admin" && existing.project?.client_id !== actor.id) {
      throw new Error("FORBIDDEN");
    }

    const { data: updated, error } = await supabase
      .from("proposals")
      .update({ status })
      .eq("id", proposalId)
      .select("*")
      .single();
    if (error || !updated) throw new Error(error?.message || "Update failed");

    await createNotification({
      user_id: existing.freelancer_id,
      type: "proposal_status",
      title: `Proposal ${status}`,
      message: `Your proposal for "${existing.project?.title}" was marked as ${status}.`,
      link: "/freelance",
    });

    return updated as ProposalRecord;
  }

  const db = readLocalDb();
  const idx = db.proposals.findIndex((p) => p.id === proposalId);
  if (idx === -1) return null;
  const project = db.projects.find((p) => p.id === db.proposals[idx].project_id);
  if (actor.role !== "admin" && project?.client_id !== actor.id) {
    throw new Error("FORBIDDEN");
  }

  db.proposals[idx].status = status;
  db.proposals[idx].updated_at = now;
  writeLocalDb(db);

  await createNotification({
    user_id: db.proposals[idx].freelancer_id,
    type: "proposal_status",
    title: `Proposal ${status}`,
    message: `Your proposal for "${project?.title ?? "project"}" is now ${status}.`,
    link: "/freelance",
  });

  return db.proposals[idx];
}

export async function createJobReport(
  reporterId: string | null,
  payload: { job_id: string; reason: string; details?: string }
): Promise<ReportRecord> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");
    const { data, error } = await supabase
      .from("reports")
      .insert({
        reporter_id: reporterId,
        job_id: payload.job_id,
        reason: payload.reason,
        details: payload.details ?? null,
        status: "Pending",
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to submit report");
    return data as ReportRecord;
  }

  const db = readLocalDb();
  const report: ReportRecord = {
    id: crypto.randomUUID(),
    reporter_id: reporterId,
    job_id: payload.job_id,
    reason: payload.reason,
    details: payload.details ?? null,
    status: "Pending",
    admin_notes: null,
    created_at: now,
    updated_at: now,
  };
  db.reports.unshift(report);
  writeLocalDb(db);
  return report;
}
