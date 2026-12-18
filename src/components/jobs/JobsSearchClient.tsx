"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { Job } from "@/types/database";
import { JobCard } from "./JobCard";

interface JobsSearchClientProps {
  initialJobs: Job[];
  initialTotal: number;
  initialTotalPages: number;
}

export function JobsSearchClient({
  initialJobs,
  initialTotal,
  initialTotalPages,
}: JobsSearchClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [company, setCompany] = useState(searchParams.get("company") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [salaryMin, setSalaryMin] = useState(searchParams.get("salaryMin") || "");
  const [salaryMax, setSalaryMax] = useState(searchParams.get("salaryMax") || "");
  const [experienceLevel, setExperienceLevel] = useState(
    searchParams.get("experienceLevel") || ""
  );
  const [employmentType, setEmploymentType] = useState(
    searchParams.get("employmentType") || ""
  );
  const [workMode, setWorkMode] = useState(searchParams.get("workMode") || "");
  const [education, setEducation] = useState(searchParams.get("education") || "");
  const [skill, setSkill] = useState(searchParams.get("skill") || "");
  const [datePosted, setDatePosted] = useState(searchParams.get("datePosted") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(Number(searchParams.get("page") || 1));

  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loading, setLoading] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const fetchFilteredJobs = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (company.trim()) params.set("company", company.trim());
        if (location.trim()) params.set("location", location.trim());
        if (salaryMin) params.set("salaryMin", salaryMin);
        if (salaryMax) params.set("salaryMax", salaryMax);
        if (experienceLevel) params.set("experienceLevel", experienceLevel);
        if (employmentType) params.set("employmentType", employmentType);
        if (workMode) params.set("workMode", workMode);
        if (education) params.set("education", education);
        if (skill.trim()) params.set("skill", skill.trim());
        if (datePosted) params.set("datePosted", datePosted);
        if (category) params.set("category", category);
        if (sort) params.set("sort", sort);
        params.set("page", String(targetPage));
        params.set("limit", "8");

        router.replace(`/jobs?${params.toString()}`, { scroll: false });
        const res = await fetch(`/api/jobs?${params.toString()}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setJobs(data.items ?? []);
          setTotal(data.total ?? 0);
          setTotalPages(data.totalPages ?? 1);
          setPage(data.page ?? 1);
        }
      } finally {
        setLoading(false);
      }
    },
    [
      q,
      company,
      location,
      salaryMin,
      salaryMax,
      experienceLevel,
      employmentType,
      workMode,
      education,
      skill,
      datePosted,
      category,
      sort,
      router,
    ]
  );

  // Sync when select filters or sort change
  useEffect(() => {
    fetchFilteredJobs(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [experienceLevel, employmentType, workMode, education, datePosted, category, sort]);

  const handleReset = () => {
    setQ("");
    setCompany("");
    setLocation("");
    setSalaryMin("");
    setSalaryMax("");
    setExperienceLevel("");
    setEmploymentType("");
    setWorkMode("");
    setEducation("");
    setSkill("");
    setDatePosted("");
    setCategory("");
    setSort("newest");
    setPage(1);
    router.replace("/jobs");
    fetch("/api/jobs?limit=8&page=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        setJobs(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      });
  };

  const FiltersBody = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Filter className="h-4 w-4 text-blue-600" />
          Filter Opportunities
        </h2>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">Company Name</label>
        <input
          type="text"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="e.g. Stripeflow Cloud"
          className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">Location</label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="City, Country, or Remote"
          className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">Skill</label>
        <input
          type="text"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          placeholder="e.g. TypeScript, Figma, AWS"
          className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">Category</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">All Categories</option>
          <option value="Software Engineering">Software Engineering</option>
          <option value="AI & Machine Learning">AI &amp; Machine Learning</option>
          <option value="Design & UX">Design &amp; UX</option>
          <option value="Product Management">Product Management</option>
          <option value="Cybersecurity">Cybersecurity</option>
          <option value="Data Science & Analytics">Data Science &amp; Analytics</option>
          <option value="DevOps & Cloud">DevOps &amp; Cloud</option>
          <option value="Marketing & Growth">Marketing &amp; Growth</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">Employment Type</label>
        <select
          value={employmentType}
          onChange={(e) => setEmploymentType(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">All Types</option>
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
          value={workMode}
          onChange={(e) => setWorkMode(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">Any Work Mode</option>
          <option value="Work from office">Work from office</option>
          <option value="Remote">Remote</option>
          <option value="Hybrid">Hybrid</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">Experience Level</label>
        <select
          value={experienceLevel}
          onChange={(e) => setExperienceLevel(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">All Levels</option>
          <option value="Entry">Entry</option>
          <option value="Mid">Mid</option>
          <option value="Senior">Senior</option>
          <option value="Lead">Lead</option>
          <option value="Executive">Executive</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">
          Annual Salary Range (USD)
        </label>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            value={salaryMin}
            onChange={(e) => setSalaryMin(e.target.value)}
            placeholder="Min ($)"
            className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
          <input
            type="number"
            value={salaryMax}
            onChange={(e) => setSalaryMax(e.target.value)}
            placeholder="Max ($)"
            className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">
          Education Qualification
        </label>
        <select
          value={education}
          onChange={(e) => setEducation(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">Any Qualification</option>
          <option value="Bachelor">Bachelor&apos;s Degree</option>
          <option value="Master">Master&apos;s Degree</option>
          <option value="Pursuing">Pursuing Bachelor&apos;s</option>
          <option value="Any">Any Graduate</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">Date Posted</label>
        <select
          value={datePosted}
          onChange={(e) => setDatePosted(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">Any Time</option>
          <option value="24h">Last 24 hours</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>
      </div>

      <button
        type="button"
        onClick={() => {
          fetchFilteredJobs(1);
          setMobileFiltersOpen(false);
        }}
        className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
      >
        Apply Filters
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Search Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900">Find Your Next Role</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search across full-time, contract, internship, remote, and freelance opportunities.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchFilteredJobs(1);
          }}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by job title, skill, or keyword..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Search Jobs
          </button>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </form>
      </div>

      {/* Main Content Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            {FiltersBody}
          </div>
        </aside>

        {/* Results */}
        <div className="lg:col-span-9">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-sm text-slate-600">
              Showing <span className="font-bold text-slate-900">{jobs.length}</span> of{" "}
              <span className="font-bold text-slate-900">{total}</span> matching jobs
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="sortSelect" className="text-xs font-medium text-slate-500">
                Sort by:
              </label>
              <select
                id="sortSelect"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="newest">Most Recent</option>
                <option value="relevant">Most Relevant</option>
                <option value="salary_high">Highest Salary</option>
                <option value="popular">Most Popular</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
            </div>
          ) : jobs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
              <h3 className="text-lg font-bold text-slate-900">No jobs match your filters</h3>
              <p className="mt-1 text-sm text-slate-600">
                Try broadening your location, salary threshold, or clearing a filter.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => fetchFilteredJobs(page - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => fetchFilteredJobs(pNum)}
                  className={`h-8 w-8 rounded-lg text-xs font-bold ${
                    pNum === page
                      ? "bg-blue-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {pNum}
                </button>
              ))}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => fetchFilteredJobs(page + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 lg:hidden">
          <div className="h-full w-80 overflow-y-auto bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="font-bold text-slate-900">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {FiltersBody}
          </div>
        </div>
      )}
    </div>
  );
}
