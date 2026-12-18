import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { deleteJobRecord, getJobByIdOrSlug, updateJobRecord } from "@/lib/data/jobs-repo";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const job = await getJobByIdOrSlug(id, true);
    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }
    return NextResponse.json({ job });
  } catch {
    return NextResponse.json({ error: "Failed to load job" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser(["recruiter", "admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await updateJobRecord(
      id,
      auth.user.id,
      auth.user.role === "admin",
      body
    );
    if (!updated) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }
    return NextResponse.json({ job: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "You can only edit your own job listings" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update job" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser(["recruiter", "admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const deleted = await deleteJobRecord(id, auth.user.id, auth.user.role === "admin");
    if (!deleted) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "You can only delete your own job listings" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete job" }, { status: 400 });
  }
}
