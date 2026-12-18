import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { createJobReport } from "@/lib/data/marketplace-repo";
import { reportSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    const body = await request.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report details" },
        { status: 400 }
      );
    }

    const report = await createJobReport(user?.id ?? null, parsed.data);
    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to submit report";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
