import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { listInterviewsForUser, scheduleInterview } from "@/lib/data/applications-repo";
import { interviewSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  const interviews = await listInterviewsForUser(auth.user);
  return NextResponse.json({ interviews });
}

export async function POST(request: Request) {
  const auth = await requireSessionUser(["recruiter", "admin"]);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = interviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid interview schedule details" },
        { status: 400 }
      );
    }

    const interview = await scheduleInterview(auth.user.id, parsed.data);
    return NextResponse.json({ interview }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const msg = err instanceof Error ? err.message : "Failed to schedule interview";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
