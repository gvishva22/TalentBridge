import { notFound } from "next/navigation";
import { getJobByIdOrSlug, queryJobs } from "@/lib/data/jobs-repo";
import { JobDetailsClient } from "@/components/jobs/JobDetailsClient";

export const dynamic = "force-dynamic";

export default async function JobDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = await getJobByIdOrSlug(id, true);
  if (!job) notFound();

  const similarRes = await queryJobs({ category: job.category, limit: 4 });
  const similarJobs = similarRes.items.filter((j) => j.id !== job.id);

  return <JobDetailsClient job={job} similarJobs={similarJobs} />;
}
