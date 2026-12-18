import { NextResponse } from "next/server";
import { getCompanyBySlug } from "@/lib/data/jobs-repo";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const data = await getCompanyBySlug(slug);
    if (!data) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Failed to load company" }, { status: 500 });
  }
}
