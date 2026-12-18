"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Flag,
  Loader2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { timeAgo } from "@/lib/matching";
import type { Company, Job, ReportRecord, UserRecord } from "@/types/database";

interface AdminStats {
  totalUsers: number;
  candidates: number;
  recruiters: number;
  totalCompanies: number;
  verifiedCompanies: number;
  totalJobs: number;
  activeJobs: number;
  totalApplications: number;
  pendingReports: number;
  openProjects: number;
}

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<"users" | "companies" | "jobs" | "reports">("companies");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setUsers(data.users ?? []);
        setCompanies(data.companies ?? []);
        setJobs(data.jobs ?? []);
        setReports(data.reports ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      loadOverview();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, loadOverview]);

  const toggleUserActive = async (target: UserRecord) => {
    const res = await fetch(`/api/admin/users/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !target.is_active }),
    });
    if (res.ok) {
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, is_active: !u.is_active } : u))
      );
    }
  };

  const toggleVerifyCompany = async (comp: Company) => {
    const res = await fetch(`/api/admin/companies/${comp.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_verified: !comp.is_verified }),
    });
    if (res.ok) {
      setCompanies((prev) =>
        prev.map((c) => (c.id === comp.id ? { ...c, is_verified: !c.is_verified } : c))
      );
    }
  };

  const updateJobStatus = async (jobId: string, status: Job["status"]) => {
    const res = await fetch(`/api/admin/jobs/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status } : j)));
    }
  };

  const resolveReport = async (
    reportId: string,
    status: ReportRecord["status"],
    closeJob = false
  ) => {
    const res = await fetch(`/api/admin/reports/${reportId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, close_job: closeJob }),
    });
    if (res.ok) {
      await loadOverview();
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Administrator Portal</h1>
        <p className="mt-2 text-sm text-slate-600">
          Administrator privileges are required to verify companies and moderate listings.
        </p>
        <Link
          href="/login?next=/dashboard/admin"
          className="mt-5 inline-block rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white"
        >
          Sign In as Admin
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Platform Administration</h1>
            <p className="text-sm text-slate-600">
              Verify employers, moderate job listings, resolve reports, and manage user accounts.
            </p>
          </div>
        </div>

        {/* Platform Stats */}
        {stats && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Total Users</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{stats.totalUsers}</p>
              <p className="text-[11px] text-slate-500">
                {stats.candidates} seekers · {stats.recruiters} recruiters
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Companies</p>
              <p className="mt-1 text-2xl font-bold text-blue-600">{stats.totalCompanies}</p>
              <p className="text-[11px] text-slate-500">{stats.verifiedCompanies} verified</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Active Job Listings</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">{stats.activeJobs}</p>
              <p className="text-[11px] text-slate-500">{stats.totalJobs} total</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Applications &amp; Projects</p>
              <p className="mt-1 text-2xl font-bold text-indigo-600">{stats.totalApplications}</p>
              <p className="text-[11px] text-slate-500">{stats.openProjects} open projects</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Pending Reports</p>
              <p className="mt-1 text-2xl font-bold text-rose-600">{stats.pendingReports}</p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {[
            { id: "companies", label: `Companies (${companies.length})`, icon: Building2 },
            { id: "jobs", label: `Job Listings (${jobs.length})`, icon: Briefcase },
            { id: "reports", label: `Reported Jobs (${reports.length})`, icon: Flag },
            { id: "users", label: `User Accounts (${users.length})`, icon: Users },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  tab === t.id
                    ? "bg-indigo-600 text-white"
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

      {/* COMPANIES TAB */}
      {tab === "companies" && (
        <div className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          {companies.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/companies/${c.slug}`}
                    className="text-base font-bold text-slate-900 hover:text-blue-700"
                  >
                    {c.name}
                  </Link>
                  {c.is_verified && <BadgeCheck className="h-4 w-4 text-blue-600" />}
                </div>
                <p className="text-xs text-slate-500">
                  {c.industry} · {c.company_size} employees · {c.headquarters}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleVerifyCompany(c)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold ${
                  c.is_verified
                    ? "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                {c.is_verified ? "Revoke Verification" : "Verify Company"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* JOBS TAB */}
      {tab === "jobs" && (
        <div className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          {jobs.map((j) => (
            <div
              key={j.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <Link
                  href={`/jobs/${j.id}`}
                  className="text-base font-bold text-slate-900 hover:text-blue-700"
                >
                  {j.title}
                </Link>
                <p className="text-xs text-slate-500">
                  {j.company?.name} · {j.location} · Status:{" "}
                  <span className="font-semibold text-slate-800">{j.status}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => updateJobStatus(j.id, "active")}
                  className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  Approve / Active
                </button>
                <button
                  type="button"
                  onClick={() => updateJobStatus(j.id, "closed")}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Remove / Close
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* REPORTS TAB */}
      {tab === "reports" && (
        <div className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          {reports.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No job reports submitted.</p>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{rep.reason}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        rep.status === "Pending"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {rep.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Job: {rep.job?.title || rep.job_id} · Reported {timeAgo(rep.created_at)}
                  </p>
                  {rep.details && <p className="mt-1 text-xs text-slate-500">{rep.details}</p>}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => resolveReport(rep.id, "Resolved", true)}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Close Job &amp; Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveReport(rep.id, "Dismissed", false)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* USERS TAB */}
      {tab === "users" && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <th className="py-3 pr-4">User</th>
                <th className="py-3 pr-4">Role</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold text-slate-900">{u.full_name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3.5 pr-4">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3.5 pr-4">
                    <span
                      className={`text-xs font-semibold ${
                        u.is_active ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      {u.is_active ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td className="py-3.5 text-right">
                    {u.id !== user.id && (
                      <button
                        type="button"
                        onClick={() => toggleUserActive(u)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {u.is_active ? "Suspend" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
