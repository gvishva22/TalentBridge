import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { createFreelanceProject, listFreelanceProjects } from "@/lib/data/marketplace-repo";
import { projectSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const projects = await listFreelanceProjects({
      q: searchParams.get("q") || undefined,
      category: searchParams.get("category") || undefined,
      budgetType: searchParams.get("budgetType") || undefined,
    });
    return NextResponse.json({ projects });
  } catch {
    return NextResponse.json({ error: "Failed to load projects" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = projectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid project payload" },
        { status: 400 }
      );
    }
    const project = await createFreelanceProject(auth.user.id, parsed.data);
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create project";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
