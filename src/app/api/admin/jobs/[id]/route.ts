import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSessionUser } from "@/lib/auth/session";
import { adminUpdateJobStatus } from "@/lib/data/admin-repo";

const schema = z.object({
  status: z.enum(["pending_approval", "active", "paused", "closed", "rejected"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser(["admin"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid job status" }, { status: 400 });
  }

  const job = await adminUpdateJobStatus(id, parsed.data.status);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  return NextResponse.json({ job });
}
