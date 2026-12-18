import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { deleteResumeRecord } from "@/lib/data/applications-repo";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser(["candidate", "admin"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const ok = await deleteResumeRecord(auth.user.id, id);
  if (!ok) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
