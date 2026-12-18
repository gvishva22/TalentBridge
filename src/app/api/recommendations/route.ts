import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getCandidateProfileBundle } from "@/lib/data/applications-repo";
import { queryJobs } from "@/lib/data/jobs-repo";
import { computeJobRecommendations } from "@/lib/matching";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(20, Number(searchParams.get("limit") || 6));

    const user = await getSessionUser();
    const { items: activeJobs } = await queryJobs({ limit: 50 });

    if (!user) {
      return NextResponse.json({
        recommendations: computeJobRecommendations(null, activeJobs, limit),
        personalized: false,
      });
    }

    const bundle = await getCandidateProfileBundle(user.id);
    const recommendations = computeJobRecommendations(bundle.profile, activeJobs, limit);

    return NextResponse.json({
      recommendations,
      personalized: Boolean(bundle.profile),
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate recommendations" }, { status: 500 });
  }
}
