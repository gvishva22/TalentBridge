import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { listApplicationsForUser, submitApplication } from "@/lib/data/applications-repo";
import { applicationSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const applications = await listApplicationsForUser(auth.user, {
    jobId: searchParams.get("jobId") || undefined,
    status: searchParams.get("status") || undefined,
    q: searchParams.get("q") || undefined,
  });

  return NextResponse.json({ applications });
}

export async function POST(request: Request) {
  const auth = await requireSessionUser(["candidate", "admin"]);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = applicationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid application payload" },
        { status: 400 }
      );
    }

    const application = await submitApplication(auth.user.id, parsed.data);
    return NextResponse.json({ application }, { status: 201 });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "DUPLICATE_APPLICATION") {
        return NextResponse.json(
          { error: "You have already applied for this position." },
          { status: 409 }
        );
      }
      if (err.message === "JOB_NOT_FOUND") {
        return NextResponse.json({ error: "Job listing not found." }, { status: 404 });
      }
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to submit application" }, { status: 500 });
  }
}
