import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSessionUser } from "@/lib/auth/session";
import { updateApplicationStatus } from "@/lib/data/applications-repo";

const patchSchema = z.object({
  status: z.enum([
    "Applied",
    "Application viewed",
    "Shortlisted",
    "Interview scheduled",
    "Rejected",
    "Hired",
  ]),
  recruiter_notes: z.string().max(2000).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser(["recruiter", "admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status update" },
        { status: 400 }
      );
    }

    const updated = await updateApplicationStatus(
      id,
      auth.user,
      parsed.data.status,
      parsed.data.recruiter_notes
    );
    if (!updated) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }
    return NextResponse.json({ application: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Not authorized to update this application" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update application" }, { status: 400 });
  }
}
