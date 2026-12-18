"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Building2,
  Code2,
  Cpu,
  Flame,
  Globe,
  Layers,
  MapPin,
  Palette,
  Search,
  Shield,
  TrendingUp,
  Users,
} from "lucide-react";
import type { Company, Job } from "@/types/database";
import { JobCard } from "@/components/jobs/JobCard";

interface HomeClientProps {
  featuredJobs: Job[];
  trendingJobs: Job[];
  remoteJobs: Job[];
  recentJobs: Job[];
  companies: Array<Company & { open_jobs_count: number }>;
  totalJobsCount: number;
}

const CATEGORIES = [
  { name: "Software Engineering", count: "2,400+ roles", icon: Code2, color: "bg-blue-50 text-blue-600" },
  { name: "AI & Machine Learning", count: "860+ roles", icon: Cpu, color: "bg-indigo-50 text-indigo-600" },
  { name: "Design & UX", count: "640+ roles", icon: Palette, color: "bg-purple-50 text-purple-600" },
  { name: "Product Management", count: "520+ roles", icon: Layers, color: "bg-sky-50 text-sky-600" },
  { name: "Cybersecurity", count: "410+ roles", icon: Shield, color: "bg-emerald-50 text-emerald-600" },
  { name: "Data Science & Analytics", count: "790+ roles", icon: TrendingUp, color: "bg-amber-50 text-amber-600" },
  { name: "DevOps & Cloud", count: "610+ roles", icon: Globe, color: "bg-cyan-50 text-cyan-600" },
  { name: "Marketing & Growth", count: "480+ roles", icon: Users, color: "bg-rose-50 text-rose-600" },
];

const CAREER_TIPS = [
  {
    tag: "Resume Strategy",
    title: "Quantifying Engineering & Product Impact for Senior Hiring Loops",
    summary:
      "How to turn daily responsibilities into measurable architecture, latency, and revenue outcomes that pass technical screening.",
    readTime: "5 min read",
  },
  {
    tag: "Salary & Offers",
    title: "2026 Compensation Benchmarks: Remote vs. Hybrid Total Comp",
    summary:
      "Understand base salary bands, equity refreshers, and location-adjusted ranges across US, UK, EU, and APAC hubs.",
    readTime: "7 min read",
  },
  {
    tag: "Freelance Growth",
    title: "Writing Winning Upwork-Style Project Proposals in Under 10 Minutes",
    summary:
      "Structure your scope, timeline milestones, and portfolio proof so clients shortlist you first.",
    readTime: "4 min read",
  },
];

export function HomeClient({
  featuredJobs,
  trendingJobs,
  remoteJobs,
  recentJobs,
  companies,
  totalJobsCount,
}: HomeClientProps) {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [activeTab, setActiveTab] = useState<"latest" | "trending" | "remote">("latest");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set("q", keyword.trim());
    if (location.trim()) params.set("location", location.trim());
    if (experienceLevel) params.set("experienceLevel", experienceLevel);
    router.push(`/jobs?${params.toString()}`);
  };

  const tabJobs =
    activeTab === "trending" ? trendingJobs : activeTab === "remote" ? remoteJobs : featuredJobs;

  return (
    <div className="bg-slate-50">
      {/* HERO SECTION */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mx-auto max-w-4xl text-center"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
              <BadgeCheck className="h-3.5 w-3.5" />
              Verified Employers · {totalJobsCount}+ Active Openings · Integrated Freelance Hub
            </div>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Find Your Dream Job. Build Your Future.
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Discover thousands of opportunities from trusted companies and connect with employers
              who value your talent.
            </p>

            {/* HERO SEARCH BAR */}
            <form
              onSubmit={handleSearch}
              className="mt-8 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-lg shadow-slate-200/60"
            >
              <div className="grid gap-2 md:grid-cols-12">
                <div className="relative md:col-span-5">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Job title, skill, or keyword"
                    className="h-12 w-full rounded-xl border border-transparent bg-slate-50 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="relative md:col-span-3">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City or Remote"
                    className="h-12 w-full rounded-xl border border-transparent bg-slate-50 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    aria-label="Experience level"
                    className="h-12 w-full rounded-xl border border-transparent bg-slate-50 px-3 text-sm text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
                  >
                    <option value="">Any Level</option>
                    <option value="Entry">Entry Level</option>
                    <option value="Mid">Mid Level</option>
                    <option value="Senior">Senior</option>
                    <option value="Lead">Lead</option>
                    <option value="Executive">Executive</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <button
                    type="submit"
                    className="h-12 w-full rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
                  >
                    Search Jobs
                  </button>
                </div>
              </div>
            </form>

            {/* Quick links */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-slate-700">Popular searches:</span>
              {["Next.js", "TypeScript", "AI Engineer", "Product Designer", "Remote"].map((tag) => (
                <Link
                  key={tag}
                  href={
                    tag === "Remote"
                      ? "/jobs?workMode=Remote"
                      : `/jobs?q=${encodeURIComponent(tag)}`
                  }
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  {tag}
                </Link>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* POPULAR JOB CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Popular Job Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Explore specialized career tracks across engineering, AI, design, and operations.
            </p>
          </div>
          <Link
            href="/jobs"
            className="hidden items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 sm:inline-flex"
          >
            All Categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                href={`/jobs?category=${encodeURIComponent(cat.name)}`}
                className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:border-blue-200 hover:shadow-md"
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${cat.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500">{cat.count}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* LATEST / TRENDING / REMOTE OPPORTUNITIES */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Latest &amp; Trending Opportunities
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Switch between featured openings, trending roles, and 100% remote opportunities.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab("latest")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === "latest"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Latest Openings
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("trending")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === "trending"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Trending Jobs
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("remote")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === "remote"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              Remote Roles
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {tabJobs.slice(0, 6).map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:border-blue-400 hover:text-blue-700"
          >
            Explore All {totalJobsCount} Open Jobs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* FEATURED COMPANIES */}
      <section className="border-y border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Featured Companies Hiring Now
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Discover verified employers with active openings and transparent culture profiles.
              </p>
            </div>
            <Link
              href="/companies"
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              View Directory <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {companies.slice(0, 6).map((comp) => (
              <Link
                key={comp.id}
                href={`/companies/${comp.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/40 p-5 transition-all hover:border-blue-200 hover:bg-white hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                        {comp.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={comp.logo_url}
                            alt={comp.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Building2 className="h-6 w-6 text-blue-600" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700">
                            {comp.name}
                          </h3>
                          {comp.is_verified && (
                            <BadgeCheck className="h-4 w-4 text-blue-600" />
                          )}
                        </div>
                        <p className="text-xs text-slate-500">{comp.industry}</p>
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-600 line-clamp-2">
                    {comp.tagline || comp.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs">
                  <span className="text-slate-500">{comp.headquarters}</span>
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
                    {comp.open_jobs_count} Open Roles
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* RECENTLY POSTED JOBS + FREELANCE CALLOUT */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Recently Posted Jobs
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Fresh roles published in the last few days.
                </p>
              </div>
              <Link
                href="/jobs?sort=newest"
                className="text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                See newest
              </Link>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {recentJobs.slice(0, 4).map((job) => (
                <JobCard key={job.id} job={job} compact />
              ))}
            </div>
          </div>

          {/* Freelance & Employer Dual Callout */}
          <div className="space-y-5 lg:col-span-4">
            <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                Freelance Marketplace
              </span>
              <h3 className="mt-3 text-xl font-bold text-slate-900">
                Hire vetted specialists or bid on projects
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Explore fixed-price and hourly projects, create your freelancer service profile, and
                review proposals in one unified workspace.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <Link
                  href="/freelance"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Explore Freelance Hub <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register?role=recruiter"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
                >
                  Post a Job or Project
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-bold text-slate-900">Remote Opportunities</h3>
              <p className="mt-1 text-xs text-slate-600">
                Work from anywhere with global teams offering full remote autonomy.
              </p>
              <div className="mt-4 space-y-3">
                {remoteJobs.slice(0, 3).map((rj) => (
                  <Link
                    key={rj.id}
                    href={`/jobs/${rj.id}`}
                    className="block rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition-colors hover:border-blue-200 hover:bg-blue-50/40"
                  >
                    <p className="text-sm font-semibold text-slate-900 line-clamp-1">{rj.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {rj.company?.name} · {rj.employment_type}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CAREER TIPS & RESOURCES */}
      <section className="border-t border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Career Tips &amp; Resources
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Actionable playbooks for resumes, interviews, compensation negotiation, and freelancing.
              </p>
            </div>
            <Link
              href="/resources"
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Read All Guides <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {CAREER_TIPS.map((tip) => (
              <Link
                key={tip.title}
                href="/resources"
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/40 p-6 transition-all hover:border-blue-200 hover:bg-white hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
                      {tip.tag}
                    </span>
                    <span className="text-slate-400">{tip.readTime}</span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-blue-700">
                    {tip.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">{tip.summary}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                  <BookOpen className="h-3.5 w-3.5" />
                  Read Article
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
