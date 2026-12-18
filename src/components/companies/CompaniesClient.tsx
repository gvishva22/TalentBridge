"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Building2, MapPin, Search, Users } from "lucide-react";
import type { Company } from "@/types/database";

interface CompaniesClientProps {
  companies: Array<Company & { open_jobs_count: number }>;
}

export function CompaniesClient({ companies }: CompaniesClientProps) {
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("All");

  const industries = useMemo(
    () => ["All", ...Array.from(new Set(companies.map((c) => c.industry)))],
    [companies]
  );

  const filtered = useMemo(() => {
    return companies.filter((c) => {
      if (industry !== "All" && c.industry !== industry) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return `${c.name} ${c.industry} ${c.headquarters ?? ""} ${c.tagline ?? ""}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [companies, search, industry]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Explore Companies</h1>
        <p className="mt-1 text-sm text-slate-600">
          Research company missions, office hubs, verification badges, and active job openings.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search companies by name, industry, or location..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind === "All" ? "All Industries" : ind}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((company) => (
          <Link
            key={company.id}
            href={`/companies/${company.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-blue-200 hover:shadow-md"
          >
            <div>
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  {company.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={company.logo_url}
                      alt={company.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Building2 className="h-6 w-6 text-blue-600" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-700">
                      {company.name}
                    </h2>
                    {company.is_verified && (
                      <BadgeCheck className="h-4 w-4 shrink-0 text-blue-600" />
                    )}
                  </div>
                  <p className="text-xs font-medium text-slate-500">{company.industry}</p>
                </div>
              </div>

              <p className="mt-4 text-sm text-slate-600 line-clamp-2">
                {company.tagline || company.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
                {company.headquarters && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {company.headquarters}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {company.company_size} employees
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
              <span
                className={`font-semibold ${
                  company.is_verified ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                {company.is_verified ? "Verified Employer" : "Verification Pending"}
              </span>
              <span className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-700">
                {company.open_jobs_count} Active Jobs
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
