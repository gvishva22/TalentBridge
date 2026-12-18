import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { listFreelancerProfiles, upsertFreelancerProfile } from "@/lib/data/marketplace-repo";
import { freelancerProfileSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const freelancers = await listFreelancerProfiles(
      searchParams.get("q") || undefined,
      searchParams.get("skill") || undefined
    );
    return NextResponse.json({ freelancers });
  } catch {
    return NextResponse.json({ error: "Failed to load freelancers" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = freelancerProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid freelancer profile" },
        { status: 400 }
      );
    }
    const profile = await upsertFreelancerProfile(auth.user.id, parsed.data);
    return NextResponse.json({ freelancer: profile });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update freelancer profile";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
