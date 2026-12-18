import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { listProposalsForUser, submitProposal } from "@/lib/data/marketplace-repo";
import { proposalSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const proposals = await listProposalsForUser(
    auth.user,
    searchParams.get("projectId") || undefined
  );
  return NextResponse.json({ proposals });
}

export async function POST(request: Request) {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = proposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid proposal" },
        { status: 400 }
      );
    }
    const proposal = await submitProposal(auth.user.id, parsed.data);
    return NextResponse.json({ proposal }, { status: 201 });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "DUPLICATE_PROPOSAL") {
        return NextResponse.json(
          { error: "You have already submitted a proposal for this project." },
          { status: 409 }
        );
      }
      if (err.message === "PROJECT_NOT_FOUND") {
        return NextResponse.json({ error: "Project not found" }, { status: 404 });
      }
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to submit proposal" }, { status: 500 });
  }
}
