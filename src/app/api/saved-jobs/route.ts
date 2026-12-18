import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { listSavedJobs, toggleSavedJob } from "@/lib/data/jobs-repo";

export async function GET() {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  const jobs = await listSavedJobs(auth.user.id);
  return NextResponse.json({ jobs });
}

export async function POST(request: Request) {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    if (!body?.job_id || typeof body.job_id !== "string") {
      return NextResponse.json({ error: "job_id is required" }, { status: 400 });
    }
    const result = await toggleSavedJob(auth.user.id, body.job_id);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to update saved job" }, { status: 500 });
  }
}
