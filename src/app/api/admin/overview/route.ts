import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { getAdminOverview } from "@/lib/data/admin-repo";

export async function GET() {
  const auth = await requireSessionUser(["admin"]);
  if (auth.error) return auth.error;

  try {
    const data = await getAdminOverview();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Failed to load admin overview" }, { status: 500 });
  }
}
