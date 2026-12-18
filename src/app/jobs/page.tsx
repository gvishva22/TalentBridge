import { Suspense } from "react";
import { queryJobs } from "@/lib/data/jobs-repo";
import { JobsSearchClient } from "@/components/jobs/JobsSearchClient";

export const dynamic = "force-dynamic";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const result = await queryJobs({
    q: sp.q,
    company: sp.company,
    location: sp.location,
    salaryMin: sp.salaryMin ? Number(sp.salaryMin) : undefined,
    salaryMax: sp.salaryMax ? Number(sp.salaryMax) : undefined,
    experienceLevel: sp.experienceLevel,
    employmentType: sp.employmentType,
    workMode: sp.workMode,
    education: sp.education,
    skill: sp.skill,
    datePosted: sp.datePosted,
    category: sp.category,
    sort: sp.sort || "newest",
    page: sp.page ? Number(sp.page) : 1,
    limit: 8,
  });

  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading jobs...</div>}>
      <JobsSearchClient
        initialJobs={result.items}
        initialTotal={result.total}
        initialTotalPages={result.totalPages}
      />
    </Suspense>
  );
}
