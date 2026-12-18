"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Loader2,
  MessageSquare,
  PlusCircle,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { formatSalaryRange, timeAgo } from "@/lib/matching";
import type {
  ApplicationRecord,
  ApplicationStatus,
  Job,
} from "@/types/database";

export default function RecruiterDashboardPage() {
  const { user, company, loading: authLoading, refreshSession } = useAuth();
  const [tab, setTab] = useState<"applicants" | "jobs" | "post_job" | "company">("applicants");

  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Applicant filters
  const [appSearch, setAppSearch] = useState("");
  const [appJobFilter, setAppJobFilter] = useState("");
  const [appStatusFilter, setAppStatusFilter] = useState("All");

  // Interview Modal
  const [interviewTarget, setInterviewTarget] = useState<ApplicationRecord | null>(null);
  const [ivDate, setIvDate] = useState("");
  const [ivDuration, setIvDuration] = useState("45");
  const [ivType, setIvType] = useState<"Video" | "Phone" | "On-site" | "Technical">("Technical");
  const [ivLink, setIvLink] = useState("");
  const [ivNotes, setIvNotes] = useState("");
  const [ivBusy, setIvBusy] = useState(false);

  // Message Candidate Modal
  const [msgTarget, setMsgTarget] = useState<ApplicationRecord | null>(null);
  const [msgBody, setMsgBody] = useState("");
  const [msgSent, setMsgSent] = useState(false);

  // Post / Edit Job Form State
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobCategory, setJobCategory] = useState("Software Engineering");
  const [jobType, setJobType] = useState<Job["employment_type"]>("Full-time");
  const [jobWorkMode, setJobWorkMode] = useState<Job["work_mode"]>("Hybrid");
  const [jobExpLevel, setJobExpLevel] = useState<Job["experience_level"]>("Senior");
  const [jobExpMin, setJobExpMin] = useState("3");
  const [jobLocation, setJobLocation] = useState("San Francisco, CA");
  const [jobSalaryMin, setJobSalaryMin] = useState("130000");
  const [jobSalaryMax, setJobSalaryMax] = useState("175000");
  const [jobEducation, setJobEducation] = useState("Bachelor's Degree");
  const [jobDeadline, setJobDeadline] = useState("");
  const [jobSkills, setJobSkills] = useState("TypeScript, React, Next.js, Node.js");
  const [jobDesc, setJobDesc] = useState("");
  const [jobResp, setJobResp] = useState(
    "Architect scalable web features\nCollaborate across product & design\nMentor junior engineers"
  );
  const [jobReq, setJobReq] = useState(
    "3+ years of production TypeScript & React experience\nStrong SQL & API design skills"
  );
  const [jobBenefits, setJobBenefits] = useState(
    "Comprehensive health coverage\nAnnual learning stipend\nFlexible PTO"
  );
  const [jobSaving, setJobSaving] = useState(false);
  const [jobFeedback, setJobFeedback] = useState<string | null>(null);

  // Company Form State
  const [compName, setCompName] = useState("");
  const [compTagline, setCompTagline] = useState("");
  const [compDesc, setCompDesc] = useState("");
  const [compIndustry, setCompIndustry] = useState("Software & Cloud");
  const [compSize, setCompSize] = useState("51-200");
  const [compWebsite, setCompWebsite] = useState("");
  const [compHq, setCompHq] = useState("");
  const [compLocations, setCompLocations] = useState("");
  const [compLogo, setCompLogo] = useState<string | null>(null);
  const [compSaving, setCompSaving] = useState(false);
  const [compMsg, setCompMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        fetch(`/api/jobs?recruiterId=${user.id}&includeAll=true&limit=50`, { cache: "no-store" }),
        fetch("/api/applications", { cache: "no-store" }),
      ]);
      if (jobsRes.ok) {
        const jd = await jobsRes.json();
        setJobs(jd.items ?? []);
      }
      if (appsRes.ok) {
        const ad = await appsRes.json();
        setApplications(ad.applications ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user && (user.role === "recruiter" || user.role === "admin")) {
      loadData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, loadData]);

  useEffect(() => {
    if (company) {
      setCompName(company.name);
      setCompTagline(company.tagline || "");
      setCompDesc(company.description || "");
      setCompIndustry(company.industry);
      setCompSize(company.company_size);
      setCompWebsite(company.website || "");
      setCompHq(company.headquarters || "");
      setCompLocations((company.office_locations ?? []).join(", "));
      setCompLogo(company.logo_url);
    }
  }, [company]);

  const handleStatusChange = async (appId: string, status: ApplicationStatus) => {
    const res = await fetch(`/api/applications/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status } : a))
      );
    }
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewTarget || !ivDate) return;
    setIvBusy(true);
    try {
      const res = await fetch("/api/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          application_id: interviewTarget.id,
          scheduled_at: new Date(ivDate).toISOString(),
          duration_minutes: Number(ivDuration),
          interview_type: ivType,
          meeting_link: ivLink || null,
          notes: ivNotes || null,
        }),
      });
      if (res.ok) {
        setApplications((prev) =>
          prev.map((a) =>
            a.id === interviewTarget.id ? { ...a, status: "Interview scheduled" } : a
          )
        );
        setInterviewTarget(null);
        setIvNotes("");
      }
    } finally {
      setIvBusy(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgTarget) return;
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient_id: msgTarget.candidate_id,
        subject: `Regarding your application for ${msgTarget.job?.title || "our role"}`,
        body: msgBody,
        related_job_id: msgTarget.job_id,
      }),
    });
    if (res.ok) {
      setMsgSent(true);
      setMsgBody("");
    }
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setJobFeedback(null);
    setJobSaving(true);
    try {
      const payload = {
        title: jobTitle,
        category: jobCategory,
        employment_type: jobType,
        work_mode: jobWorkMode,
        experience_level: jobExpLevel,
        experience_min_years: Number(jobExpMin) || 0,
        location: jobLocation,
        salary_min: jobSalaryMin ? Number(jobSalaryMin) : null,
        salary_max: jobSalaryMax ? Number(jobSalaryMax) : null,
        education_qualification: jobEducation,
        application_deadline: jobDeadline || null,
        skills: jobSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        description: jobDesc,
        responsibilities: jobResp
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        requirements: jobReq
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        benefits: jobBenefits
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      };

      const url = editingJobId ? `/api/jobs/${editingJobId}` : "/api/jobs";
      const method = editingJobId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setJobFeedback(data.error || "Failed to save job");
        return;
      }

      setEditingJobId(null);
      setJobTitle("");
      setJobDesc("");
      setJobFeedback(editingJobId ? "Job updated!" : "New job vacancy published!");
      await loadData();
      setTab("jobs");
    } finally {
      setJobSaving(false);
    }
  };

  const startEditJob = (job: Job) => {
    setEditingJobId(job.id);
    setJobTitle(job.title);
    setJobCategory(job.category);
    setJobType(job.employment_type);
    setJobWorkMode(job.work_mode);
    setJobExpLevel(job.experience_level);
    setJobExpMin(String(job.experience_min_years));
    setJobLocation(job.location);
    setJobSalaryMin(job.salary_min ? String(job.salary_min) : "");
    setJobSalaryMax(job.salary_max ? String(job.salary_max) : "");
    setJobEducation(job.education_qualification);
    setJobDeadline(job.application_deadline || "");
    setJobSkills((job.skills ?? []).join(", "));
    setJobDesc(job.description);
    setJobResp(job.responsibilities.join("\n"));
    setJobReq(job.requirements.join("\n"));
    setJobBenefits(job.benefits.join("\n"));
    setTab("post_job");
  };

  const handleToggleJobStatus = async (job: Job) => {
    const nextStatus = job.status === "active" ? "paused" : "active";
    const res = await fetch(`/api/jobs/${job.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j))
      );
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    const res = await fetch(`/api/jobs/${jobId}`, { method: "DELETE" });
    if (res.ok) {
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "company-logos");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setCompLogo(data.file_url);
    }
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompMsg(null);
    setCompSaving(true);
    try {
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: compName,
          tagline: compTagline || null,
          description: compDesc || null,
          industry: compIndustry,
          company_size: compSize,
          website: compWebsite || null,
          headquarters: compHq || null,
          office_locations: compLocations
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          logo_url: compLogo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCompMsg(data.error || "Failed to save company");
        return;
      }
      await refreshSession();
      setCompMsg("Company profile saved!");
    } finally {
      setCompSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user || (user.role !== "recruiter" && user.role !== "admin")) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Recruiter Console</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in with a Recruiter account to publish job vacancies, review applicants, and
          schedule interviews.
        </p>
        <Link
          href="/login?next=/dashboard/recruiter"
          className="mt-5 inline-block rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white"
        >
          Sign In as Recruiter
        </Link>
      </div>
    );
  }

  const filteredApps = applications.filter((a) => {
    if (appJobFilter && a.job_id !== appJobFilter) return false;
    if (appStatusFilter !== "All" && a.status !== appStatusFilter) return false;
    if (appSearch.trim()) {
      const q = appSearch.toLowerCase();
      const hay = `${a.candidate?.full_name ?? ""} ${a.candidate?.email ?? ""} ${
        a.job?.title ?? ""
      } ${a.candidate_profile?.skills.join(" ") ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const activeVacancies = jobs.filter((j) => j.status === "active").length;
  const shortlistedCount = applications.filter((a) =>
    ["Shortlisted", "Interview scheduled", "Hired"].includes(a.status)
  ).length;
  const pendingCount = applications.filter((a) =>
    ["Applied", "Application viewed"].includes(a.status)
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Recruiter Dashboard
            </span>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {company?.name || "Employer Hiring Console"}
            </h1>
            <p className="text-sm text-slate-600">
              Manage job vacancies, filter applicants, download resumes, and schedule interviews.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingJobId(null);
              setTab("post_job");
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <PlusCircle className="h-4 w-4" />
            Post New Job
          </button>
        </div>

        {/* Overview KPIs */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs text-slate-500">Total Job Posts</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{jobs.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs text-slate-500">Active Vacancies</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{activeVacancies}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs text-slate-500">Total Applicants</p>
            <p className="mt-1 text-2xl font-bold text-blue-600">{applications.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs text-slate-500">Shortlisted / Loop</p>
            <p className="mt-1 text-2xl font-bold text-indigo-600">{shortlistedCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs text-slate-500">Pending Review</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{pendingCount}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {[
            { id: "applicants", label: `Applicants (${applications.length})`, icon: Users },
            { id: "jobs", label: `Manage Jobs (${jobs.length})`, icon: Briefcase },
            {
              id: "post_job",
              label: editingJobId ? "Edit Job" : "Post New Job",
              icon: PlusCircle,
            },
            { id: "company", label: "Edit Company Profile", icon: Building2 },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  tab === t.id
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB: APPLICANTS TABLE */}
      {tab === "applicants" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="Search candidates by name, email, or skill..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={appJobFilter}
                onChange={(e) => setAppJobFilter(e.target.value)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium"
              >
                <option value="">All Job Posts</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
              <select
                value={appStatusFilter}
                onChange={(e) => setAppStatusFilter(e.target.value)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium"
              >
                <option value="All">All Statuses</option>
                <option value="Applied">Applied</option>
                <option value="Application viewed">Application viewed</option>
                <option value="Shortlisted">Shortlisted</option>
                <option value="Interview scheduled">Interview scheduled</option>
                <option value="Rejected">Rejected</option>
                <option value="Hired">Hired</option>
              </select>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            {filteredApps.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No applicants match the current filters.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <th className="py-3 pr-4">Candidate</th>
                    <th className="py-3 pr-4">Applied Role</th>
                    <th className="py-3 pr-4">Resume</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredApps.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/70">
                      <td className="py-4 pr-4">
                        <p className="font-bold text-slate-900">{app.candidate?.full_name}</p>
                        <p className="text-xs text-slate-500">{app.candidate?.email}</p>
                        {app.candidate_profile?.skills && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {app.candidate_profile.skills.slice(0, 3).map((sk) => (
                              <span
                                key={sk}
                                className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-4 pr-4">
                        <p className="font-semibold text-slate-800">{app.job?.title}</p>
                        <p className="text-xs text-slate-400">Applied {timeAgo(app.applied_at)}</p>
                      </td>
                      <td className="py-4 pr-4">
                        {app.resume_url ? (
                          <a
                            href={app.resume_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            PDF
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">None</span>
                        )}
                      </td>
                      <td className="py-4 pr-4">
                        <select
                          value={app.status}
                          onChange={(e) =>
                            handleStatusChange(app.id, e.target.value as ApplicationStatus)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          <option value="Applied">Applied</option>
                          <option value="Application viewed">Application viewed</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Interview scheduled">Interview scheduled</option>
                          <option value="Rejected">Rejected</option>
                          <option value="Hired">Hired</option>
                        </select>
                      </td>
                      <td className="py-4 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStatusChange(app.id, "Shortlisted")}
                            className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            Shortlist
                          </button>
                          <button
                            type="button"
                            onClick={() => setInterviewTarget(app)}
                            className="inline-flex items-center gap-1 rounded-lg bg-purple-50 px-2.5 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100"
                          >
                            <Calendar className="h-3 w-3" /> Interview
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMsgSent(false);
                              setMsgTarget(app);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <MessageSquare className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(app.id, "Rejected")}
                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB: MANAGE JOBS */}
      {tab === "jobs" && (
        <div className="mt-6 space-y-4">
          {jobs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              You haven&apos;t posted any job vacancies yet.
            </div>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/jobs/${job.id}`}
                      className="text-lg font-bold text-slate-900 hover:text-blue-700"
                    >
                      {job.title}
                    </Link>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        job.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {job.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {job.location} ({job.work_mode}) ·{" "}
                    {formatSalaryRange(job.salary_min, job.salary_max, job.salary_currency)} ·{" "}
                    {job.applications_count} applicants · {job.views_count} views
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleJobStatus(job)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {job.status === "active" ? "Pause" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditJob(job)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteJob(job.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: POST / EDIT JOB */}
      {tab === "post_job" && (
        <form
          onSubmit={handleSaveJob}
          className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h2 className="text-xl font-bold text-slate-900">
            {editingJobId ? "Edit Job Listing" : "Publish a New Job Vacancy"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Job Title</label>
              <input
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Senior Backend Platform Engineer"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={jobCategory}
                onChange={(e) => setJobCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              >
                <option>Software Engineering</option>
                <option>AI &amp; Machine Learning</option>
                <option>Design &amp; UX</option>
                <option>Product Management</option>
                <option>Cybersecurity</option>
                <option>Data Science &amp; Analytics</option>
                <option>DevOps &amp; Cloud</option>
                <option>Marketing &amp; Growth</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Employment Type</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value as Job["employment_type"])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
                <option value="Freelance">Freelance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Work Mode</label>
              <select
                value={jobWorkMode}
                onChange={(e) => setJobWorkMode(e.target.value as Job["work_mode"])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="Work from office">Work from office</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Experience Level</label>
              <select
                value={jobExpLevel}
                onChange={(e) => setJobExpLevel(e.target.value as Job["experience_level"])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="Entry">Entry</option>
                <option value="Mid">Mid</option>
                <option value="Senior">Senior</option>
                <option value="Lead">Lead</option>
                <option value="Executive">Executive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Location</label>
              <input
                type="text"
                required
                value={jobLocation}
                onChange={(e) => setJobLocation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Min Years Experience</label>
              <input
                type="number"
                min={0}
                value={jobExpMin}
                onChange={(e) => setJobExpMin(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Salary Min (USD)</label>
              <input
                type="number"
                value={jobSalaryMin}
                onChange={(e) => setJobSalaryMin(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Salary Max (USD)</label>
              <input
                type="number"
                value={jobSalaryMax}
                onChange={(e) => setJobSalaryMax(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Education Qualification</label>
              <input
                type="text"
                value={jobEducation}
                onChange={(e) => setJobEducation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Application Deadline</label>
              <input
                type="date"
                value={jobDeadline}
                onChange={(e) => setJobDeadline(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Required Skills (comma-separated)
              </label>
              <input
                type="text"
                required
                value={jobSkills}
                onChange={(e) => setJobSkills(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Job Description</label>
              <textarea
                rows={4}
                required
                minLength={30}
                value={jobDesc}
                onChange={(e) => setJobDesc(e.target.value)}
                placeholder="Describe the role, team mission, and impact..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Responsibilities (one per line)
              </label>
              <textarea
                rows={4}
                required
                value={jobResp}
                onChange={(e) => setJobResp(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Requirements (one per line)
              </label>
              <textarea
                rows={4}
                value={jobReq}
                onChange={(e) => setJobReq(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Benefits &amp; Perks (one per line)
              </label>
              <textarea
                rows={3}
                value={jobBenefits}
                onChange={(e) => setJobBenefits(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {jobFeedback && (
            <p className="text-sm font-medium text-blue-700">{jobFeedback}</p>
          )}

          <div className="flex justify-end gap-3">
            {editingJobId && (
              <button
                type="button"
                onClick={() => {
                  setEditingJobId(null);
                  setTab("jobs");
                }}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={jobSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              {jobSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingJobId ? "Update Job Vacancy" : "Publish Job Vacancy"}
            </button>
          </div>
        </form>
      )}

      {/* TAB: COMPANY PROFILE */}
      {tab === "company" && (
        <form
          onSubmit={handleSaveCompany}
          className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {compLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={compLogo} alt={compName} className="h-full w-full object-cover" />
                ) : (
                  <Building2 className="h-7 w-7 text-blue-600" />
                )}
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Company Profile</h2>
                <p className="text-xs text-slate-500">
                  Displayed on your public company page and every job card.
                </p>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <Upload className="h-3.5 w-3.5" />
              Upload Company Logo
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Company Name</label>
              <input
                type="text"
                required
                value={compName}
                onChange={(e) => setCompName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Industry</label>
              <input
                type="text"
                required
                value={compIndustry}
                onChange={(e) => setCompIndustry(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Tagline</label>
              <input
                type="text"
                value={compTagline}
                onChange={(e) => setCompTagline(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Company Size</label>
              <select
                value={compSize}
                onChange={(e) => setCompSize(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              >
                <option>1-10</option>
                <option>11-50</option>
                <option>51-200</option>
                <option>201-500</option>
                <option>501-1000</option>
                <option>1001-5000</option>
                <option>5000+</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Website</label>
              <input
                type="url"
                value={compWebsite}
                onChange={(e) => setCompWebsite(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Headquarters</label>
              <input
                type="text"
                value={compHq}
                onChange={(e) => setCompHq(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Office Locations (comma-separated)
              </label>
              <input
                type="text"
                value={compLocations}
                onChange={(e) => setCompLocations(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">About Company</label>
              <textarea
                rows={4}
                value={compDesc}
                onChange={(e) => setCompDesc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {compMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              {compMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={compSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {compSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Company Profile
          </button>
        </form>
      )}

      {/* Schedule Interview Modal */}
      {interviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setInterviewTarget(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-lg font-bold text-slate-900">
              Schedule Interview: {interviewTarget.candidate?.full_name}
            </h3>
            <p className="text-xs text-slate-500">{interviewTarget.job?.title}</p>

            <form onSubmit={handleScheduleInterview} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={ivDate}
                  onChange={(e) => setIvDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Type</label>
                  <select
                    value={ivType}
                    onChange={(e) =>
                      setIvType(e.target.value as "Video" | "Phone" | "On-site" | "Technical")
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Technical">Technical</option>
                    <option value="Video">Video</option>
                    <option value="Phone">Phone</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    value={ivDuration}
                    onChange={(e) => setIvDuration(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Meeting Link (optional)
                </label>
                <input
                  type="url"
                  value={ivLink}
                  onChange={(e) => setIvLink(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Notes</label>
                <textarea
                  rows={2}
                  value={ivNotes}
                  onChange={(e) => setIvNotes(e.target.value)}
                  placeholder="Interviewer details, topics..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={ivBusy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 py-2.5 text-sm font-semibold text-white hover:bg-purple-700"
              >
                {ivBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clock className="h-4 w-4" />}
                Confirm &amp; Notify Candidate
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Message Candidate Modal */}
      {msgTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setMsgTarget(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-lg font-bold text-slate-900">
              Message {msgTarget.candidate?.full_name}
            </h3>
            {msgSent ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                Message delivered to candidate!
              </div>
            ) : (
              <form onSubmit={handleSendMessage} className="mt-4 space-y-3">
                <textarea
                  rows={4}
                  required
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Write a message to this applicant..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
