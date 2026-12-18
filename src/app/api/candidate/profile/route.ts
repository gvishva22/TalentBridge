import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import {
  getCandidateProfileBundle,
  updateCandidateProfileBundle,
} from "@/lib/data/applications-repo";
import { candidateProfileSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  const bundle = await getCandidateProfileBundle(auth.user.id);
  return NextResponse.json(bundle);
}

export async function PUT(request: Request) {
  const auth = await requireSessionUser(["candidate", "admin"]);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = candidateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    const result = await updateCandidateProfileBundle(auth.user.id, parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update profile";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
