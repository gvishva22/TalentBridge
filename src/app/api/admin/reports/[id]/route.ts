import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSessionUser } from "@/lib/auth/session";
import { adminResolveReport } from "@/lib/data/admin-repo";

const schema = z.object({
  status: z.enum(["Pending", "Reviewed", "Resolved", "Dismissed"]),
  admin_notes: z.string().max(1000).optional(),
  close_job: z.boolean().optional(),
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
    return NextResponse.json({ error: "Invalid report status" }, { status: 400 });
  }

  const report = await adminResolveReport(
    id,
    parsed.data.status,
    parsed.data.admin_notes,
    parsed.data.close_job
  );
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });
  return NextResponse.json({ report });
}
