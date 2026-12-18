"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  Bookmark,
  Briefcase,
  Clock,
  DollarSign,
  MapPin,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { formatSalaryRange, timeAgo } from "@/lib/matching";
import type { Job } from "@/types/database";
import { ApplicationModal } from "./ApplicationModal";

interface JobCardProps {
  job: Job;
  estimatedMatchPercent?: number;
  matchReasons?: string[];
  compact?: boolean;
}

export function JobCard({
  job,
  estimatedMatchPercent,
  matchReasons,
  compact = false,
}: JobCardProps) {
  const router = useRouter();
  const { savedJobIds, toggleSaveJob } = useAuth();
  const [applyOpen, setApplyOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const isSaved = savedJobIds.includes(job.id);

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSaving(true);
    const res = await toggleSaveJob(job.id);
    setSaving(false);
    if (res.requiresAuth) {
      router.push(`/login?next=/jobs/${job.id}`);
    }
  };

  return (
    <>
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ duration: 0.18 }}
        className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:border-blue-200 hover:shadow-md"
      >
        <div>
          {/* Top Row: Logo + Meta + Save */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <Link
                href={`/companies/${job.company?.slug || job.company_id}`}
                className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
              >
                {job.company?.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={job.company.logo_url}
                    alt={job.company.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-base font-bold text-blue-700">
                    {(job.company?.name || "C").charAt(0)}
                  </span>
                )}
              </Link>
              <div className="min-w-0">
                <Link
                  href={`/jobs/${job.id}`}
                  className="block text-base font-bold text-slate-900 transition-colors group-hover:text-blue-700 line-clamp-1"
                >
                  {job.title}
                </Link>
                <div className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-600">
                  <Link
                    href={`/companies/${job.company?.slug || job.company_id}`}
                    className="font-medium hover:text-blue-600 truncate"
                  >
                    {job.company?.name || "Partner Company"}
                  </Link>
                  {job.company?.is_verified && (
                    <span title="Verified Company">
                      <BadgeCheck className="h-4 w-4 shrink-0 text-blue-600" />
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              aria-label={isSaved ? "Remove saved job" : "Save job"}
              className={`rounded-lg border p-2 transition-colors ${
                isSaved
                  ? "border-blue-200 bg-blue-50 text-blue-600"
                  : "border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-700"
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
            </button>
          </div>

          {/* Match badge when recommended */}
          {estimatedMatchPercent !== undefined && (
            <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  {estimatedMatchPercent}% Estimated Match
                </span>
                <span className="text-[11px] font-medium text-indigo-600">Profile fit</span>
              </div>
              {matchReasons && matchReasons.length > 0 && (
                <p className="mt-0.5 text-[11px] text-indigo-700/80 line-clamp-1">
                  {matchReasons[0]}
                </p>
              )}
            </div>
          )}

          {/* Metadata Pills */}
          <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {job.location}
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-slate-800">
              <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
              {formatSalaryRange(job.salary_min, job.salary_max, job.salary_currency)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5 text-slate-400" />
              {job.experience_level} ({job.experience_min_years}+ yrs)
            </span>
          </div>

          {/* Badges */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
              {job.employment_type}
            </span>
            <span
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                job.work_mode === "Remote"
                  ? "bg-emerald-50 text-emerald-700"
                  : job.work_mode === "Hybrid"
                  ? "bg-purple-50 text-purple-700"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {job.work_mode}
            </span>
            {!compact &&
              (job.skills ?? []).slice(0, 3).map((skill) => (
                <span
                  key={skill}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                >
                  {skill}
                </span>
              ))}
          </div>
        </div>

        {/* Bottom Row: Posted date + Actions */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            Posted {timeAgo(job.created_at)}
          </span>
          <div className="flex items-center gap-2">
            <Link
              href={`/jobs/${job.id}`}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Details
            </Link>
            <button
              type="button"
              onClick={() => setApplyOpen(true)}
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              Apply Now
            </button>
          </div>
        </div>
      </motion.div>

      <ApplicationModal job={job} isOpen={applyOpen} onClose={() => setApplyOpen(false)} />
    </>
  );
}
