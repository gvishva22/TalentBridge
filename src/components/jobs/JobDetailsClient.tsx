"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Flag,
  GraduationCap,
  MapPin,
  Share2,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { formatSalaryRange, timeAgo } from "@/lib/matching";
import type { Job } from "@/types/database";
import { ApplicationModal } from "./ApplicationModal";
import { JobCard } from "./JobCard";

interface JobDetailsClientProps {
  job: Job;
  similarJobs: Job[];
}

export function JobDetailsClient({ job, similarJobs }: JobDetailsClientProps) {
  const router = useRouter();
  const { savedJobIds, toggleSaveJob } = useAuth();
  const [applyOpen, setApplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Misleading job description");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const isSaved = savedJobIds.includes(job.id);

  const handleSave = async () => {
    const res = await toggleSaveJob(job.id);
    if (res.requiresAuth) {
      router.push(`/login?next=/jobs/${job.id}`);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        job_id: job.id,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    if (res.ok) {
      setReportSubmitted(true);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Job Search
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-12">
        {/* Main Job Content */}
        <div className="space-y-6 lg:col-span-8">
          {/* Header Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
              <div className="flex items-start gap-4">
                <Link
                  href={`/companies/${job.company?.slug || job.company_id}`}
                  className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
                >
                  {job.company?.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={job.company.logo_url}
                      alt={job.company.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Building2 className="h-7 w-7 text-blue-600" />
                  )}
                </Link>
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{job.title}</h1>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                    <Link
                      href={`/companies/${job.company?.slug || job.company_id}`}
                      className="font-semibold text-blue-700 hover:underline"
                    >
                      {job.company?.name}
                    </Link>
                    {job.company?.is_verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    )}
                    <span>· Posted {timeAgo(job.created_at)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                    isSaved
                      ? "border-blue-300 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                  {isSaved ? "Saved" : "Save Job"}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Share2 className="h-4 w-4" />
                  {shareCopied ? "Link Copied!" : "Share"}
                </button>
                <button
                  type="button"
                  onClick={() => setApplyOpen(true)}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
                >
                  Apply Now
                </button>
              </div>
            </div>

            {/* Key Facts Grid */}
            <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <DollarSign className="h-3.5 w-3.5 text-emerald-600" /> Salary Range
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {formatSalaryRange(job.salary_min, job.salary_max, job.salary_currency)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-blue-600" /> Location &amp; Mode
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {job.location} ({job.work_mode})
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Briefcase className="h-3.5 w-3.5 text-indigo-600" /> Experience &amp; Type
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {job.experience_level} ({job.experience_min_years}+ yrs) · {job.employment_type}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-amber-600" /> Application Deadline
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {job.application_deadline || "Open until filled"}
                </p>
              </div>
            </div>
          </div>

          {/* Description & Details */}
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <section>
              <h2 className="text-lg font-bold text-slate-900">Job Description</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {job.description}
              </p>
            </section>

            {job.responsibilities.length > 0 && (
              <section className="border-t border-slate-100 pt-5">
                <h2 className="text-lg font-bold text-slate-900">Key Responsibilities</h2>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {job.responsibilities.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {job.requirements.length > 0 && (
              <section className="border-t border-slate-100 pt-5">
                <h2 className="text-lg font-bold text-slate-900">Qualifications &amp; Requirements</h2>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {job.requirements.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
                  <GraduationCap className="h-4 w-4 text-slate-500" />
                  Education: {job.education_qualification}
                </div>
              </section>
            )}

            {(job.skills ?? []).length > 0 && (
              <section className="border-t border-slate-100 pt-5">
                <h2 className="text-lg font-bold text-slate-900">Required Skills</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(job.skills ?? []).map((skill) => (
                    <Link
                      key={skill}
                      href={`/jobs?skill=${encodeURIComponent(skill)}`}
                      className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      {skill}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {job.benefits.length > 0 && (
              <section className="border-t border-slate-100 pt-5">
                <h2 className="text-lg font-bold text-slate-900">Benefits &amp; Perks</h2>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {job.benefits.map((b, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50/50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      {b}
                    </div>
                  ))}
                </div>
              </section>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => {
                  setReportSubmitted(false);
                  setReportOpen(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600"
              >
                <Flag className="h-3.5 w-3.5" />
                Report Job Listing
              </button>
              <button
                type="button"
                onClick={() => setApplyOpen(true)}
                className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Apply Now
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar: Company Info & Similar Jobs */}
        <aside className="space-y-6 lg:col-span-4">
          {job.company && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">About {job.company.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {job.company.description || job.company.tagline}
              </p>
              <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Industry</span>
                  <span className="font-semibold text-slate-900">{job.company.industry}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Company Size</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {job.company.company_size} employees
                  </span>
                </div>
                {job.company.headquarters && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Headquarters</span>
                    <span className="font-semibold text-slate-900">{job.company.headquarters}</span>
                  </div>
                )}
              </div>
              <div className="mt-5 flex flex-col gap-2">
                <Link
                  href={`/companies/${job.company.slug}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-center text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  View Company Profile &amp; Open Roles
                </Link>
                {job.company.website && (
                  <a
                    href={job.company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Visit Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          )}

          {similarJobs.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">Similar Opportunities</h2>
              {similarJobs.slice(0, 3).map((sj) => (
                <JobCard key={sj.id} job={sj} compact />
              ))}
            </div>
          )}
        </aside>
      </div>

      <ApplicationModal job={job} isOpen={applyOpen} onClose={() => setApplyOpen(false)} />

      {/* Report Job Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-lg font-bold text-slate-900">Report Job Listing</h3>
            <p className="mt-1 text-xs text-slate-500">
              Help keep TalentBridge safe from spam, scams, or inaccurate postings.
            </p>

            {reportSubmitted ? (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                Thank you. Our Trust &amp; Safety team has received your report and will review it
                shortly.
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Reason</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option>Misleading job description</option>
                    <option>Suspected spam or scam</option>
                    <option>Unclear compensation breakdown</option>
                    <option>Duplicate or expired posting</option>
                    <option>Discriminatory or inappropriate content</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Additional Details
                  </label>
                  <textarea
                    rows={3}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Provide context for our moderation team..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
