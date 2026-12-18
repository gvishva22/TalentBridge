import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { listNotifications, markNotificationsRead } from "@/lib/data/applications-repo";

export async function GET() {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  const notifications = await listNotifications(auth.user.id);
  return NextResponse.json({ notifications });
}

export async function PATCH(request: Request) {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => ({}));
  await markNotificationsRead(auth.user.id, body?.id);
  return NextResponse.json({ success: true });
}
