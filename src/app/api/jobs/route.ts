import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { createJobRecord, queryJobs } from "@/lib/data/jobs-repo";
import { jobSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const salaryMinParam = searchParams.get("salaryMin");
    const salaryMaxParam = searchParams.get("salaryMax");
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");

    const result = await queryJobs({
      q: searchParams.get("q") || undefined,
      company: searchParams.get("company") || undefined,
      location: searchParams.get("location") || undefined,
      salaryMin: salaryMinParam ? Number(salaryMinParam) : undefined,
      salaryMax: salaryMaxParam ? Number(salaryMaxParam) : undefined,
      experienceLevel: searchParams.get("experienceLevel") || undefined,
      employmentType: searchParams.get("employmentType") || undefined,
      workMode: searchParams.get("workMode") || undefined,
      education: searchParams.get("education") || undefined,
      skill: searchParams.get("skill") || undefined,
      datePosted: searchParams.get("datePosted") || undefined,
      category: searchParams.get("category") || undefined,
      featured: searchParams.get("featured") === "true" ? true : undefined,
      trending: searchParams.get("trending") === "true" ? true : undefined,
      recruiterId: searchParams.get("recruiterId") || undefined,
      companyId: searchParams.get("companyId") || undefined,
      includeAllStatuses: searchParams.get("includeAll") === "true",
      sort: searchParams.get("sort") || "newest",
      page: pageParam ? Number(pageParam) : 1,
      limit: limitParam ? Number(limitParam) : 10,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to load jobs" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireSessionUser(["recruiter", "admin"]);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = jobSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid job payload" },
        { status: 400 }
      );
    }

    const created = await createJobRecord(auth.user.id, parsed.data);
    return NextResponse.json({ job: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to post job";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
