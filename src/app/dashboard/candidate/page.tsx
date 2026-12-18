"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  User,
  Video,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { JobCard } from "@/components/jobs/JobCard";
import { timeAgo } from "@/lib/matching";
import type {
  ApplicationRecord,
  EducationItem,
  ExperienceItem,
  InterviewRecord,
  Job,
  JobRecommendation,
  ResumeRecord,
} from "@/types/database";

const STATUS_BADGES: Record<string, string> = {
  Applied: "bg-slate-100 text-slate-700",
  "Application viewed": "bg-sky-50 text-sky-700",
  Shortlisted: "bg-indigo-50 text-indigo-700",
  "Interview scheduled": "bg-purple-50 text-purple-700",
  Rejected: "bg-rose-50 text-rose-700",
  Hired: "bg-emerald-50 text-emerald-700",
};

export default function CandidateDashboardPage() {
  const { user, loading: authLoading, refreshSession } = useAuth();
  const [tab, setTab] = useState<
    "overview" | "applications" | "saved" | "recommended" | "resumes" | "profile"
  >("overview");

  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [recommendations, setRecommendations] = useState<JobRecommendation[]>([]);
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [completion, setCompletion] = useState(0);
  const [loadingData, setLoadingData] = useState(true);

  // Profile Editor State
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [preferredLocations, setPreferredLocations] = useState("");
  const [currentTitle, setCurrentTitle] = useState("");
  const [experienceYears, setExperienceYears] = useState("0");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [interestsText, setInterestsText] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [education, setEducation] = useState<EducationItem[]>([]);
  const [experience, setExperience] = useState<ExperienceItem[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    try {
      const [profRes, appRes, savedRes, recRes, intRes] = await Promise.all([
        fetch("/api/candidate/profile", { cache: "no-store" }),
        fetch("/api/applications", { cache: "no-store" }),
        fetch("/api/saved-jobs", { cache: "no-store" }),
        fetch("/api/recommendations?limit=6", { cache: "no-store" }),
        fetch("/api/interviews", { cache: "no-store" }),
      ]);

      if (profRes.ok) {
        const pd = await profRes.json();
        if (pd.user) {
          setFullName(pd.user.full_name || "");
          setHeadline(pd.user.headline || "");
          setPhone(pd.user.phone || "");
          setAvatarUrl(pd.user.avatar_url || null);
        }
        if (pd.profile) {
          setBio(pd.profile.bio || "");
          setLocation(pd.profile.location || "");
          setPreferredLocations((pd.profile.preferred_locations ?? []).join(", "));
          setCurrentTitle(pd.profile.current_title || "");
          setExperienceYears(String(pd.profile.experience_years ?? 0));
          setSalaryMin(pd.profile.expected_salary_min ? String(pd.profile.expected_salary_min) : "");
          setSalaryMax(pd.profile.expected_salary_max ? String(pd.profile.expected_salary_max) : "");
          setSkillsText((pd.profile.skills ?? []).join(", "));
          setInterestsText((pd.profile.career_interests ?? []).join(", "));
          setPortfolioUrl(pd.profile.portfolio_url || "");
          setLinkedinUrl(pd.profile.linkedin_url || "");
          setGithubUrl(pd.profile.github_url || "");
          setEducation(pd.profile.education ?? []);
          setExperience(pd.profile.experience ?? []);
          setCompletion(pd.profile.profile_completion ?? 0);
        }
        setResumes(pd.resumes ?? []);
      }

      if (appRes.ok) {
        const ad = await appRes.json();
        setApplications(ad.applications ?? []);
      }
      if (savedRes.ok) {
        const sd = await savedRes.json();
        setSavedJobs(sd.jobs ?? []);
      }
      if (recRes.ok) {
        const rd = await recRes.json();
        setRecommendations(rd.recommendations ?? []);
      }
      if (intRes.ok) {
        const id = await intRes.json();
        setInterviews(id.interviews ?? []);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadDashboard();
    } else if (!authLoading) {
      setLoadingData(false);
    }
  }, [user, authLoading, loadDashboard]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/candidate/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          headline: headline || null,
          phone: phone || null,
          avatar_url: avatarUrl,
          bio: bio || null,
          location: location || null,
          preferred_locations: preferredLocations
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          current_title: currentTitle || null,
          experience_years: Number(experienceYears) || 0,
          expected_salary_min: salaryMin ? Number(salaryMin) : null,
          expected_salary_max: salaryMax ? Number(salaryMax) : null,
          skills: skillsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          career_interests: interestsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          portfolio_url: portfolioUrl || null,
          linkedin_url: linkedinUrl || null,
          github_url: githubUrl || null,
          education,
          experience,
          open_to_work: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg(data.error || "Failed to update profile");
        return;
      }
      setCompletion(data.profile.profile_completion);
      setProfileMsg("Profile saved! Your Smart Job Recommendations have been refreshed.");
      await refreshSession();
      const recRes = await fetch("/api/recommendations?limit=6", { cache: "no-store" });
      if (recRes.ok) {
        const rd = await recRes.json();
        setRecommendations(rd.recommendations ?? []);
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    bucket: "resumes" | "avatars"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", bucket);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Upload failed");
        return;
      }
      if (bucket === "avatars") {
        setAvatarUrl(data.file_url);
      } else {
        await loadDashboard();
        await refreshSession();
      }
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteResume = async (id: string) => {
    const res = await fetch(`/api/resumes/${id}`, { method: "DELETE" });
    if (res.ok) {
      setResumes((prev) => prev.filter((r) => r.id !== id));
      await refreshSession();
    }
  };

  if (authLoading || loadingData) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Job Seeker Dashboard</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in to manage your profile, resumes, applications, and smart job matches.
        </p>
        <Link
          href="/login?next=/dashboard/candidate"
          className="mt-5 inline-block rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Profile Completion */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-indigo-600 text-xl font-bold text-white">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt={user.full_name} className="h-full w-full object-cover" />
              ) : (
                user.full_name.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Welcome back, {user.full_name}
              </h1>
              <p className="text-sm text-slate-600">
                {headline || currentTitle || "Job Seeker on TalentBridge"}
              </p>
            </div>
          </div>

          <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 lg:w-80">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-700">Profile Completion</span>
              <span className="text-blue-700">{completion}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Complete skills, education &amp; PDF resume for stronger estimated matches.
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {[
            { id: "overview", label: "Overview", icon: Briefcase },
            { id: "applications", label: `My Applications (${applications.length})`, icon: CheckCircle2 },
            { id: "recommended", label: `Recommended (${recommendations.length})`, icon: Sparkles },
            { id: "saved", label: `Saved Jobs (${savedJobs.length})`, icon: Bookmark },
            { id: "resumes", label: `Resumes (${resumes.length})`, icon: FileText },
            { id: "profile", label: "Profile Settings", icon: User },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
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

      {/* OVERVIEW TAB */}
      {tab === "overview" && (
        <div className="mt-6 space-y-6">
          {/* Quick KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Applications Submitted</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{applications.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Shortlisted / Interviews</p>
              <p className="mt-1 text-3xl font-bold text-indigo-600">
                {
                  applications.filter((a) =>
                    ["Shortlisted", "Interview scheduled", "Hired"].includes(a.status)
                  ).length
                }
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Saved Opportunities</p>
              <p className="mt-1 text-3xl font-bold text-blue-600">{savedJobs.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Upcoming Interviews</p>
              <p className="mt-1 text-3xl font-bold text-emerald-600">{interviews.length}</p>
            </div>
          </div>

          {/* Upcoming Interviews */}
          {interviews.length > 0 && (
            <div className="rounded-2xl border border-purple-200 bg-white p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Calendar className="h-5 w-5 text-purple-600" />
                Scheduled Interviews
              </h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {interviews.map((iv) => (
                  <div
                    key={iv.id}
                    className="rounded-xl border border-purple-100 bg-purple-50/50 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-800">
                        {iv.interview_type} · {iv.duration_minutes} min
                      </span>
                      <span className="text-xs font-medium text-slate-600">
                        {new Date(iv.scheduled_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-slate-900">
                      {iv.job?.title || "Interview Session"}
                    </p>
                    <p className="text-xs text-slate-600">{iv.job?.company?.name}</p>
                    {iv.notes && <p className="mt-2 text-xs text-slate-600">{iv.notes}</p>}
                    {iv.meeting_link && (
                      <a
                        href={iv.meeting_link}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700"
                      >
                        <Video className="h-3.5 w-3.5" /> Join Video Room
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Smart Recommendations */}
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Smart Recommended Jobs for You
                </h2>
                <p className="text-xs text-slate-500">
                  Ranked by estimated match across your skills, experience, location, and expected
                  salary.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab("recommended")}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View all matches
              </button>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recommendations.slice(0, 3).map((rec) => (
                <JobCard
                  key={rec.job.id}
                  job={rec.job}
                  estimatedMatchPercent={rec.estimatedMatchPercent}
                  matchReasons={rec.matchReasons}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* APPLICATIONS TAB */}
      {tab === "applications" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">My Job Applications</h2>
          {applications.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-500">You haven&apos;t applied to any jobs yet.</p>
              <Link
                href="/jobs"
                className="mt-3 inline-block rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Find Jobs
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <Link
                      href={`/jobs/${app.job_id}`}
                      className="text-base font-bold text-slate-900 hover:text-blue-700"
                    >
                      {app.job?.title || "Job Role"}
                    </Link>
                    <p className="text-xs text-slate-600">
                      {app.job?.company?.name} · {app.job?.location} · Applied{" "}
                      {timeAgo(app.applied_at)}
                    </p>
                    {app.resume_name && (
                      <p className="mt-1 text-xs text-slate-500">Resume: {app.resume_name}</p>
                    )}
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ${
                      STATUS_BADGES[app.status] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {app.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* RECOMMENDED TAB */}
      {tab === "recommended" && (
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {recommendations.map((rec) => (
            <JobCard
              key={rec.job.id}
              job={rec.job}
              estimatedMatchPercent={rec.estimatedMatchPercent}
              matchReasons={rec.matchReasons}
            />
          ))}
        </div>
      )}

      {/* SAVED JOBS TAB */}
      {tab === "saved" && (
        <div className="mt-6">
          {savedJobs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No saved jobs yet. Click the bookmark icon on any job card to save it for later.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {savedJobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* RESUMES TAB */}
      {tab === "resumes" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Resume Management</h2>
              <p className="text-xs text-slate-500">
                Upload PDF resumes (max 5 MB). Private resumes are strictly restricted to you and
                recruiters you apply to.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700">
              {uploadingFile ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Upload PDF Resume
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => handleFileUpload(e, "resumes")}
                className="hidden"
              />
            </label>
          </div>

          <div className="mt-5 space-y-3">
            {resumes.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No resumes uploaded yet.
              </p>
            ) : (
              resumes.map((res) => (
                <div
                  key={res.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{res.file_name}</p>
                      <p className="text-xs text-slate-500">
                        {Math.round(res.file_size / 1024)} KB · Uploaded {timeAgo(res.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {res.file_url && (
                      <a
                        href={res.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        View <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteResume(res.id)}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                      aria-label="Delete resume"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* PROFILE SETTINGS TAB */}
      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="mt-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Professional Profile</h2>
              <p className="text-xs text-slate-500">
                Keep your experience, education, skills, and salary preferences up to date.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <Upload className="h-3.5 w-3.5" />
              Upload Profile Photo
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(e, "avatars")}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Current Job Title</label>
              <input
                type="text"
                value={currentTitle}
                onChange={(e) => setCurrentTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Headline</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Preferred Locations (comma-separated)
              </label>
              <input
                type="text"
                value={preferredLocations}
                onChange={(e) => setPreferredLocations(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Years of Experience
              </label>
              <input
                type="number"
                min={0}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Expected Salary Min (USD/yr)
              </label>
              <input
                type="number"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Expected Salary Max (USD/yr)
              </label>
              <input
                type="number"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Technical &amp; Professional Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="TypeScript, React, Next.js, PostgreSQL, AWS"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Career Interests (comma-separated)
              </label>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="Software Engineering, FinTech, AI & Machine Learning"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Summary / Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Work Experience Section */}
          <div className="border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Work Experience</h3>
              <button
                type="button"
                onClick={() =>
                  setExperience((prev) => [
                    ...prev,
                    {
                      id: `exp-${Date.now()}`,
                      company: "",
                      title: "",
                      location: "",
                      startDate: "2023-01",
                      endDate: "",
                      current: true,
                      description: "",
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Experience
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {experience.map((exp, idx) => (
                <div key={exp.id} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Job Title"
                    value={exp.title}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, title: e.target.value };
                      setExperience(next);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, company: e.target.value };
                      setExperience(next);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Start (YYYY-MM)"
                    value={exp.startDate}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, startDate: e.target.value };
                      setExperience(next);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="End (or Present)"
                      value={exp.endDate}
                      onChange={(e) => {
                        const next = [...experience];
                        next[idx] = { ...exp, endDate: e.target.value };
                        setExperience(next);
                      }}
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setExperience((prev) => prev.filter((item) => item.id !== exp.id))}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Education Section */}
          <div className="border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Education</h3>
              <button
                type="button"
                onClick={() =>
                  setEducation((prev) => [
                    ...prev,
                    {
                      id: `edu-${Date.now()}`,
                      institution: "",
                      degree: "Bachelor of Science",
                      field: "Computer Science",
                      startYear: "2018",
                      endYear: "2022",
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Education
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {education.map((edu, idx) => (
                <div key={edu.id} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Institution"
                    value={edu.institution}
                    onChange={(e) => {
                      const next = [...education];
                      next[idx] = { ...edu, institution: e.target.value };
                      setEducation(next);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Degree"
                    value={edu.degree}
                    onChange={(e) => {
                      const next = [...education];
                      next[idx] = { ...edu, degree: e.target.value };
                      setEducation(next);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Field of Study"
                      value={edu.field}
                      onChange={(e) => {
                        const next = [...education];
                        next[idx] = { ...edu, field: e.target.value };
                        setEducation(next);
                      }}
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setEducation((prev) => prev.filter((item) => item.id !== edu.id))}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Portfolio URL</label>
              <input
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">LinkedIn URL</label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">GitHub URL</label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {profileMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
              {profileMsg}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              {savingProfile ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Profile Changes
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
