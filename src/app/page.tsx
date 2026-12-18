import { listCompanies, queryJobs } from "@/lib/data/jobs-repo";
import { HomeClient } from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featured, trending, remote, recent, companies] = await Promise.all([
    queryJobs({ featured: true, limit: 6 }),
    queryJobs({ trending: true, limit: 6 }),
    queryJobs({ workMode: "Remote", limit: 6 }),
    queryJobs({ sort: "newest", limit: 6 }),
    listCompanies(),
  ]);

  return (
    <HomeClient
      featuredJobs={featured.items.length > 0 ? featured.items : recent.items}
      trendingJobs={trending.items.length > 0 ? trending.items : recent.items}
      remoteJobs={remote.items}
      recentJobs={recent.items}
      companies={companies}
      totalJobsCount={recent.total}
    />
  );
}
