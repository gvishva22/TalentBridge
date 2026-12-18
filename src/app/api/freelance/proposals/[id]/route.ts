import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSessionUser } from "@/lib/auth/session";
import { updateProposalStatus } from "@/lib/data/marketplace-repo";

const schema = z.object({
  status: z.enum(["Submitted", "Shortlisted", "Accepted", "Rejected"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid proposal status" }, { status: 400 });
    }

    const updated = await updateProposalStatus(id, auth.user, parsed.data.status);
    if (!updated) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }
    return NextResponse.json({ proposal: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update proposal" }, { status: 400 });
  }
}
