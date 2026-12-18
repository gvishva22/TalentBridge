import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Calendar,
  ExternalLink,
  Globe,
  MapPin,
  Users,
} from "lucide-react";
import { getCompanyBySlug } from "@/lib/data/jobs-repo";
import { JobCard } from "@/components/jobs/JobCard";

export const dynamic = "force-dynamic";

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getCompanyBySlug(slug);
  if (!data) notFound();

  const { company, jobs } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/companies"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" /> All Companies
      </Link>

      {/* Company Header */}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {company.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={company.logo_url}
                  alt={company.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Building2 className="h-9 w-9 text-blue-600" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{company.name}</h1>
                {company.is_verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    <BadgeCheck className="h-4 w-4" /> Verified Company
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                    Unverified Profile
                  </span>
                )}
              </div>
              {company.tagline && (
                <p className="mt-1.5 text-sm text-slate-600">{company.tagline}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5" /> {company.industry}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> {company.company_size} employees
                </span>
                {company.headquarters && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {company.headquarters}
                  </span>
                )}
                {company.founded_year && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Founded {company.founded_year}
                  </span>
                )}
              </div>
            </div>
          </div>

          {company.website && (
            <a
              href={company.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Visit Website <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>

        <div className="mt-6 grid gap-6 border-t border-slate-100 pt-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h2 className="text-base font-bold text-slate-900">About {company.name}</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {company.description || "No detailed company overview provided yet."}
            </p>
          </div>
          <div className="lg:col-span-4">
            <h2 className="text-base font-bold text-slate-900">Office Locations</h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {(company.office_locations.length > 0
                ? company.office_locations
                : [company.headquarters || "Remote"]
              ).map((loc) => (
                <span
                  key={loc}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  <MapPin className="h-3.5 w-3.5 text-blue-600" />
                  {loc}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Active Job Vacancies */}
      <div className="mt-8">
        <h2 className="text-xl font-bold text-slate-900">
          Active Job Vacancies ({jobs.length})
        </h2>
        {jobs.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No active job openings at {company.name} right now. Check back soon!
          </div>
        ) : (
          <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
