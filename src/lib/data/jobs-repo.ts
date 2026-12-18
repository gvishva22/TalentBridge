import crypto from "crypto";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readLocalDb, writeLocalDb } from "./local-store";
import { slugify } from "@/lib/matching";
import type { Company, Job, JobStatus } from "@/types/database";

export interface JobQueryFilters {
  q?: string;
  company?: string;
  location?: string;
  salaryMin?: number;
  salaryMax?: number;
  experienceLevel?: string;
  employmentType?: string;
  workMode?: string;
  education?: string;
  skill?: string;
  datePosted?: string;
  category?: string;
  featured?: boolean;
  trending?: boolean;
  recruiterId?: string;
  companyId?: string;
  includeAllStatuses?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

export async function queryJobs(filters: JobQueryFilters = {}) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(50, Math.max(1, filters.limit ?? 10));

  let allJobs: Job[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      let query = supabase
        .from("jobs")
        .select("*, company:companies(*), job_skills(skill_name)")
        .order("created_at", { ascending: false });

      if (!filters.includeAllStatuses) {
        query = query.eq("status", "active");
      }
      if (filters.recruiterId) {
        query = query.eq("recruiter_id", filters.recruiterId);
      }
      if (filters.companyId) {
        query = query.eq("company_id", filters.companyId);
      }
      const { data } = await query;
      if (data) {
        allJobs = data.map((row: Record<string, unknown>) => ({
          ...(row as unknown as Job),
          skills: Array.isArray(row.job_skills)
            ? (row.job_skills as Array<{ skill_name: string }>).map((s) => s.skill_name)
            : [],
        }));
      }
    }
  } else {
    const db = readLocalDb();
    const companyMap = new Map(db.companies.map((c) => [c.id, c]));
    allJobs = db.jobs.map((j) => ({
      ...j,
      company: companyMap.get(j.company_id),
    }));
  }

  const now = Date.now();
  const filtered = allJobs.filter((job) => {
    if (!filters.includeAllStatuses && job.status !== "active") return false;
    if (filters.recruiterId && job.recruiter_id !== filters.recruiterId) return false;
    if (filters.companyId && job.company_id !== filters.companyId) return false;
    if (filters.featured && !job.is_featured) return false;
    if (filters.trending && !job.is_trending) return false;

    if (filters.q) {
      const q = filters.q.toLowerCase().trim();
      const haystack = [
        job.title,
        job.description,
        job.category,
        job.company?.name ?? "",
        ...(job.skills ?? []),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (filters.company) {
      const compQ = filters.company.toLowerCase().trim();
      if (!(job.company?.name ?? "").toLowerCase().includes(compQ)) return false;
    }

    if (filters.location) {
      const locQ = filters.location.toLowerCase().trim();
      if (locQ === "remote") {
        if (job.work_mode !== "Remote" && !job.location.toLowerCase().includes("remote")) {
          return false;
        }
      } else if (!job.location.toLowerCase().includes(locQ)) {
        return false;
      }
    }

    if (filters.salaryMin !== undefined && filters.salaryMin > 0) {
      const maxComp = job.salary_max ?? job.salary_min ?? 0;
      if (maxComp < filters.salaryMin) return false;
    }

    if (filters.salaryMax !== undefined && filters.salaryMax > 0) {
      const minComp = job.salary_min ?? 0;
      if (minComp > filters.salaryMax) return false;
    }

    if (filters.experienceLevel && job.experience_level !== filters.experienceLevel) {
      return false;
    }

    if (filters.employmentType && job.employment_type !== filters.employmentType) {
      return false;
    }

    if (filters.workMode && job.work_mode !== filters.workMode) {
      return false;
    }

    if (filters.education) {
      const eduQ = filters.education.toLowerCase().trim();
      if (!job.education_qualification.toLowerCase().includes(eduQ)) return false;
    }

    if (filters.skill) {
      const skillQ = filters.skill.toLowerCase().trim();
      const hasSkill = (job.skills ?? []).some((s) => s.toLowerCase().includes(skillQ));
      if (!hasSkill) return false;
    }

    if (filters.category && filters.category !== "All") {
      if (job.category.toLowerCase() !== filters.category.toLowerCase()) return false;
    }

    if (filters.datePosted) {
      const createdMs = new Date(job.created_at).getTime();
      const hours = (now - createdMs) / (1000 * 60 * 60);
      if (filters.datePosted === "24h" && hours > 24) return false;
      if (filters.datePosted === "7d" && hours > 24 * 7) return false;
      if (filters.datePosted === "30d" && hours > 24 * 30) return false;
    }

    return true;
  });

  // Sort
  const sort = filters.sort || "newest";
  filtered.sort((a, b) => {
    if (sort === "salary_high") {
      return (b.salary_max ?? b.salary_min ?? 0) - (a.salary_max ?? a.salary_min ?? 0);
    }
    if (sort === "popular") {
      return b.views_count + b.applications_count * 10 - (a.views_count + a.applications_count * 10);
    }
    if (sort === "relevant" && filters.q) {
      const q = filters.q.toLowerCase();
      const aTitle = a.title.toLowerCase().includes(q) ? 1 : 0;
      const bTitle = b.title.toLowerCase().includes(q) ? 1 : 0;
      if (aTitle !== bTitle) return bTitle - aTitle;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const items = filtered.slice((safePage - 1) * limit, safePage * limit);

  return {
    items,
    total,
    page: safePage,
    limit,
    totalPages,
  };
}

export async function getJobByIdOrSlug(idOrSlug: string, incrementViews = false): Promise<Job | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
    const { data } = await supabase
      .from("jobs")
      .select("*, company:companies(*), job_skills(skill_name)")
      .eq(isUuid ? "id" : "slug", idOrSlug)
      .single();

    if (!data) return null;
    if (incrementViews) {
      await supabase
        .from("jobs")
        .update({ views_count: (data.views_count ?? 0) + 1 })
        .eq("id", data.id);
    }
    return {
      ...(data as unknown as Job),
      skills: Array.isArray(data.job_skills)
        ? (data.job_skills as Array<{ skill_name: string }>).map((s) => s.skill_name)
        : [],
    };
  }

  const db = readLocalDb();
  const idx = db.jobs.findIndex((j) => j.id === idOrSlug || j.slug === idOrSlug);
  if (idx === -1) return null;
  if (incrementViews) {
    db.jobs[idx].views_count += 1;
    writeLocalDb(db);
  }
  const job = db.jobs[idx];
  const company = db.companies.find((c) => c.id === job.company_id);
  return { ...job, company };
}

export async function createJobRecord(
  recruiterId: string,
  payload: {
    title: string;
    category: string;
    description: string;
    responsibilities: string[];
    requirements: string[];
    benefits: string[];
    education_qualification: string;
    experience_level: Job["experience_level"];
    experience_min_years: number;
    experience_max_years?: number | null;
    employment_type: Job["employment_type"];
    work_mode: Job["work_mode"];
    location: string;
    salary_min?: number | null;
    salary_max?: number | null;
    salary_currency?: string;
    application_deadline?: string | null;
    skills: string[];
    company_id?: string;
    status?: JobStatus;
  }
): Promise<Job> {
  const now = new Date().toISOString();
  const slug = `${slugify(payload.title)}-${Math.random().toString(36).slice(2, 7)}`;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    let companyId = payload.company_id;
    if (!companyId) {
      const { data: rp } = await supabase
        .from("recruiter_profiles")
        .select("company_id")
        .eq("user_id", recruiterId)
        .single();
      companyId = rp?.company_id ?? undefined;
    }
    if (!companyId) {
      const { data: firstCompany } = await supabase.from("companies").select("id").limit(1).single();
      companyId = firstCompany?.id;
    }
    if (!companyId) throw new Error("Please set up your company profile before posting a job.");

    const { data: inserted, error } = await supabase
      .from("jobs")
      .insert({
        recruiter_id: recruiterId,
        company_id: companyId,
        title: payload.title,
        slug,
        category: payload.category,
        description: payload.description,
        responsibilities: payload.responsibilities,
        requirements: payload.requirements,
        benefits: payload.benefits,
        education_qualification: payload.education_qualification,
        experience_level: payload.experience_level,
        experience_min_years: payload.experience_min_years,
        experience_max_years: payload.experience_max_years ?? null,
        employment_type: payload.employment_type,
        work_mode: payload.work_mode,
        location: payload.location,
        salary_min: payload.salary_min ?? null,
        salary_max: payload.salary_max ?? null,
        salary_currency: payload.salary_currency || "USD",
        application_deadline: payload.application_deadline || null,
        status: payload.status || "active",
      })
      .select("*, company:companies(*)")
      .single();

    if (error || !inserted) throw new Error(error?.message || "Failed to create job");

    if (payload.skills.length > 0) {
      await supabase.from("job_skills").insert(
        payload.skills.map((skill) => ({
          job_id: inserted.id,
          skill_name: skill.trim(),
          is_required: true,
        }))
      );
    }

    return { ...(inserted as unknown as Job), skills: payload.skills };
  }

  const db = readLocalDb();
  let companyId = payload.company_id;
  if (!companyId) {
    const rp = db.recruiter_profiles.find((r) => r.user_id === recruiterId);
    companyId = rp?.company_id ?? db.companies[0]?.id;
  }
  if (!companyId) throw new Error("Please set up your company profile before posting a job.");

  const job: Job = {
    id: crypto.randomUUID(),
    recruiter_id: recruiterId,
    company_id: companyId,
    title: payload.title,
    slug,
    category: payload.category,
    description: payload.description,
    responsibilities: payload.responsibilities,
    requirements: payload.requirements,
    benefits: payload.benefits,
    education_qualification: payload.education_qualification,
    experience_level: payload.experience_level,
    experience_min_years: payload.experience_min_years,
    experience_max_years: payload.experience_max_years ?? null,
    employment_type: payload.employment_type,
    work_mode: payload.work_mode,
    location: payload.location,
    salary_min: payload.salary_min ?? null,
    salary_max: payload.salary_max ?? null,
    salary_currency: payload.salary_currency || "USD",
    application_deadline: payload.application_deadline || null,
    status: payload.status || "active",
    is_featured: false,
    is_trending: false,
    views_count: 0,
    applications_count: 0,
    created_at: now,
    updated_at: now,
    skills: payload.skills,
  };

  db.jobs.unshift(job);
  writeLocalDb(db);
  const company = db.companies.find((c) => c.id === companyId);
  return { ...job, company };
}

export async function updateJobRecord(
  jobId: string,
  actorId: string,
  isAdmin: boolean,
  updates: Partial<Job> & { skills?: string[] }
): Promise<Job | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const { data: existing } = await supabase.from("jobs").select("*").eq("id", jobId).single();
    if (!existing) return null;
    if (!isAdmin && existing.recruiter_id !== actorId) {
      throw new Error("FORBIDDEN");
    }

    const { skills, company: _c, ...jobFields } = updates;
    void _c;

    const { data: updated, error } = await supabase
      .from("jobs")
      .update(jobFields)
      .eq("id", jobId)
      .select("*, company:companies(*)")
      .single();

    if (error || !updated) throw new Error(error?.message || "Update failed");

    if (skills) {
      await supabase.from("job_skills").delete().eq("job_id", jobId);
      if (skills.length > 0) {
        await supabase.from("job_skills").insert(
          skills.map((skill) => ({ job_id: jobId, skill_name: skill.trim(), is_required: true }))
        );
      }
    }

    return { ...(updated as unknown as Job), skills: skills ?? [] };
  }

  const db = readLocalDb();
  const idx = db.jobs.findIndex((j) => j.id === jobId);
  if (idx === -1) return null;
  if (!isAdmin && db.jobs[idx].recruiter_id !== actorId) {
    throw new Error("FORBIDDEN");
  }
  const { company: _c, ...rest } = updates;
  void _c;
  db.jobs[idx] = {
    ...db.jobs[idx],
    ...rest,
    updated_at: new Date().toISOString(),
  };
  writeLocalDb(db);
  const company = db.companies.find((c) => c.id === db.jobs[idx].company_id);
  return { ...db.jobs[idx], company };
}

export async function deleteJobRecord(
  jobId: string,
  actorId: string,
  isAdmin: boolean
): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return false;
    const { data: existing } = await supabase.from("jobs").select("recruiter_id").eq("id", jobId).single();
    if (!existing) return false;
    if (!isAdmin && existing.recruiter_id !== actorId) throw new Error("FORBIDDEN");
    const { error } = await supabase.from("jobs").delete().eq("id", jobId);
    return !error;
  }

  const db = readLocalDb();
  const existing = db.jobs.find((j) => j.id === jobId);
  if (!existing) return false;
  if (!isAdmin && existing.recruiter_id !== actorId) throw new Error("FORBIDDEN");
  db.jobs = db.jobs.filter((j) => j.id !== jobId);
  db.applications = db.applications.filter((a) => a.job_id !== jobId);
  db.saved_jobs = db.saved_jobs.filter((s) => s.job_id !== jobId);
  writeLocalDb(db);
  return true;
}

export async function listCompanies(search?: string, industry?: string): Promise<Array<Company & { open_jobs_count: number }>> {
  let companies: Company[] = [];
  let jobs: Job[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const [{ data: cData }, { data: jData }] = await Promise.all([
        supabase.from("companies").select("*").order("is_verified", { ascending: false }).order("name"),
        supabase.from("jobs").select("id, company_id, status").eq("status", "active"),
      ]);
      companies = (cData ?? []) as Company[];
      jobs = (jData ?? []) as Job[];
    }
  } else {
    const db = readLocalDb();
    companies = db.companies;
    jobs = db.jobs.filter((j) => j.status === "active");
  }

  return companies
    .filter((c) => {
      if (search) {
        const q = search.toLowerCase();
        if (!`${c.name} ${c.industry} ${c.headquarters ?? ""}`.toLowerCase().includes(q)) {
          return false;
        }
      }
      if (industry && industry !== "All" && c.industry !== industry) {
        return false;
      }
      return true;
    })
    .map((c) => ({
      ...c,
      open_jobs_count: jobs.filter((j) => j.company_id === c.id && j.status === "active").length,
    }));
}

export async function getCompanyBySlug(slug: string): Promise<{ company: Company; jobs: Job[] } | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const { data: company } = await supabase
      .from("companies")
      .select("*")
      .eq("slug", slug)
      .single();
    if (!company) return null;
    const { data: jobs } = await supabase
      .from("jobs")
      .select("*, job_skills(skill_name)")
      .eq("company_id", company.id)
      .eq("status", "active")
      .order("created_at", { ascending: false });
    return {
      company: company as Company,
      jobs: (jobs ?? []).map((row: Record<string, unknown>) => ({
        ...(row as unknown as Job),
        company: company as Company,
        skills: Array.isArray(row.job_skills)
          ? (row.job_skills as Array<{ skill_name: string }>).map((s) => s.skill_name)
          : [],
      })),
    };
  }

  const db = readLocalDb();
  const company = db.companies.find((c) => c.slug === slug || c.id === slug);
  if (!company) return null;
  const jobs = db.jobs
    .filter((j) => j.company_id === company.id && j.status === "active")
    .map((j) => ({ ...j, company }));
  return { company, jobs };
}

export async function upsertCompanyForRecruiter(
  recruiterId: string,
  payload: Partial<Company> & { name: string; industry: string }
): Promise<Company> {
  const now = new Date().toISOString();
  const slug = slugify(payload.name);

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data: rp } = await supabase
      .from("recruiter_profiles")
      .select("company_id")
      .eq("user_id", recruiterId)
      .single();

    if (rp?.company_id) {
      const { data: updated, error } = await supabase
        .from("companies")
        .update({
          name: payload.name,
          tagline: payload.tagline ?? null,
          description: payload.description ?? null,
          industry: payload.industry,
          company_size: payload.company_size || "51-200",
          website: payload.website ?? null,
          headquarters: payload.headquarters ?? null,
          office_locations: payload.office_locations ?? [],
          founded_year: payload.founded_year ?? null,
          logo_url: payload.logo_url ?? undefined,
        })
        .eq("id", rp.company_id)
        .select("*")
        .single();
      if (error || !updated) throw new Error(error?.message || "Failed to update company");
      return updated as Company;
    }

    const { data: created, error } = await supabase
      .from("companies")
      .insert({
        name: payload.name,
        slug: `${slug}-${Math.random().toString(36).slice(2, 6)}`,
        tagline: payload.tagline ?? null,
        description: payload.description ?? null,
        industry: payload.industry,
        company_size: payload.company_size || "51-200",
        website: payload.website ?? null,
        headquarters: payload.headquarters ?? null,
        office_locations: payload.office_locations ?? [],
        founded_year: payload.founded_year ?? null,
        logo_url: payload.logo_url || "/logos/stripeflow.svg",
        created_by: recruiterId,
      })
      .select("*")
      .single();
    if (error || !created) throw new Error(error?.message || "Failed to create company");

    await supabase
      .from("recruiter_profiles")
      .upsert({ user_id: recruiterId, company_id: created.id });

    return created as Company;
  }

  const db = readLocalDb();
  let rp = db.recruiter_profiles.find((r) => r.user_id === recruiterId);
  if (!rp) {
    rp = {
      id: crypto.randomUUID(),
      user_id: recruiterId,
      company_id: null,
      title: "Recruiter",
      department: "Talent",
      is_primary_admin: true,
      created_at: now,
      updated_at: now,
    };
    db.recruiter_profiles.push(rp);
  }

  if (rp.company_id) {
    const idx = db.companies.findIndex((c) => c.id === rp!.company_id);
    if (idx !== -1) {
      db.companies[idx] = {
        ...db.companies[idx],
        ...payload,
        updated_at: now,
      };
      writeLocalDb(db);
      return db.companies[idx];
    }
  }

  const company: Company = {
    id: crypto.randomUUID(),
    name: payload.name,
    slug: `${slug}-${Math.random().toString(36).slice(2, 6)}`,
    logo_url: payload.logo_url || "/logos/stripeflow.svg",
    tagline: payload.tagline ?? null,
    description: payload.description ?? null,
    industry: payload.industry,
    company_size: payload.company_size || "51-200",
    website: payload.website ?? null,
    headquarters: payload.headquarters ?? null,
    office_locations: payload.office_locations ?? [],
    founded_year: payload.founded_year ?? null,
    is_verified: false,
    verified_at: null,
    created_by: recruiterId,
    created_at: now,
    updated_at: now,
  };
  db.companies.push(company);
  rp.company_id = company.id;
  rp.updated_at = now;
  writeLocalDb(db);
  return company;
}

export async function toggleSavedJob(userId: string, jobId: string): Promise<{ saved: boolean }> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data: existing } = await supabase
      .from("saved_jobs")
      .select("id")
      .eq("user_id", userId)
      .eq("job_id", jobId)
      .single();

    if (existing) {
      await supabase.from("saved_jobs").delete().eq("id", existing.id);
      return { saved: false };
    }
    await supabase.from("saved_jobs").insert({ user_id: userId, job_id: jobId });
    return { saved: true };
  }

  const db = readLocalDb();
  const idx = db.saved_jobs.findIndex((s) => s.user_id === userId && s.job_id === jobId);
  if (idx !== -1) {
    db.saved_jobs.splice(idx, 1);
    writeLocalDb(db);
    return { saved: false };
  }
  db.saved_jobs.push({
    id: crypto.randomUUID(),
    user_id: userId,
    job_id: jobId,
    created_at: new Date().toISOString(),
  });
  writeLocalDb(db);
  return { saved: true };
}

export async function listSavedJobs(userId: string): Promise<Job[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    const { data } = await supabase
      .from("saved_jobs")
      .select("job:jobs(*, company:companies(*), job_skills(skill_name))")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (!data) return [];
    return data
      .map((row: Record<string, unknown>) => row.job as Record<string, unknown> | null)
      .filter(Boolean)
      .map((job) => ({
        ...(job as unknown as Job),
        skills: Array.isArray(job?.job_skills)
          ? (job.job_skills as Array<{ skill_name: string }>).map((s) => s.skill_name)
          : [],
      }));
  }

  const db = readLocalDb();
  const companyMap = new Map(db.companies.map((c) => [c.id, c]));
  const jobMap = new Map(db.jobs.map((j) => [j.id, j]));
  return db.saved_jobs
    .filter((s) => s.user_id === userId)
    .map((s) => jobMap.get(s.job_id))
    .filter((j): j is Job => Boolean(j))
    .map((j) => ({ ...j, company: companyMap.get(j.company_id) }));
}
