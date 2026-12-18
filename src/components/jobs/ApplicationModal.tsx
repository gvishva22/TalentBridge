"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileText,
  Loader2,
  Upload,
  UserCheck,
  X,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import type { Job } from "@/types/database";

interface ApplicationModalProps {
  job: Job;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ApplicationModal({ job, isOpen, onClose, onSuccess }: ApplicationModalProps) {
  const { user, candidateProfile, resumes, refreshSession } = useAuth();
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [uploadedResume, setUploadedResume] = useState<{
    id?: string;
    file_name: string;
    file_url: string;
  } | null>(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [yearsAnswer, setYearsAnswer] = useState("");
  const [workAuthAnswer, setWorkAuthAnswer] = useState("Yes, authorized to work without restrictions.");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (resumes.length > 0 && !selectedResumeId) {
      const def = resumes.find((r) => r.is_default) ?? resumes[0];
      setSelectedResumeId(def.id);
    }
    if (candidateProfile?.experience_years !== undefined && !yearsAnswer) {
      setYearsAnswer(`${candidateProfile.experience_years} years of experience`);
    }
  }, [resumes, candidateProfile, selectedResumeId, yearsAnswer]);

  if (!isOpen) return null;

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "resumes");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to upload PDF resume");
        return;
      }
      setUploadedResume({
        id: data.resume?.id,
        file_name: data.file_name,
        file_url: data.file_url,
      });
      if (data.resume?.id) {
        setSelectedResumeId(data.resume.id);
      }
      await refreshSession();
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const chosenExisting = resumes.find((r) => r.id === selectedResumeId);
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job_id: job.id,
          resume_id: uploadedResume?.id || chosenExisting?.id || null,
          resume_url: uploadedResume?.file_url || chosenExisting?.file_url || null,
          resume_name: uploadedResume?.file_name || chosenExisting?.file_name || null,
          cover_letter: coverLetter,
          screening_answers: [
            {
              question: `How many years of relevant experience do you have for ${job.title}?`,
              answer: yearsAnswer || "See attached resume",
            },
            {
              question: `Are you comfortable with the ${job.work_mode} arrangement (${job.location})?`,
              answer: workAuthAnswer,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit application");
        return;
      }
      setSubmitted(true);
      onSuccess?.();
    } catch {
      setError("Network error while submitting application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        {!user ? (
          <div className="py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <UserCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-slate-900">
              Sign in to apply for {job.title}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Create a free TalentBridge job seeker profile or log in to apply with your saved
              resume and track your application status in real time.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={`/login?next=/jobs/${job.id}`}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Login to Apply
              </Link>
              <Link
                href={`/register?role=candidate&next=/jobs/${job.id}`}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Create Job Seeker Account
              </Link>
            </div>
          </div>
        ) : user.role === "recruiter" ? (
          <div className="py-8 text-center">
            <h3 className="text-lg font-bold text-slate-900">Recruiter Account Active</h3>
            <p className="mt-2 text-sm text-slate-600">
              You are signed in as a recruiter. Switch to a candidate account to submit job
              applications.
            </p>
          </div>
        ) : submitted ? (
          <div className="py-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-slate-900">Application Submitted!</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Your application for <span className="font-semibold text-slate-900">{job.title}</span>{" "}
              at <span className="font-semibold text-slate-900">{job.company?.name}</span> has been
              received.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/dashboard/candidate"
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Track Application Status
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Job Application
              </span>
              <h2 className="mt-1 text-xl font-bold text-slate-900">{job.title}</h2>
              <p className="text-sm text-slate-600">
                {job.company?.name} · {job.location} ({job.work_mode})
              </p>
            </div>

            {/* Candidate Profile Summary */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Applicant Profile
                </p>
                <Link
                  href="/dashboard/candidate"
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Edit Profile
                </Link>
              </div>
              <div className="mt-2 grid gap-1 text-sm">
                <p className="font-semibold text-slate-900">{user.full_name}</p>
                <p className="text-slate-600">{user.email}</p>
                {candidateProfile?.current_title && (
                  <p className="text-slate-600">{candidateProfile.current_title}</p>
                )}
              </div>
            </div>

            {/* Resume selection or PDF upload */}
            <div>
              <label className="block text-sm font-semibold text-slate-900">
                Resume (PDF)
              </label>
              <div className="mt-2 space-y-2">
                {resumes.map((res) => (
                  <label
                    key={res.id}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-colors ${
                      selectedResumeId === res.id
                        ? "border-blue-600 bg-blue-50/50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="resume"
                        value={res.id}
                        checked={selectedResumeId === res.id}
                        onChange={() => setSelectedResumeId(res.id)}
                        className="accent-blue-600"
                      />
                      <FileText className="h-4 w-4 text-blue-600" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">{res.file_name}</p>
                        <p className="text-xs text-slate-500">
                          {Math.round(res.file_size / 1024)} KB
                          {res.is_default ? " · Default" : ""}
                        </p>
                      </div>
                    </div>
                  </label>
                ))}

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 hover:border-blue-500 hover:bg-blue-50/40">
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                      Uploading PDF...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 text-blue-600" />
                      Upload New PDF Resume (Max 5MB)
                    </>
                  )}
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleResumeUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>

                {uploadedResume && (
                  <p className="text-xs font-medium text-emerald-700">
                    Uploaded and selected: {uploadedResume.file_name}
                  </p>
                )}
              </div>
            </div>

            {/* Cover Letter */}
            <div>
              <label className="block text-sm font-semibold text-slate-900">
                Cover Letter
              </label>
              <textarea
                rows={4}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Briefly highlight why you're a strong fit for this role..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            {/* Screening Questions */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Application Questions
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  How many years of relevant experience do you have for {job.title}?
                </label>
                <input
                  type="text"
                  value={yearsAnswer}
                  onChange={(e) => setYearsAnswer(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Are you comfortable with the {job.work_mode} arrangement ({job.location})?
                </label>
                <input
                  type="text"
                  value={workAuthAnswer}
                  onChange={(e) => setWorkAuthAnswer(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploading}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Application
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
