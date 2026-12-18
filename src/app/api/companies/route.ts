import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { listCompanies, upsertCompanyForRecruiter } from "@/lib/data/jobs-repo";
import { companySchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("q") || undefined;
    const industry = searchParams.get("industry") || undefined;
    const companies = await listCompanies(search, industry);
    return NextResponse.json({ companies });
  } catch {
    return NextResponse.json({ error: "Failed to load companies" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireSessionUser(["recruiter", "admin"]);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = companySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid company details" },
        { status: 400 }
      );
    }
    const company = await upsertCompanyForRecruiter(auth.user.id, parsed.data);
    return NextResponse.json({ company });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save company";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
